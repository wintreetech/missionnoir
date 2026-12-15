import { afterEach, describe, expect, it, vi } from "vitest";
import { checkOrigin } from "@/server/security";

afterEach(() => vi.unstubAllEnvs());

describe("action origin validation", () => {
  it("accepts a same-host request to the alternate loopback address on the configured port", () => {
    vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
    expect(() => checkOrigin(new Headers({ origin: "http://127.0.0.1:3000", host: "127.0.0.1:3000" }))).not.toThrow();
  });

  it.each([
    ["https://missionnoir.com", "https://another.example", "missionnoir.com"],
    ["https://missionnoir.com", "http://127.0.0.1:3000", "127.0.0.1:3000"],
    ["http://localhost:3000", "http://127.0.0.1:3001", "127.0.0.1:3001"],
    ["http://localhost:3000", "http://127.0.0.1:3000", "localhost:3000"],
  ])("rejects a mismatched origin or host for %s", (site, origin, host) => {
    vi.stubEnv("NEXTAUTH_URL", site);
    expect(() => checkOrigin(new Headers({ origin, host }))).toThrow("This action must be submitted from Mission Noir.");
  });
});
