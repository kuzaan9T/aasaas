import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { type Spender, tokenCostMicros, withBudget } from "@/lib/budget";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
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
      // No automatic retries here: every request must pass the budget check first.
      const client = new OpenAI({ apiKey: env.OPENAI_API_KEY, maxRetries: 0, timeout: 170_000 });
      const result = await client.responses
        .create(
          {
            model,
            instructions: options.instructions,
            input,
            text: { format },
            max_output_tokens: maxOutputTokens,
            store: false, // do not keep the founder's data at OpenAI for later viewing
          },
          { signal: options.signal },
        )
        .catch(explainFailure);
      const inputTokens = result.usage?.input_tokens ?? maxInputTokens;
      const outputTokens = result.usage?.output_tokens ?? maxOutputTokens;
      return { result, inputTokens, outputTokens, costMicros: tokenCostMicros(model, inputTokens, outputTokens) };
    },
  );

  const refused = response.output.some((o) => o.type === "message" && o.content.some((c) => c.type === "refusal"));
  if (refused) throw new AppError(422, "The AI service declined this request. Please revise your information and try again.");
  const text = response.output_text;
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

/** Temporary problems are thrown again so the step is retried. Others need a person and stop at once. */
function explainFailure(error: unknown): never {
  if (error instanceof OpenAI.APIError && error.code === "insufficient_quota") {
    console.error("[ai] the OpenAI account has no credit left");
    throw new AppError(503, "The AI service is temporarily unavailable. Please try again later.");
  }
  if (error instanceof OpenAI.APIError && [400, 401, 403, 404].includes(error.status ?? 0)) {
    console.error("[ai] request refused", error.status, error.code);
    throw new AppError(503, "The AI service could not process this request. Please try again later.");
  }
  throw error;
}
