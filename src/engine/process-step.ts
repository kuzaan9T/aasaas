import type { StepDoc } from "@/models/step";
import { AppError } from "@/lib/errors";
import { LEASE_MS, completeStep, failStep, renewLease } from "./engine";

/** Does the work of one step. It must stop when the signal is aborted. */
export type StepHandler = (step: StepDoc, signal: AbortSignal) => Promise<unknown>;

const STEP_TIMEOUT_MS = 5 * 60_000;

/** Runs a claimed step: keeps the lease alive, enforces the timeout and saves the result. */
export async function processStep(
  step: StepDoc,
  handler: StepHandler | undefined,
  { renewEveryMs = LEASE_MS / 3, timeoutMs = STEP_TIMEOUT_MS } = {},
) {
  if (!handler) return failStep(step, `No handler exists for "${step.key}".`, { retry: false });

  const lost = new AbortController();
  const signal = AbortSignal.any([lost.signal, AbortSignal.timeout(timeoutMs)]);
  const heartbeat = setInterval(async () => {
    // A database error here is not proof that the claim is lost, so keep working.
    const owned = await renewLease(step).catch(() => true);
    if (!owned) lost.abort(new Error("Another worker took over this step."));
  }, renewEveryMs);

  const aborted = new Promise<never>((_, reject) =>
    signal.addEventListener("abort", () => reject(signal.reason), { once: true }),
  );

  try {
    return await completeStep(step, await Promise.race([handler(step, signal), aborted]));
  } catch (error) {
    if (lost.signal.aborted) return false;
    if (error instanceof AppError) return failStep(step, error.message, { retry: false });
    console.error("[worker]", step.key, error);
    const message = signal.aborted ? "This step exceeded its time limit." : "This step could not be completed.";
    return failStep(step, message, { retry: true });
  } finally {
    clearInterval(heartbeat);
  }
}
