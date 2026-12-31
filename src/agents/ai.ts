import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { type Spender, tokenCostMicros, withBudget } from "@/lib/budget";
import { getEnv } from "@/lib/env";
import { AppError, NotChargedError } from "@/lib/errors";
import { partialAnswer } from "@/lib/partial-answer";
import { removeLabels } from "./agents";

const MAX_OUTPUT_TOKENS = 12_000;

export type AskOptions<T extends z.ZodType> = {
  spender: Spender;
  tier: "standard" | "strong";
  instructions: string;
  /** Business data, search results and earlier work. Sent as data, separate from the instructions. */
  input: unknown;
  schema: T;
  schemaName: string;
  /** Extra rules a schema cannot express. Returns the problems found. */
  check?: (value: z.output<T>) => string[];
  signal: AbortSignal;
  maxOutputTokens?: number;
  /** For conversations: the model thinks less, and this receives the answer while it is being written. */
  onDraft?: (answer: string) => void;
};

/** Asks the model for an answer in a fixed shape. An invalid answer gets one chance to be repaired. */
export async function askAi<T extends z.ZodType>(options: AskOptions<T>): Promise<z.output<T>> {
  const input = JSON.stringify(options.input);
  const first = await requestOnce(options, input);
  if (first.ok) return first.value;
  const second = await requestOnce(
    options,
    JSON.stringify({ originalInput: options.input, yourPreviousAnswer: first.text, problemsToFix: first.problems }),
  );
  if (second.ok) return second.value;
  console.error("[ai] invalid answer", options.schemaName, second.problems);
  throw new Error("The AI answer was not usable.");
}

type Answer<T> = { ok: true; value: T } | { ok: false; text: string; problems: string[] };

async function requestOnce<T extends z.ZodType>(options: AskOptions<T>, input: string): Promise<Answer<z.output<T>>> {
  const env = getEnv();
  const maxOutputTokens = options.maxOutputTokens ?? MAX_OUTPUT_TOKENS;
  if (!env.OPENAI_API_KEY) throw new AppError(503, "The AI service is currently unavailable. Please try again later.");
  const model = options.tier === "strong" ? env.OPENAI_MODEL_STRONG : env.OPENAI_MODEL_STANDARD;
  const format = zodTextFormat(options.schema, options.schemaName);
  // A token is at least one byte, so the number of bytes is always a safe upper limit.
  const maxInputTokens = Buffer.byteLength(options.instructions + input + JSON.stringify(format)) + 1_000;

  const response = await withBudget(
    options.spender,
    model,
    tokenCostMicros(model, maxInputTokens, maxOutputTokens),
    async () => {
      const body = {
        model,
        instructions: options.instructions,
        input,
        text: { format },
        max_output_tokens: maxOutputTokens,
        store: false, // do not keep the founder's data at OpenAI for later viewing
      };
      const { onDraft, signal } = options;
      const send = async (apiKey: string | undefined) => {
        // No automatic retries here: every request must pass the budget check first.
        const { responses } = new OpenAI({ apiKey, maxRetries: 0, timeout: 170_000 });
        return onDraft ? readStream(await responses.create({ ...body, reasoning: { effort: "low" }, stream: true }, { signal }), onDraft) : responses.create(body, { signal });
      };
      const result = await send(env.OPENAI_API_KEY)
        .catch((error) => {
          // A request refused for missing credit did no work, so the second account can do it instead.
          if (!isOutOfCredit(error) || !env.OPENAI_API_KEY_BACKUP) throw error;
          console.warn("[ai] the first OpenAI account has no credit, so the second key is used");
          return send(env.OPENAI_API_KEY_BACKUP);
        })
        .catch(explainFailure);
      const inputTokens = result.usage?.input_tokens ?? maxInputTokens;
      const outputTokens = result.usage?.output_tokens ?? maxOutputTokens;
      return { result, inputTokens, outputTokens, costMicros: tokenCostMicros(model, inputTokens, outputTokens) };
    },
  );

  const refused = response.output.some((o) => o.type === "message" && o.content.some((c) => c.type === "refusal"));
  if (refused) throw new AppError(422, "The AI service declined this request. Please revise your information and try again.");
  const text = response.output.flatMap((o) => (o.type === "message" ? o.content : [])).map((c) => (c.type === "output_text" ? c.text : "")).join("");
  if (response.status !== "completed") return { ok: false, text: "", problems: ["The answer was cut off. Be shorter."] };

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, text, problems: ["The answer was not valid JSON."] };
  }
  const parsed = options.schema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, text, problems: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
  }
  const problems = options.check?.(parsed.data) ?? [];
  return problems.length > 0 ? { ok: false, text, problems } : { ok: true, value: removeLabels(parsed.data) };
}

/** Passes on the text as it arrives. The complete answer is still checked like every other one. */
async function readStream(events: AsyncIterable<OpenAI.Responses.ResponseStreamEvent>, onDraft: (answer: string) => void) {
  let text = "";
  for await (const event of events) {
    if (event.type === "response.output_text.delta") onDraft(removeLabels(partialAnswer((text += event.delta))));
    if (event.type === "response.completed" || event.type === "response.incomplete") return event.response;
    if (event.type === "response.failed") throw new Error(`The AI service stopped: ${event.response.error?.code}`);
  }
  throw new Error("The connection to the AI service was lost.");
}

const isOutOfCredit = (error: unknown) => error instanceof OpenAI.APIError && error.type === "insufficient_quota";

/** Temporary problems are thrown again so the step is retried. Others need a person and stop at once. */
function explainFailure(error: unknown): never {
  if (isOutOfCredit(error)) {
    console.error("[ai] OpenAI refused: no credit left, or a spending limit was reached");
    throw new NotChargedError(503, "The AI service is temporarily unavailable. Please try again later.");
  }
  if (error instanceof OpenAI.APIError && [400, 401, 403, 404].includes(error.status ?? 0)) {
    console.error("[ai] request refused", error.status, error.code);
    throw new NotChargedError(503, "The AI service could not process this request. Please try again later.");
  }
  throw error;
}
