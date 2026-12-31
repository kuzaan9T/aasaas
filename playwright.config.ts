import { defineConfig, devices } from "@playwright/test";

// Tests the production build against a temporary database, so no real data is touched.
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/output",
  timeout: 45_000,
  expect: { timeout: 15_000 },
  // The time zone of the CI computer, so a test gives the same result everywhere.
  use: { baseURL: "http://localhost:3210", trace: "retain-on-failure", timezoneId: "UTC" },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["Pixel 7"] },
  ],
  webServer: {
    command: "tsx tests/e2e/start-app.ts",
    url: "http://localhost:3210/api/health",
    timeout: 60_000,
  },
});
