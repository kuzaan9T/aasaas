import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { countRunStart, tokenCostMicros, withBudget } from "@/lib/budget";
import { CounterModel, UsageModel } from "@/models/usage";
import { setUpTestDb } from "../test-db";

setUpTestDb();

const DOLLAR = 1_000_000;
const spender = { workspaceId: new Types.ObjectId(), runId: new Types.ObjectId() };
const total = async (period: "day" | "month") => (await CounterModel.findOne({ _id: new RegExp(`^ai-${period}:`) }))?.value ?? 0;
const spend = (max: number, cost: number) => withBudget(spender, "test", max, async () => ({ result: "ok", costMicros: cost, inputTokens: 10, outputTokens: 5 }));

describe("the AI budget (3 dollars a day in tests)", () => {
  it("stops parallel agents that together would pass the limit", async () => {
    let sent = 0;
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, () =>
        withBudget(spender, "test", DOLLAR, async () => {
          sent++;
          return { result: "ok", costMicros: DOLLAR };
        }),
      ),
    );
    expect(sent).toBe(3);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    expect(await total("day")).toBe(3 * DOLLAR);
    expect(await total("month")).toBe(3 * DOLLAR);
  });

  it("replaces the reservation with the real cost and records the tokens", async () => {
    await spend(2 * DOLLAR, 1_234);
    expect(await total("day")).toBe(1_234);
    expect(await UsageModel.findOne()).toMatchObject({ reservedMicros: 2 * DOLLAR, costMicros: 1_234, inputTokens: 10, outputTokens: 5 });
  });

  it("keeps the reservation when a request fails, because it may have been charged", async () => {
    await expect(withBudget(spender, "test", 500, () => Promise.reject(new Error("lost")))).rejects.toThrow("lost");
    expect(await total("day")).toBe(500);
  });

  it("gives the daily amount back when the monthly limit refuses", async () => {
    const month = new Date().toISOString().slice(0, 7);
    await CounterModel.create({ _id: `ai-month:${month}`, value: 25 * DOLLAR });
    await expect(spend(10, 10)).rejects.toMatchObject({ status: 429 });
    expect(await total("day")).toBe(0);
  });
});

it("refuses a model without a known price", () => {
  expect(() => tokenCostMicros("unknown", 1, 1)).toThrow("not configured correctly");
  expect(tokenCostMicros("gpt-6.1-terra", 1_000_000, 1_000_000)).toBe(6 * DOLLAR);
});

it("limits the jobs one user starts in a day, also in parallel", async () => {
  const results = await Promise.allSettled(Array.from({ length: 30 }, () => countRunStart("amina")));
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(15);
  await expect(countRunStart("bilal")).resolves.toBeUndefined();
});
