import { afterEach, beforeEach, expect, it, vi } from "vitest";

const valid = {
  MONGODB_URI: "mongodb://db/aasaas",
  APP_URL: "https://example.com",
  BETTER_AUTH_SECRET: "a-secret-that-must-never-be-printed-anywhere",
  EMAIL_FROM: "no-reply@example.com",
};

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllEnvs());

async function load(values: Record<string, string>) {
  for (const [name, value] of Object.entries({ RESEND_API_KEY: "", ...valid, ...values })) vi.stubEnv(name, value);
  return (await import("@/lib/env")).getEnv();
}

it("accepts a complete configuration", async () => {
  await expect(load({})).resolves.toMatchObject(valid);
});

it("keeps registration closed in production until email works", async () => {
  await load({ NODE_ENV: "production" });
  expect((await import("@/lib/env")).isRegistrationOpen()).toBe(false);
  vi.resetModules();
  await load({ NODE_ENV: "production", RESEND_API_KEY: "re_test" });
  expect((await import("@/lib/env")).isRegistrationOpen()).toBe(true);
});

it("does not reveal a secret in the error message", async () => {
  const error: Error = await load({ BETTER_AUTH_SECRET: "too-short-secret" }).then(
    () => expect.unreachable(),
    (e) => e,
  );
  expect(error.message).toContain("BETTER_AUTH_SECRET");
  expect(error.message).not.toContain("too-short-secret");
});
