import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

process.env.PW_AGENTVAULT_DB ??= "agentvault_e2e_" + randomBytes(8).toString("hex");
process.env.PW_AGENTVAULT_ADMIN_PASSWORD ??= randomBytes(20).toString("hex");

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/setup.ts",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  use: {
    ...devices["Desktop Chrome"], baseURL: "http://localhost:3100", trace: "retain-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : undefined,
  },
});
