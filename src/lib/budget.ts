import type { Types } from "mongoose";
import { CounterModel, UsageModel } from "@/models/usage";
import { getEnv } from "./env";
import { AppError } from "./errors";

// Amounts are millionths of a dollar ("micros"), so small costs stay whole numbers.
const MICROS = 1_000_000;

/** Dollars per million tokens, checked on the OpenAI price page on 30 December 2026. */
const PRICES: Record<string, { input: number; output: number }> = {
  "gpt-6.3-astra": { input: 8, output: 40 },
  "gpt-6.2-sol": { input: 2, output: 10 },
  "gpt-6.1-terra": { input: 1, output: 5 },
  "gpt-6-luna": { input: 0.1, output: 0.5 },
};
/** One basic Tavily search costs one credit. */
export const SEARCH_COST_MICROS = 8_000;

export function tokenCostMicros(model: string, inputTokens: number, outputTokens: number) {
  const price = PRICES[model];
  // Without a price the limits cannot be enforced, so an unknown model is refused.
  if (!price) throw new AppError(503, `No price is known for the AI model "${model}".`);
  return Math.ceil(inputTokens * price.input + outputTokens * price.output);
}

/**
 * Adds to a running total only if the result stays within the limit. The check
 * and the change are one database operation, so agents that run at the same
 * time cannot both take the last of the budget.
 */
async function addWithinLimit(id: string, amount: number, limit: number) {
  if (amount > limit) return false;
  await CounterModel.updateOne({ _id: id }, { $setOnInsert: { value: 0 } }, { upsert: true }).catch((error) => {
    if (error.code !== 11000) throw error; // two workers created it together: fine
  });
  const result = await CounterModel.updateOne({ _id: id, value: { $lte: limit - amount } }, { $inc: { value: amount } });
  return result.modifiedCount === 1;
}

const periods = (now: Date) => {
  const day = now.toISOString().slice(0, 10);
  return { day: `ai-day:${day}`, month: `ai-month:${day.slice(0, 7)}` };
};

type Spender = { workspaceId: Types.ObjectId; runId: Types.ObjectId };

/**
 * Reserves the highest possible cost before a paid request, and replaces it by
 * the real cost afterwards. If the program crashes in between, the reservation
 * stays spent, so a crash can never lead to spending too much.
 */
export async function withBudget<T>(
  { workspaceId, runId }: Spender,
  service: string,
  maxCostMicros: number,
  request: () => Promise<{ result: T; costMicros: number; inputTokens?: number; outputTokens?: number }>,
): Promise<T> {
  const env = getEnv();
  const { day, month } = periods(new Date());
  if (!(await addWithinLimit(day, maxCostMicros, env.AI_DAILY_LIMIT_USD * MICROS))) {
    throw new AppError(429, "Today's AI budget is used up. Try again tomorrow.");
  }
  if (!(await addWithinLimit(month, maxCostMicros, env.AI_MONTHLY_LIMIT_USD * MICROS))) {
    await CounterModel.updateOne({ _id: day }, { $inc: { value: -maxCostMicros } });
    throw new AppError(429, "This month's AI budget is used up.");
  }
  const usage = await UsageModel.create({ workspaceId, runId, service, reservedMicros: maxCostMicros });

  // When the request fails we cannot know what was charged, so the reservation stays.
  const { result, costMicros, inputTokens = 0, outputTokens = 0 } = await request();
  await CounterModel.updateMany({ _id: { $in: [day, month] } }, { $inc: { value: costMicros - maxCostMicros } });
  await UsageModel.updateOne({ _id: usage._id }, { $set: { costMicros, inputTokens, outputTokens } });
  return result;
}

/** Limits how many jobs one user can start, so one person cannot use everyone's budget. */
export async function countRunStart(userId: string) {
  const limit = getEnv().AI_RUNS_PER_USER_PER_DAY;
  const day = new Date().toISOString().slice(0, 10);
  if (!(await addWithinLimit(`runs:${userId}:${day}`, 1, limit))) {
    throw new AppError(429, `You can start ${limit} AI jobs a day. Try again tomorrow.`);
  }
}
