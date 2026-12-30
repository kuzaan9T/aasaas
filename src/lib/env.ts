import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    MONGODB_URI: z.string().min(1),
    APP_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().min(1),
  })
  .refine((env) => env.NODE_ENV !== "production" || env.RESEND_API_KEY, {
    path: ["RESEND_API_KEY"],
    message: "is required in production",
  });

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
