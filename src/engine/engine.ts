import { randomUUID } from "node:crypto";
import type { Types } from "mongoose";
import { type RunDoc, RunModel } from "@/models/run";
import { type StepDoc, StepModel } from "@/models/step";

export const MAX_ATTEMPTS = 3;
export const LEASE_MS = 60_000;
const RETRY_DELAY_MS = 5_000;

export type StepPlan = { key: string; dependsOn?: string[] };

/** Saves a run and its steps. The worker picks them up from the database. */
export async function createRun(workspaceId: Types.ObjectId, kind: string, plan: StepPlan[]): Promise<RunDoc> {
  const run = await RunModel.create({ workspaceId, kind });
  await StepModel.insertMany(
    plan.map(({ key, dependsOn = [] }) => ({ runId: run._id, workspaceId, key, dependsOn, waitingOn: dependsOn })),
  );
  return run;
}

/**
 * Takes the next step that is ready. findOneAndUpdate finds and marks the step
 * in one operation, so two workers can never take the same one. A running step
 * whose lease has expired belonged to a crashed worker and can be taken again.
 */
export async function claimStep(now = new Date()): Promise<StepDoc | null> {
  const step = await StepModel.findOneAndUpdate(
    {
      waitingOn: { $size: 0 },
      attempts: { $lt: MAX_ATTEMPTS },
      $or: [
        { status: "queued", availableAt: { $lte: now } },
        { status: "running", leaseUntil: { $lt: now } },
      ],
    },
    {
      $set: {
        status: "running",
        claimToken: randomUUID(),
        leaseUntil: new Date(now.getTime() + LEASE_MS),
        startedAt: now,
        error: null,
      },
      $inc: { attempts: 1 },
    },
    { sort: { availableAt: 1 }, returnDocument: "after" },
  );
  if (step) await RunModel.updateOne({ _id: step.runId, status: "queued" }, { $set: { status: "running" } });
  return step;
}

/** Only the worker holding the current token matches, so a worker that lost its claim changes nothing. */
const ownedBy = (step: StepDoc) => ({ _id: step._id, status: "running" as const, claimToken: step.claimToken });

/** Returns false when this worker no longer owns the step and must stop. */
export async function renewLease(step: StepDoc, now = new Date()) {
  const leaseUntil = new Date(now.getTime() + LEASE_MS);
  return (await StepModel.updateOne(ownedBy(step), { $set: { leaseUntil } })).matchedCount === 1;
}

export async function completeStep(step: StepDoc, output: unknown) {
  const result = await StepModel.updateOne(ownedBy(step), {
    $set: { status: "completed", output, finishedAt: new Date(), claimToken: null, leaseUntil: null },
  });
  if (result.matchedCount === 0) return false;
  await settleRun(step.runId);
  return true;
}

/** Queues the step again after a delay, or marks it failed when retrying cannot help or attempts ran out. */
export async function failStep(step: StepDoc, message: string, { retry }: { retry: boolean }) {
  const again = retry && step.attempts < MAX_ATTEMPTS;
  const result = await StepModel.updateOne(ownedBy(step), {
    $set: {
      status: again ? "queued" : "failed",
      error: message,
      claimToken: null,
      leaseUntil: null,
      ...(again
        ? { availableAt: new Date(Date.now() + RETRY_DELAY_MS * 2 ** (step.attempts - 1)) }
        : { finishedAt: new Date() }),
    },
  });
  if (result.matchedCount === 0) return false;
  if (!again) await settleRun(step.runId);
  return true;
}

/**
 * Brings a run up to date with its steps: unblocks steps whose dependencies are
 * done, cancels steps that can no longer start, and closes the run when nothing
 * is left. It only looks at saved state, so repeating it is always safe.
 */
export async function settleRun(runId: Types.ObjectId) {
  const steps = await StepModel.find({ runId });
  const completed = steps.filter((s) => s.status === "completed").map((s) => s.key);
  await StepModel.updateMany({ runId, status: "queued" }, { $pull: { waitingOn: { $in: completed } } });

  // Follow failures down the chain: if A failed, B (needs A) and C (needs B) cannot run.
  const dead = new Set(steps.filter((s) => s.status === "failed" || s.status === "cancelled").map((s) => s.key));
  for (let size = -1; size !== dead.size; ) {
    size = dead.size;
    for (const s of steps) if (s.dependsOn.some((key) => dead.has(key))) dead.add(s.key);
  }
  await StepModel.updateMany(
    { runId, status: "queued", key: { $in: [...dead] } },
    { $set: { status: "cancelled", error: "An earlier step failed.", finishedAt: new Date() } },
  );

  // Read again: another worker may have finished or failed a step since the first
  // read. Ended steps never change, so once all have ended this answer is final.
  const statuses = await StepModel.distinct("status", { runId });
  if (statuses.length === 0 || statuses.includes("queued") || statuses.includes("running")) return;
  const status = statuses.every((s) => s === "completed") ? "completed" : "failed";
  await RunModel.updateOne(
    { _id: runId, status: { $in: ["queued", "running"] } },
    { $set: { status, finishedAt: new Date() } },
  );
}

/**
 * Repairs what a crash can leave behind: steps that used every attempt but were
 * never marked failed, and runs whose last update was interrupted.
 */
export async function recover(now = new Date()) {
  await StepModel.updateMany(
    { status: "running", leaseUntil: { $lt: now }, attempts: { $gte: MAX_ATTEMPTS } },
    { $set: { status: "failed", error: "The step stopped unexpectedly.", finishedAt: now, claimToken: null, leaseUntil: null } },
  );
  for (const run of await RunModel.find({ status: { $in: ["queued", "running"] } }).select("_id")) {
    await settleRun(run._id);
  }
}
