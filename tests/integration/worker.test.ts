import { spawn } from "node:child_process";
import { once } from "node:events";
import { Types } from "mongoose";
import { expect, it, vi } from "vitest";
import { createRun } from "@/engine/engine";
import { RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
import { setUpTestDb } from "../test-db";

setUpTestDb();

// Starts the real program, exactly as the server does. The other tests load the
// code through Vitest, which accepts imports that plain Node.js refuses.
it("starts, takes work from the database and closes the run", async () => {
  const run = await createRun(new Types.ObjectId(), "test", [{ key: "step-without-handler" }]);
  const worker = spawn(process.execPath, ["--import", "tsx", "src/worker.ts"], { env: process.env });
  let log = "";
  for (const stream of [worker.stdout, worker.stderr]) stream.on("data", (chunk) => (log += chunk));
  try {
    await vi.waitFor(
      async () => {
        expect(worker.exitCode, log).toBeNull();
        expect((await RunModel.findById(run._id))?.status, log).toBe("failed");
      },
      { timeout: 20_000, interval: 200 },
    );
    expect(log).toContain("[worker] ready");
    expect((await StepModel.findOne())?.error).toContain("No handler exists");
  } finally {
    worker.kill();
    if (worker.exitCode === null && worker.signalCode === null) await once(worker, "exit");
  }
}, 30_000);
