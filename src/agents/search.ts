import type { Types } from "mongoose";
import { z } from "zod";
import { SEARCH_COST_MICROS, withBudget } from "@/lib/budget";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { type Source, SourceModel } from "@/models/source";
import { CounterModel } from "@/models/usage";

const MAX_RESULTS = 5;
const resultSchema = z.object({
  results: z.array(
    z.object({
      title: z.string(),
      url: z.url({ protocol: /^https?$/ }),
      content: z.string(),
      published_date: z.string().nullish(),
    }),
  ),
});

/** Searches the web and saves every result, so that later citations can be checked against them. */
export async function searchWeb(
  spender: { workspaceId: Types.ObjectId; runId: Types.ObjectId },
  query: string,
  signal: AbortSignal,
): Promise<Source[]> {
  const env = getEnv();
  if (!env.TAVILY_API_KEY) throw new AppError(503, "Web search is currently unavailable. Please try again later.");
  const { results } = await withBudget(spender, "web search", SEARCH_COST_MICROS, async () => {
    const response = await fetch(`${env.TAVILY_BASE_URL}/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.TAVILY_API_KEY}` },
      body: JSON.stringify({ query: query.slice(0, 380), max_results: MAX_RESULTS, search_depth: "basic" }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
    });
    if (!response.ok) throw new Error(`Web search failed with status ${response.status}`);
    return { result: resultSchema.parse(await response.json()), costMicros: SEARCH_COST_MICROS };
  });
  const saved: Source[] = [];
  for (const result of results) saved.push(await saveSource(spender, query, result));
  return saved;
}

type Result = z.infer<typeof resultSchema>["results"][number];

async function saveSource(spender: { workspaceId: Types.ObjectId; runId: Types.ObjectId }, query: string, result: Result) {
  const { workspaceId, runId } = spender;
  const existing = await SourceModel.findOne({ workspaceId, url: result.url }).lean();
  if (existing) return existing;
  const counter = await CounterModel.findOneAndUpdate(
    { _id: `sources:${workspaceId}` },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  return SourceModel.findOneAndUpdate(
    { workspaceId, url: result.url },
    {
      $setOnInsert: {
        runId,
        query,
        ref: `S${counter.value}`,
        title: result.title.slice(0, 300),
        excerpt: result.content.slice(0, 1_200),
        publishedAt: result.published_date ?? null,
      },
    },
    { upsert: true, returnDocument: "after" },
  )
    .orFail()
    .lean();
}
