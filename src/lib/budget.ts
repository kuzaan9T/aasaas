import type { Types } from "mongoose";
import { CounterModel, UsageModel } from "@/models/usage";
import { getEnv } from "./env";
import { AppError, NotChargedError } from "./errors";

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
  if (!price) {
    console.error("[ai] no price is known for the model", model);
    throw new AppError(503, "The AI service is not configured correctly. Please try again later.");
  }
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
  return { chat: `ai-chat:${day}`, day: `ai-day:${day}`, month: `ai-month:${day.slice(0, 7)}` };
};

/** A conversation can use at most a third of the day's money, so that plans and debates stay possible. */
export type Spender = { workspaceId: Types.ObjectId; runId: Types.ObjectId; isConversation?: boolean };

/**
 * Reserves the highest possible cost before a paid request, and replaces it by
 * the real cost afterwards. If the program crashes in between, the reservation
 * stays spent, so a crash can never lead to spending too much.
 */
export async function withBudget<T>(
  { workspaceId, runId, isConversation }: Spender,
  service: string,
  maxCostMicros: number,
  request: () => Promise<{ result: T; costMicros: number; inputTokens?: number; outputTokens?: number }>,
): Promise<T> {
  const env = getEnv();
  const { chat, day, month } = periods(new Date());
  const giveBack = (ids: string[], value: number) => CounterModel.updateMany({ _id: { $in: ids } }, { $inc: { value } });
  if (isConversation && !(await addWithinLimit(chat, maxCostMicros, (env.AI_DAILY_LIMIT_USD * MICROS) / 3))) {
    throw new AppError(429, "Aasaas has reached its limit for conversations today. Plans and debates are still available. Please try again tomorrow.");
  }
  const reserved = isConversation ? [chat] : [];
  if (!(await addWithinLimit(day, maxCostMicros, env.AI_DAILY_LIMIT_USD * MICROS))) {
    await giveBack(reserved, -maxCostMicros);
    throw new AppError(429, "Aasaas has reached its AI usage limit for today. Please try again tomorrow.");
  }
  if (!(await addWithinLimit(month, maxCostMicros, env.AI_MONTHLY_LIMIT_USD * MICROS))) {
    await giveBack([...reserved, day], -maxCostMicros);
    throw new AppError(429, "Aasaas has reached its AI usage limit for this month. Please try again next month.");
  }
  const usage = await UsageModel.create({ workspaceId, runId, service, reservedMicros: maxCostMicros });

  // When a request fails we usually cannot know what was charged, so the reservation stays.
  const { result, costMicros, inputTokens = 0, outputTokens = 0 } = await request().catch(async (error) => {
    if (error instanceof NotChargedError) {
      await giveBack([...reserved, day, month], -maxCostMicros);
      await UsageModel.updateOne({ _id: usage._id }, { $set: { costMicros: 0 } });
    }
    throw error;
  });
  await giveBack([...reserved, day, month], costMicros - maxCostMicros);
  await UsageModel.updateOne({ _id: usage._id }, { $set: { costMicros, inputTokens, outputTokens } });
  return result;
}

/** Limits how many jobs one user can start, so one person cannot use everyone's budget. */
export async function countRunStart(userId: string) {
  const limit = getEnv().AI_RUNS_PER_USER_PER_DAY;
  const day = new Date().toISOString().slice(0, 10);
  if (!(await addWithinLimit(`runs:${userId}:${day}`, 1, limit))) {
    throw new AppError(429, `You have reached the limit of ${limit} AI requests per day. Please try again tomorrow.`);
  }
}

export const MESSAGES_PER_DAY = 40;
export async function countMessage(userId: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (!(await addWithinLimit(`messages:${userId}:${day}`, 1, MESSAGES_PER_DAY))) {
    throw new AppError(429, `You have reached the limit of ${MESSAGES_PER_DAY} questions per day. Please try again tomorrow.`);
  }
}
