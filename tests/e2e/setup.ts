import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { closeSync, mkdirSync, openSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import mongoose from "mongoose";

export default async function setup() {
  const baseURL = "http://localhost:3100";
  const alreadyRunning = await fetch(baseURL + "/mark.svg", { signal: AbortSignal.timeout(1000) }).catch(() => null);
  if (alreadyRunning) throw new Error("Port 3100 already serves an HTTP application.");
  const uri = process.env.TEST_MONGODB_URI;
  const name = process.env.PW_AGENTVAULT_DB;
  const env = {
    ...process.env, NEXTAUTH_URL: baseURL, AUTH_SECRET: randomBytes(32).toString("hex"),
    MONGODB_URI: uri || "", MONGODB_DB: name, PAYMENTS_ENABLED: "false",
    SMTP_URL: "", EMAIL_FROM: "", PLAYWRIGHT_TEST_BUILD: "true",
  };

  if (uri) execFileSync(process.execPath, ["--import", "tsx", "scripts/seed.ts"], {
    env: { ...env, ADMIN_EMAIL: "control@agentvault.test", ADMIN_PASSWORD: process.env.PW_AGENTVAULT_ADMIN_PASSWORD },
    stdio: "inherit",
  });

  mkdirSync(".local", { recursive: true });
  const log = openSync(".local/playwright-server.log", "w");
  const child = spawn(process.execPath, ["tests/e2e/server.mjs"], { env, stdio: ["ignore", log, log], windowsHide: true });
  closeSync(log);
  const closed = new Promise<void>(resolve => child.once("close", () => resolve()));
  let spawnError: Error | undefined;
  child.once("error", error => { spawnError = error; });

  async function cleanup() {
    if (child.exitCode === null && !child.killed) child.kill();
    await Promise.race([closed, setTimeout(3000, undefined, { ref: false })]);
    if (uri && name && /^agentvault_e2e_[a-f0-9]{16}$/.test(name)) {
      const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 4000 });
      try { await client.db(name).dropDatabase(); } finally { await client.close(); }
    }
  }

  try {
    const deadline = Date.now() + 45_000;
    while (Date.now() < deadline) {
      if (spawnError || child.exitCode !== null) throw new Error("The Playwright server exited. See .local/playwright-server.log.");
      const response = await fetch(baseURL + "/mark.svg", { signal: AbortSignal.timeout(1000) }).catch(() => null);
      if (response?.ok) {
        await response.body?.cancel();
        return cleanup;
      }
      await setTimeout(250);
    }
    throw new Error("The Playwright server did not become ready. See .local/playwright-server.log.");
  } catch (error) {
    await cleanup();
    throw error;
  }
}
