import { randomUUID } from "node:crypto";
import type { Types } from "mongoose";
import { AppError } from "@/lib/errors";
import { announceRun } from "@/lib/notifications";
import { type RunDoc, type RunInput, type RunKind, RunModel } from "@/models/run";
import { type StepDoc, StepModel } from "@/models/step";

export const MAX_ATTEMPTS = 3;
export const LEASE_MS = 60_000;
const RETRY_DELAY_MS = 5_000;

/** Marks a step that waits for the founder. No worker can take it. */
const FOUNDER = "founder";

export type StepPlan = { key: string; dependsOn?: string[]; waitForFounder?: boolean };

/** Saves a run and its steps. The worker picks them up from the database. */
export async function createRun(
  workspaceId: Types.ObjectId,
  kind: RunKind,
  plan: StepPlan[],
  options: { input?: RunInput; needsApproval?: boolean } = {},
): Promise<RunDoc> {
  const run = await RunModel.create({ workspaceId, kind, ...options }).catch((error) => {
    if (error.code === 11000) throw new AppError(409, "This type of work is already in progress. Complete or cancel it before starting again.");
    throw error;
  });
  await addSteps(run, plan);
  return run;
}

/** Adds steps to a run. Each key is saved once, so repeating this is safe. */
export async function addSteps(run: RunDoc, plan: StepPlan[]) {
  await StepModel.bulkWrite(
    plan.map(({ key, dependsOn = [], waitForFounder }) => ({
      updateOne: {
        filter: { runId: run._id, key },
        update: {
          $setOnInsert: {
            workspaceId: run.workspaceId,
            dependsOn,
            waitingOn: waitForFounder ? [...dependsOn, FOUNDER] : dependsOn,
          },
        },
        upsert: true,
      },
    })),
  );
}

/** Finishes a step on behalf of the founder. Works once. */
export async function completeFounderStep(runId: Types.ObjectId, key: string, output: unknown) {
  const result = await StepModel.updateOne(
    { runId, key, status: "queued", waitingOn: FOUNDER },
    { $set: { status: "completed", output, finishedAt: new Date() } },
  );
  if (result.matchedCount === 0) return false;
  await RunModel.updateOne({ _id: runId, status: "awaiting_information" }, { $set: { status: "running" } });
  await settleRun(runId);
  return true;
}

/** Tries the unfinished steps again. Finished work is kept. */
export async function retryRun(run: RunDoc) {
  const changed = await RunModel.updateOne(
    { _id: run._id, status: "failed" },
    { $set: { status: "running", finishedAt: null } },
  ).catch((error) => {
    if (error.code === 11000) throw new AppError(409, "A newer version of this work is in progress. Complete or cancel it before trying again.");
    throw error;
  });
  if (changed.matchedCount === 0) throw new AppError(409, "This work cannot be retried because it has not stopped.");
  for (const step of await StepModel.find({ runId: run._id, status: { $in: ["failed", "cancelled"] } })) {
    await StepModel.updateOne(
      { _id: step._id },
      { $set: { status: "queued", attempts: 0, waitingOn: step.dependsOn, availableAt: new Date(), error: null, finishedAt: null } },
    );
  }
  await settleRun(run._id);
}

/** Stops a run. A step in progress loses its claim, so its result is not saved. */
export async function cancelRun(run: RunDoc) {
  const finishedAt = new Date();
  const changed = await RunModel.updateOne(
    { _id: run._id, status: { $in: ["queued", "running", "awaiting_information"] } },
    { $set: { status: "cancelled", finishedAt } },
  );
  if (changed.matchedCount === 0) throw new AppError(409, "This work can no longer be cancelled.");
  await StepModel.updateMany(
    { runId: run._id, status: { $in: ["queued", "running"] } },
    { $set: { status: "cancelled", claimToken: null, leaseUntil: null, finishedAt } },
  );
}

/**
 * Takes the next step that is ready. findOneAndUpdate finds and marks the step
 * in one operation, so two workers can never take the same one. A running step
 * whose lease has expired belonged to a crashed worker and can be taken again.
 * Conversations have a lane of their own: a question never waits for a plan, and a plan never for questions.
 */
export async function claimStep(now = new Date(), lane?: "conversations" | "work"): Promise<StepDoc | null> {
  const step = await StepModel.findOneAndUpdate(
    {
      waitingOn: { $size: 0 },
      attempts: { $lt: MAX_ATTEMPTS },
      ...(lane && { key: lane === "conversations" ? /^reply:/ : { $not: /^reply:/ } }),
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
        draft: null,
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

/** Saves an unfinished answer at most four times a second, so that the founder can read along. */
export function draftSaver(step: StepDoc, everyMs = 250) {
  let nextAt = 0;
  return (draft: string) => {
    if (!draft || Date.now() < nextAt) return;
    nextAt = Date.now() + everyMs;
    // Losing one of these is harmless: the next one contains more, and the final answer is saved separately.
    StepModel.updateOne({ ...ownedBy(step), $expr: { $lt: [{ $strLenCP: { $ifNull: ["$draft", ""] } }, [...draft].length] } }, { $set: { draft } }).catch(() => {});
  };
}

export async function completeStep(step: StepDoc, output: unknown) {
  const result = await StepModel.updateOne(ownedBy(step), {
    $set: { status: "completed", output, draft: null, finishedAt: new Date(), claimToken: null, leaseUntil: null },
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
      draft: null,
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
    { $set: { status: "cancelled", error: "Not completed because an earlier step failed.", finishedAt: new Date() } },
  );

  // Read again: another worker may have finished or failed a step since the first
  // read. Ended steps never change, so once all have ended this answer is final.
  const statuses = await StepModel.distinct("status", { runId });
  if (statuses.length === 0 || statuses.includes("queued") || statuses.includes("running")) return;
  const run = await RunModel.findById(runId);
  const succeeded = statuses.every((s) => s === "completed");
  const status = !succeeded ? "failed" : run?.needsApproval ? "awaiting_approval" : "completed";
  const closed = await RunModel.updateOne(
    { _id: runId, status: { $in: ["queued", "running"] } },
    { $set: { status, finishedAt: new Date() } },
  );
  // Only the call that really closed the run tells the founder.
  if (run && closed.modifiedCount === 1) await announceRun(run, status);
}

/**
 * Repairs what a crash can leave behind: steps that used every attempt but were
 * never marked failed, and runs whose last update was interrupted.
 */
export async function recover(now = new Date()) {
  await StepModel.updateMany(
    { status: "running", leaseUntil: { $lt: now }, attempts: { $gte: MAX_ATTEMPTS } },
    { $set: { status: "failed", error: "This step stopped unexpectedly.", finishedAt: now, claimToken: null, leaseUntil: null } },
  );
  const unfinished = ["queued", "running", "awaiting_information"] as const;
  for (const run of await RunModel.find({ status: { $in: unfinished } }).select("_id")) {
    await settleRun(run._id);
  }
}
