import { assert, AppError } from "@/server/errors";
import { sha256 } from "@/server/security";
import { approvedGatewayOrigin, type GatewayConfig } from "./config";
import { inquiryResult, md5 } from "./protocol";

const tokens = new Map<string, { value: Promise<string>; expires: number }>();

async function post(config: GatewayConfig, endpoint: "authToken" | "inquiry", body: URLSearchParams, authToken?: string) {
  assert(approvedGatewayOrigin(config), 503, "Invalid gateway origin.");
  try {
    return await fetch(`${config.apiOrigin}/transactionServices/REST/v1/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", ...(authToken ? { AuthToken: authToken } : {}) },
      body, signal: AbortSignal.timeout(15000), cache: "no-store", redirect: "error",
    });
  } catch {
    throw new AppError("Payment gateway verification is temporarily unavailable.", 503);
  }
}

function gatewayToken(config: GatewayConfig, rejectedToken?: string): Promise<string> {
  if (config.authToken) return Promise.resolve(config.authToken);
  assert(config.memberId && config.workingKey, 503, "Gateway credentials are unavailable.");
  const key = sha256(JSON.stringify([config.apiOrigin, config.memberId, config.workingKey]));
  const cached = tokens.get(key);
  if (cached && cached.expires > Date.now()) {
    if (!rejectedToken) return cached.value;
    return cached.value.then(token => {
      if (token !== rejectedToken) return token;
      if (tokens.get(key) === cached) tokens.delete(key);
      return gatewayToken(config);
    });
  }
  const value = (async () => {
    const response = await post(config, "authToken", new URLSearchParams({
      "authentication.memberId": config.memberId, "authentication.sKey": config.workingKey,
    }));
    assert(response.ok, 503, "Payment gateway authentication is unavailable.");
    const body = await response.json().catch(() => null);
    const token: unknown = body?.AuthToken ?? body?.authToken;
    assert(typeof token === "string" && token.length <= 8192 && /^[A-Za-z0-9._~+/-]+=*$/.test(token), 503, "The payment gateway did not issue a valid token.");
    return token;
  })();
  const row = { value, expires: Date.now() + 55 * 60_000 };
  tokens.set(key, row);
  if (tokens.size > 8) tokens.delete(tokens.keys().next().value!);
  void value.catch(() => { if (tokens.get(key) === row) tokens.delete(key); });
  return value;
}

export async function inquirePayment(paymentId: string, config: GatewayConfig) {
  const body = new URLSearchParams({
    "authentication.memberId": config.memberId,
    "authentication.checksum": md5(`${config.memberId}|${config.workingKey}|${paymentId}`),
    paymentType: "IN", idType: "PID", paymentId,
  });
  const token = await gatewayToken(config);
  let response = await post(config, "inquiry", body, token);
  if (!config.authToken && [401, 403].includes(response.status)) {
    await response.body?.cancel();
    response = await post(config, "inquiry", body, await gatewayToken(config, token));
  }
  assert(response.ok, 503, "Payment gateway inquiry is unavailable. Payment verification can be retried.");
  const result = inquiryResult.safeParse(await response.json().catch(() => null));
  assert(result.success, 503, "The payment gateway returned an invalid inquiry response.");
  return result.data;
}
