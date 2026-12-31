import { spawn } from "node:child_process";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { text } from "node:stream/consumers";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { startFakeAi } from "../fake-ai";

// Starts the production build and the worker with a temporary database, stand-ins
// for OpenAI, Tavily and Google's token server, and a stand-in for the Resend API that saves each email to a file, so tests can open its link.
const MAIL_PORT = 3211;
await rm("test-results/mail", { recursive: true, force: true });
await mkdir("test-results/mail", { recursive: true });
let count = 0;
createServer(async (request, response) => {
  const file = String(++count).padStart(4, "0");
  // Written outside the folder first, so a test never reads half an email.
  await writeFile(`test-results/${file}.tmp`, await text(request));
  await rename(`test-results/${file}.tmp`, `test-results/mail/${file}.json`);
  response.setHeader("Content-Type", "application/json").end(JSON.stringify({ id: String(count) }));
}).listen(MAIL_PORT, "127.0.0.1");

const mongo = await MongoMemoryServer.create();
const ai = await startFakeAi();
const env = {
  ...process.env,
  ...ai.env,
  // Many test visitors share this budget, and none of it is real money.
  AI_DAILY_LIMIT_USD: "1000",
  AI_MONTHLY_LIMIT_USD: "1000",
  MONGODB_URI: `${mongo.getUri()}e2e`,
  APP_URL: "http://localhost:3210",
  BETTER_AUTH_SECRET: "end-to-end-test-secret-32-characters-long",
  EMAIL_FROM: "test@example.com",
  GOOGLE_CLIENT_ID: "test-client",
  GOOGLE_CLIENT_SECRET: "test-secret",
  RESEND_API_KEY: "re_test",
  RESEND_BASE_URL: `http://127.0.0.1:${MAIL_PORT}`,
};
const app = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", "3210"], {
  stdio: "inherit",
  env: { ...env, NODE_OPTIONS: "--import ./tests/e2e/fake-google.mjs" },
});
const worker = spawn("node", ["--import", "tsx", "src/worker.ts"], { stdio: "inherit", env });

async function stop() {
  app.kill();
  worker.kill();
  await mongo.stop();
  process.exit();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
app.on("exit", stop);
