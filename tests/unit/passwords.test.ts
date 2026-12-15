import { scryptSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { checkPassword, hashPassword } from "@/server/security";

describe("Portable password hashing", () => {
  const password = "portable-fixture-password";

  it("verifies an existing Argon2id hash generated with native Node crypto", async () => {
    const stored = "argon2id-v1:00112233445566778899aabbccddeeff:99674061eada4bd90368a4d7573f857a6bf76f09252e019c01128c5be94c9e43";
    expect(await checkPassword(password, stored)).toBe(true);
    expect(await checkPassword("incorrect-password", stored)).toBe(false);
    expect(await checkPassword(password, "argon2id-v1:malformed")).toBe(false);
  });

  it("verifies both legacy scrypt formats and creates freshly salted Argon2id hashes", async () => {
    const salt = "00112233445566778899aabbccddeeff";
    const original = scryptSync(password, salt, 64).toString("hex");
    const stronger = scryptSync(password, salt, 64, { N: 65536, r: 8, p: 2, maxmem: 80 * 1024 * 1024 }).toString("hex");
    expect(await checkPassword(password, salt + ":" + original)).toBe(true);
    expect(await checkPassword(password, "scrypt-v1:" + salt + ":" + stronger)).toBe(true);
    const first = await hashPassword(password);
    expect(first).toMatch(/^argon2id-v1:[a-f\d]{32}:[a-f\d]{64}$/);
    expect(await hashPassword(password)).not.toBe(first);
    expect(await checkPassword(password, first)).toBe(true);
  });
});
