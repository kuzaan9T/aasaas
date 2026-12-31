import { Types } from "mongoose";
import { describe, expect, it, vi } from "vitest";
import { LEASE_MS, MAX_ATTEMPTS, claimStep, completeStep, createRun, failStep, recover, renewLease, settleRun } from "@/engine/engine";
import { processStep } from "@/engine/process-step";
import { AppError } from "@/lib/errors";
import { RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
import { setUpTestDb } from "../test-db";

setUpTestDb();

const workspaceId = new Types.ObjectId();
const later = (ms: number) => new Date(Date.now() + ms);
const afterLease = () => later(LEASE_MS + 1_000);
const start = (...plan: Parameters<typeof createRun>[2]) => createRun(workspaceId, "plan", plan);
const claim = async (now?: Date) => (await claimStep(now)) ?? expect.unreachable("no step was ready");
const step = (key: string) => StepModel.findOne({ key }).orFail();
const runStatus = async () => (await RunModel.findOne().orFail()).status;

describe("claiming", () => {
  it("gives each step to only one of many workers", async () => {
    await start({ key: "a" }, { key: "b" }, { key: "c" });
    const claims = await Promise.all(Array.from({ length: 20 }, () => claimStep()));
    expect(claims.flatMap((s) => (s ? [s.key] : [])).sort()).toEqual(["a", "b", "c"]);
  });

  it("starts a step only when everything it depends on is done", async () => {
    await start({ key: "a" }, { key: "b" }, { key: "end", dependsOn: ["a", "b"] });
    const [a, b] = [await claim(), await claim()];
    expect(await claimStep()).toBeNull();
    await completeStep(a, 1);
    expect(await claimStep()).toBeNull();
    await completeStep(b, 2);
    const end = await claim();
    expect(end.key).toBe("end");
    await completeStep(end, 3);
    expect(await runStatus()).toBe("completed");
  });
});

describe("crash recovery", () => {
  it("gives a step to a new worker after the lease ends, and ignores the old worker", async () => {
    await start({ key: "a" });
    const crashed = await claim();
    expect(await claimStep()).toBeNull();
    const replacement = await claim(afterLease());

    expect(await renewLease(crashed)).toBe(false);
    expect(await completeStep(crashed, "old")).toBe(false);
    expect(await failStep(crashed, "old", { retry: true })).toBe(false);
    expect(await completeStep(replacement, "new")).toBe(true);
    expect((await step("a")).output).toBe("new");
  });

  it("keeps the step while the lease is renewed", async () => {
    await start({ key: "a" });
    await renewLease(await claim(), later(LEASE_MS / 2));
    expect(await claimStep(afterLease())).toBeNull();
  });

  it("does not finish the same step twice", async () => {
    await start({ key: "a" });
    const a = await claim();
    expect(await completeStep(a, "first")).toBe(true);
    expect(await completeStep(a, "second")).toBe(false);
    expect((await step("a")).output).toBe("first");
  });

  it("continues a run when the worker died before unblocking the next step", async () => {
    await start({ key: "a" }, { key: "b", dependsOn: ["a"] });
    await StepModel.updateOne({ key: "a" }, { status: "completed" });
    expect(await claimStep()).toBeNull();
    await recover();
    expect((await claim()).key).toBe("b");
  });

  it("stops after the last attempt instead of crashing forever", async () => {
    await start({ key: "a" });
    for (let i = 0; i < MAX_ATTEMPTS; i++) await claim(later(i * (LEASE_MS + 1_000)));
    const end = later(MAX_ATTEMPTS * (LEASE_MS + 1_000));
    expect(await claimStep(end)).toBeNull();
    await recover(end);
    expect((await step("a")).status).toBe("failed");
    expect(await runStatus()).toBe("failed");
  });
});

describe("failures", () => {
  it("retries with a delay and gives up after the limit", async () => {
    await start({ key: "a" });
    for (let i = 1; i <= MAX_ATTEMPTS; i++) {
      await failStep(await claim(later(60_000)), "Search failed.", { retry: true });
      if (i === 1) expect(await claimStep()).toBeNull(); // still waiting for the delay
    }
    expect(await step("a")).toMatchObject({ status: "failed", attempts: MAX_ATTEMPTS, error: "Search failed." });
  });

  it("keeps finished work and cancels everything that needed the failed step", async () => {
    await start({ key: "a" }, { key: "b", dependsOn: ["a"] }, { key: "c", dependsOn: ["b"] }, { key: "d", dependsOn: ["c"] });
    await completeStep(await claim(), "kept");
    await failStep(await claim(), "Broken", { retry: false });
    expect((await step("a")).output).toBe("kept");
    expect((await step("c")).status).toBe("cancelled");
    expect((await step("d")).status).toBe("cancelled");
    expect(await runStatus()).toBe("failed");
  });
});

describe("closing a run", () => {
  it("never reports success when a step fails while the run is being checked", async () => {
    const run = await start({ key: "a" });
    const a = await claim();
    const before = await StepModel.find(); // what a slow check saw: still running
    await StepModel.updateOne({ _id: a._id }, { status: "failed" });
    vi.spyOn(StepModel, "find").mockResolvedValueOnce(before);
    await settleRun(run._id);
    expect(await runStatus()).toBe("failed");
  });
});

describe("processStep", () => {
  it("saves the result of the handler", async () => {
    await start({ key: "a" });
    await processStep(await claim(), async () => ({ ok: true }));
    expect(await step("a")).toMatchObject({ status: "completed", output: { ok: true } });
  });

  it("stops a handler that takes too long and queues the step again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await start({ key: "a" });
    await processStep(await claim(), () => new Promise(() => {}), { timeoutMs: 50 });
    expect(await step("a")).toMatchObject({ status: "queued", error: "This step exceeded its time limit." });
  });

  it("aborts the handler when another worker has taken over", async () => {
    await start({ key: "a" });
    const old = await claim();
    await claim(afterLease());
    let aborted = false;
    const result = await processStep(
      old,
      (_, signal) => new Promise(() => signal.addEventListener("abort", () => (aborted = true))),
      { renewEveryMs: 20 },
    );
    expect(result).toBe(false);
    expect(aborted).toBe(true);
    expect((await step("a")).status).toBe("running");
  });

  it("shows known errors but hides unexpected ones", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await start({ key: "a" }, { key: "b" });
    await processStep(await claim(), () => Promise.reject(new AppError(402, "The AI budget is used up.")));
    await processStep(await claim(), () => Promise.reject(new Error("password=hunter2")));
    const errors = (await StepModel.find()).map((s) => s.error).sort();
    expect(errors).toEqual(["The AI budget is used up.", "This step could not be completed."]);
  });
});
