import OpenAI from "openai";
import { tokenCostMicros } from "./lib/budget";
import { getEnv } from "./lib/env";

// Run after adding or changing the OpenAI settings: npm run check:ai
// Listing models is free. It proves that the key works and the chosen models exist.
// It cannot show whether the account has credit. That is visible only at platform.openai.com.
const { OPENAI_API_KEY, OPENAI_API_KEY_BACKUP, OPENAI_MODEL_STANDARD, OPENAI_MODEL_STRONG } = getEnv();
if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not set.");

for (const [name, apiKey] of Object.entries({ "First key": OPENAI_API_KEY, "Second key": OPENAI_API_KEY_BACKUP })) {
  if (!apiKey) continue;
  const available = new Set<string>();
  for await (const model of new OpenAI({ apiKey }).models.list()) available.add(model.id);
  for (const model of new Set([OPENAI_MODEL_STANDARD, OPENAI_MODEL_STRONG])) {
    tokenCostMicros(model, 1, 1); // stops with an error when no price is known
    const found = available.has(model);
    console.info(`${name}, ${model}: ${found ? "available" : "NOT available"}`);
    if (!found) process.exitCode = 1;
  }
}
