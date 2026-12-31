import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().min(1),
  APP_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  /** Used by itself when the account of the first key has no credit. */
  OPENAI_API_KEY_BACKUP: z.string().optional(),
  OPENAI_MODEL_STANDARD: z.string().default("gpt-6.1-terra"),
  OPENAI_MODEL_STRONG: z.string().default("gpt-6.2-sol"),
  TAVILY_API_KEY: z.string().optional(),
  TAVILY_BASE_URL: z.url().default("https://api.tavily.com"),
  AI_DAILY_LIMIT_USD: z.coerce.number().positive().default(3),
  AI_MONTHLY_LIMIT_USD: z.coerce.number().positive().default(25),
  AI_RUNS_PER_USER_PER_DAY: z.coerce.number().int().positive().default(15),
});

/** Accounts need a confirmed email address, so nobody can register before email works. */
export const isRegistrationOpen = () => getEnv().NODE_ENV !== "production" || Boolean(getEnv().RESEND_API_KEY);

/** Google login is optional. The button is shown only when both values are set. */
export function getGoogleKeys() {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = getEnv();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

let cached: z.infer<typeof envSchema> | undefined;

/** Reads and checks the environment on first use, so `next build` needs no secrets. */
export function getEnv() {
  if (cached) return cached;
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    // Names and reasons only. Never print the values: they are secrets.
    const problems = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${problems.join("\n")}`);
  }
  return (cached = result.data);
}
