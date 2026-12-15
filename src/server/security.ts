import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { argon2id } from "hash-wasm";
import { z } from "zod";
import { database, databaseConfigured } from "./db";
import { AppError, assert, isDuplicate } from "./errors";
import { RateBucket } from "./models";

function deriveLegacy(password: string, salt: string, strong: boolean) {
  const options = strong ? { N: 65536, r: 8, p: 2, maxmem: 80 * 1024 * 1024 } : {};
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, options, (error, key) => error ? reject(error) : resolve(key));
  });
}
async function deriveArgon(password: string, salt: Buffer) {
  const key = await argon2id({
    password, salt, parallelism: 1, memorySize: 65536, iterations: 3, hashLength: 32, outputType: "binary",
  });
  return Buffer.from(key);
}

export const emailInput = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const passwordInput = z.string().min(12, "Use at least 12 characters for your password.").max(128);
export const codenameInput = z.string().trim().min(2).max(24).regex(/^[\p{L}\p{N} _-]+$/u, "Use letters, numbers, spaces, dashes, or underscores.");
export const objectIdInput = z.string().regex(/^[a-f0-9]{24}$/);
export const slugInput = z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const currencyInput = z.enum(["USD", "EUR"]);
export const sha256 = (input: string) => createHash("sha256").update(input).digest("hex");

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await deriveArgon(password, salt);
  return `argon2id-v1:${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function checkPassword(password: string, stored?: string) {
  const parts = (stored ?? "").split(":");
  if (!stored || parts[0] === "argon2id-v1") {
    const valid = parts.length === 3 && /^[0-9a-f]{32}$/.test(parts[1]) && /^[0-9a-f]{64}$/.test(parts[2]);
    const salt = valid ? Buffer.from(parts[1], "hex") : Buffer.alloc(16);
    const derived = await deriveArgon(password, salt);
    return valid && timingSafeEqual(derived, Buffer.from(parts[2], "hex"));
  }
  const strong = parts[0] === "scrypt-v1";
  const [salt, key] = strong ? parts.slice(1) : parts;
  const derived = await deriveLegacy(password, salt || "agentvault-dummy-password", strong || !stored);
  const expected = Buffer.from(key || "00".repeat(64), "hex");
  return Boolean(stored && expected.length === derived.length && timingSafeEqual(derived, expected));
}

export function siteUrl() {
  return new URL(process.env.NEXTAUTH_URL || process.env.AUTH_URL || "http://localhost:3000");
}

export function trustedIp(headers: Headers) {
  const name = process.env.TRUSTED_CLIENT_IP_HEADER;
  const ip = name ? headers.get(name)?.trim().replace(/^::ffff:/, "") : "127.0.0.1";
  return ip && isIP(ip) ? ip : undefined;
}

export function checkOrigin(headers: Headers) {
  const origin = headers.get("origin");
  const site = siteUrl();
  if (origin === site.origin) return;

  const requestOrigin = origin ? URL.parse(origin) : null;
  const allowed = loopbackHosts.has(site.hostname) && requestOrigin &&
    loopbackHosts.has(requestOrigin.hostname) && requestOrigin.origin === origin &&
    requestOrigin.protocol === site.protocol && requestOrigin.port === site.port &&
    requestOrigin.host === headers.get("host");
  assert(allowed, 403, "This action must be submitted from Mission Noir.");
}

const loopbackHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

const localBuckets = new Map<string, { count: number; until: number }>();
const processKey = randomBytes(32).toString("hex");
export const mac = (value: string) => createHmac("sha256", process.env.AUTH_SECRET || processKey).update(value).digest("hex");

export async function limit(scope: string, identity: string, max: number, seconds: number, persistent = true) {
  const now = Date.now();
  const interval = seconds * 1000;
  const until = (Math.floor(now / interval) + 1) * interval;
  const key = mac(`${scope}:${identity}:${until}`);
  let count: number;
  if (persistent && databaseConfigured()) {
    await database();
    const update = { $inc: { count: 1 }, $setOnInsert: { expires: new Date(until) } };
    try {
      count = (await RateBucket.findByIdAndUpdate(key, update, { upsert: true, returnDocument: "after" })).count;
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      count = (await RateBucket.findByIdAndUpdate(key, { $inc: { count: 1 } }, { returnDocument: "after" }))?.count ?? max + 1;
    }
  } else {
    if (localBuckets.size >= 5000) {
      for (const [id, bucket] of localBuckets) if (bucket.until <= now) localBuckets.delete(id);
      assert(localBuckets.size < 5000 || localBuckets.has(key), 429, "Too many requests. Try again shortly.");
    }
    count = (localBuckets.get(key)?.count ?? 0) + 1;
    localBuckets.set(key, { count, until });
  }
  assert(count <= max, 429, "Too many requests. Try again shortly.");
}

export async function readBody(request: Request, max = 65536) {
  const declared = Number(request.headers.get("content-length"));
  assert(!Number.isFinite(declared) || declared <= max, 413, "Request is too large.");
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let output = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return output + decoder.decode();
      length += value.byteLength;
      assert(length <= max, 413, "Request is too large.");
      output += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export async function readJson(request: Request, max?: number): Promise<unknown> {
  assert(request.headers.get("content-type")?.split(";")[0] === "application/json", 415, "Expected a JSON request.");
  const body = await readBody(request, max);
  try {
    return JSON.parse(body);
  } catch {
    throw new AppError("Invalid JSON.");
  }
}
