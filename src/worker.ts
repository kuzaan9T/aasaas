import { writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import mongoose from "mongoose";
import { claimStep, recover } from "./engine/engine";
import { findHandler } from "./engine/handlers";
import { processStep } from "./engine/process-step";
import { connectDb } from "./lib/db";
import { checkTasks } from "./lib/notifications";

const CONCURRENCY = 3; // Operations, Financial and Marketing run side by side
const CONVERSATIONS = 2;
const IDLE_MS = 2_000;
const IDLE_CONVERSATIONS_MS = 250; // someone is waiting for the answer
const RECOVER_EVERY_MS = 30_000;
const CHECK_TASKS_EVERY_MS = 15 * 60_000;

let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    console.info("[worker] finishing current steps, then stopping");
    stopping = true;
  });
}

/** Repeats a task until shutdown. An error (such as a lost database) is logged and tried again. */
async function loop(task: () => Promise<number>) {
  while (!stopping) {
    const pause = await task().catch((error) => {
      console.error("[worker]", error);
      return IDLE_MS;
    });
    const until = Date.now() + pause;
    while (!stopping && Date.now() < until) await sleep(Math.min(500, until - Date.now()));
  }
}

async function takeOneStep(lane: "conversations" | "work") {
  const step = await claimStep(new Date(), lane);
  if (!step) return lane === "work" ? IDLE_MS : IDLE_CONVERSATIONS_MS;
  await processStep(step, findHandler(step.key));
  return 0;
}

await connectDb();
console.info("[worker] ready");
await Promise.all([
  loop(async () => {
    await recover();
    // Docker reads the age of this file to see that the worker is alive (see compose.yml).
    await writeFile(path.join(tmpdir(), "aasaas-worker-alive"), "");
    return RECOVER_EVERY_MS;
  }),
  loop(async () => {
    await checkTasks();
    return CHECK_TASKS_EVERY_MS;
  }),
  ...Array.from({ length: CONCURRENCY }, () => loop(() => takeOneStep("work"))),
  ...Array.from({ length: CONVERSATIONS }, () => loop(() => takeOneStep("conversations"))),
]);
await mongoose.disconnect();
