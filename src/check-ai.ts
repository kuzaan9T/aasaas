import OpenAI from "openai";
import { tokenCostMicros } from "./lib/budget";
import { getEnv } from "./lib/env";

// Run after adding or changing the OpenAI settings: npm run check:ai
// Listing models is free. It proves that the key works and the chosen models exist.
const { OPENAI_API_KEY, OPENAI_MODEL_STANDARD, OPENAI_MODEL_STRONG } = getEnv();
if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not set.");

const available = new Set<string>();
for await (const model of new OpenAI({ apiKey: OPENAI_API_KEY }).models.list()) available.add(model.id);

for (const model of new Set([OPENAI_MODEL_STANDARD, OPENAI_MODEL_STRONG])) {
  tokenCostMicros(model, 1, 1); // stops with an error when no price is known
  const found = available.has(model);
  console.info(`${model}: ${found ? "available" : "NOT available to this key"}`);
  if (!found) process.exitCode = 1;
}
