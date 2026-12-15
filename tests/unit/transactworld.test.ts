import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkoutAvailable, gatewayConfig, gatewayReady, localCheckoutPreviewUrl, type GatewayConfig } from "@/lib/payments/transactworld/config";
import { hostedForm, hostedPreviewForm, minorUnits, requestChecksum, responseChecksum, verifyCallback } from "@/lib/payments/transactworld/protocol";
import { inquirePayment } from "@/lib/payments/transactworld/client";

const config: GatewayConfig = {
  memberId: "1000", workingKey: "unit-test-key-only", authToken: "test-token",
  environment: "sandbox", checkoutUrl: "https://sandbox.transactworld.com/transaction/Checkout", apiOrigin: "https://sandbox.transactworld.com",
  toType: "Transactworld", language: "ENG", brand: "VISA", mode: "CC", currencies: ["USD", "EUR"],
  redirectBase: "https://agentvault.example.com/api/payments/transactworld/return/",
  notificationBase: "https://agentvault.example.com/api/payments/forward/",
};

const goZapPay: GatewayConfig = {
  ...config, environment: "live", checkoutUrl: "https://secure.gozappay.com/transaction/Checkout", apiOrigin: "https://secure.gozappay.com",
};
const customSandbox: GatewayConfig = {
  ...config, checkoutUrl: "https://payments.example.test/pay/start?profile=test", apiOrigin: "https://verification.example.test",
};
const reference = "a6e17a017" + "c".repeat(55);
const notify = {
  paymentId: "123456", merchantTransactionId: reference, amount: "25.05", transactionStatus: "Y",
  checksum: responseChecksum(config, "123456", reference, "25.05", "Y"),
};
beforeEach(() => {
  vi.stubEnv("TW_ENVIRONMENT", "sandbox");
  vi.stubEnv("TW_GATEWAY_ORIGIN", config.apiOrigin);
  vi.stubEnv("HOSTED_CHECKOUT_URL", undefined);
  vi.stubEnv("HOSTED_API_ORIGIN", undefined);
  for (const prefix of ["HOSTED_SANDBOX_", "HOSTED_LIVE_"]) {
    vi.stubEnv(`${prefix}CHECKOUT_URL`, undefined);
    vi.stubEnv(`${prefix}API_ORIGIN`, undefined);
  }
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("TransactWorld provider contract", () => {
  it.each(["USD", "EUR"])("builds the hosted form from an exact server-side %s quote", currency => {
    const form = hostedForm({ reference, amountMinor: 2505, currency, credits: 100 }, "::ffff:203.0.113.10", config);
    expect(form.forwardUrl).toBe("https://sandbox.transactworld.com/transaction/Checkout");
    expect(form.paymentData).toMatchObject({ TMPL_AMOUNT: "25.05", TMPL_CURRENCY: currency, amount: "25.05", currency,
      paymentType: "DB", paymentMode: "CC", paymentBrand: "VISA", ip: "203.0.113.10", merchantTransactionId: reference });
    expect(form.paymentData).not.toHaveProperty("terminalid");
    expect(form.paymentData.checksum).toBe(requestChecksum(config, "25.05", reference, form.paymentData.merchantRedirectUrl));
    expect(JSON.stringify(form)).not.toContain(config.workingKey);
    expect(JSON.stringify(form)).not.toContain(config.authToken);
  });
  it.each([["VISAs", "VISA"], ["Mastercard", "MC"]])("sends the documented card codes for %s", (brand, expectedBrand) => {
    vi.stubEnv("PAYMENT_MODE", "1");
    vi.stubEnv("PAYMENT_BRAND", brand);
    const { brand: brandCode, mode } = gatewayConfig();
    const form = hostedForm({ reference, amountMinor: 500, currency: "USD", credits: 25 }, "203.0.113.10", { ...config, brand: brandCode, mode });
    expect(form.paymentData).toMatchObject({ paymentMode: "CC", paymentBrand: expectedBrand, paymentType: "DB" });
  });
  it("passes the configured terminal ID to both hosted forms", () => {
    vi.stubEnv("TERMINAL_ID", " 065432 ");
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
    vi.stubEnv("HOSTED_CHECKOUT_URL", config.checkoutUrl);
    const gateway = { ...config, terminalId: gatewayConfig().terminalId };
    const order = { reference, amountMinor: 500, currency: "EUR", credits: 25 };
    expect(hostedForm(order, "203.0.113.10", gateway).paymentData.terminalid).toBe("065432");
    expect(hostedPreviewForm(order, gateway).paymentData.terminalid).toBe("065432");
  });
  it("verifies notification and hosted return with distinct signatures", () => {
    const status = "capturesuccess";
    const returns = { ...notify, status, currency: "eur", checksum: responseChecksum(config, "123456", reference, "25.05", status) };
    expect(verifyCallback("notification", notify, reference, config)).toMatchObject({ transactionStatus: "Y" });
    expect(verifyCallback("return", returns, reference, config)).toMatchObject({ status, currency: "EUR" });
    expect(() => verifyCallback("return", { ...returns, checksum: notify.checksum }, reference, config)).toThrow("checksum");
    expect(() => verifyCallback("notification", { ...notify, amount: "25.01" }, reference, config)).toThrow("checksum");
    expect(() => verifyCallback("notification", notify, "a6e17a017" + "d".repeat(55), config)).toThrow("reference");
  });
  it("keeps checkout gated and rejects a mismatched gateway origin", () => {
    vi.stubEnv("PAYMENTS_ENABLED", "false");
    expect(gatewayReady(config)).toBe(true);
    expect(checkoutAvailable(config)).toBe(false);
    expect(gatewayReady({ ...config, apiOrigin: "https://outside.example.com" })).toBe(false);
    vi.stubEnv("PAYMENTS_ENABLED", "true");
    expect(checkoutAvailable(config)).toBe(true);
    vi.stubEnv("TW_ENVIRONMENT", "live");
    vi.stubEnv("HOSTED_LIVE_CHECKOUT_URL", goZapPay.checkoutUrl);
    vi.stubEnv("HOSTED_LIVE_API_ORIGIN", goZapPay.apiOrigin);
    vi.stubEnv("TW_LIVE_APPROVED", "false");
    vi.stubEnv("AGENTVAULT_TRANSACTWORLD_LIVE_APPROVED", "true");
    expect(checkoutAvailable(goZapPay)).toBe(false);
    vi.stubEnv("TW_LIVE_APPROVED", "true");
    vi.stubEnv("TRUSTED_CLIENT_IP_HEADER", "");
    expect(checkoutAvailable(goZapPay)).toBe(false);
    vi.stubEnv("TRUSTED_CLIENT_IP_HEADER", "x-shopper-ip");
    vi.stubEnv("APPROVED_CARD_NETWORKS", "");
    expect(checkoutAvailable(goZapPay)).toBe(false);
    vi.stubEnv("APPROVED_CARD_NETWORKS", "VISA");
    expect(checkoutAvailable(goZapPay)).toBe(true);
    expect(checkoutAvailable({ ...goZapPay, brands: ["VISA", "MC"] })).toBe(false);
    vi.stubEnv("APPROVED_CARD_NETWORKS", "VISA,MASTERCARD");
    expect(checkoutAvailable({ ...goZapPay, brands: ["VISA", "MC"] })).toBe(true);
  });
  it("routes GoZapPay live checkout to its approved host and requires public callbacks", () => {
    vi.stubEnv("TW_ENVIRONMENT", "live");
    vi.stubEnv("HOSTED_LIVE_CHECKOUT_URL", goZapPay.checkoutUrl);
    vi.stubEnv("HOSTED_LIVE_API_ORIGIN", goZapPay.apiOrigin);
    expect(gatewayConfig().checkoutUrl).toBe(goZapPay.checkoutUrl);
    expect(gatewayReady(goZapPay)).toBe(true);
    expect(gatewayReady({ ...goZapPay, environment: "sandbox" })).toBe(false);
    expect(gatewayReady({ ...goZapPay, apiOrigin: "https://secure.gozappay.com.example.com" })).toBe(false);
    vi.stubEnv("TW_ALLOW_LOCAL_CHECKOUT", "true");
    expect(gatewayReady({ ...goZapPay, notificationBase: "http://localhost:3003/api/payments/forward/" })).toBe(false);
    const order = { reference, amountMinor: 500, currency: "USD", credits: 25 };
    expect(hostedForm(order, "203.0.113.10", goZapPay).forwardUrl).toBe("https://secure.gozappay.com/transaction/Checkout");
    expect(() => hostedForm(order, "203.0.113.10", { ...goZapPay, apiOrigin: "https://outside.example.com" })).toThrow("Invalid gateway origin");
  });
  it("uses the full sandbox checkout URL while keeping the verification host separate", () => {
    vi.stubEnv("HOSTED_SANDBOX_CHECKOUT_URL", customSandbox.checkoutUrl);
    vi.stubEnv("HOSTED_SANDBOX_API_ORIGIN", customSandbox.apiOrigin);
    vi.stubEnv("HOSTED_LIVE_CHECKOUT_URL", goZapPay.checkoutUrl);
    const { checkoutUrl, apiOrigin } = gatewayConfig();
    expect(checkoutUrl).toBe(customSandbox.checkoutUrl);
    expect(apiOrigin).toBe(customSandbox.apiOrigin);
    expect(gatewayReady(customSandbox)).toBe(true);
    expect(gatewayReady(config)).toBe(false);
    const order = { reference, amountMinor: 500, currency: "EUR", credits: 25 };
    expect(hostedForm(order, "203.0.113.10", customSandbox).forwardUrl).toBe(customSandbox.checkoutUrl);
    expect(() => hostedForm(order, "203.0.113.10", { ...customSandbox, checkoutUrl: config.checkoutUrl }))
      .toThrow("Invalid hosted checkout URL");
  });
  it("uses one checkout URL and derives the verification origin from its host", () => {
    vi.stubEnv("HOSTED_SANDBOX_CHECKOUT_URL", config.checkoutUrl);
    vi.stubEnv("HOSTED_CHECKOUT_URL", customSandbox.checkoutUrl);
    vi.stubEnv("HOSTED_API_ORIGIN", "");
    const origin = new URL(customSandbox.checkoutUrl).origin;
    const selected = { ...customSandbox, apiOrigin: origin };
    expect(gatewayConfig()).toMatchObject({ checkoutUrl: selected.checkoutUrl, apiOrigin: origin });
    expect(gatewayReady(selected)).toBe(true);
    expect(hostedForm({ reference, amountMinor: 500, currency: "USD", credits: 25 }, "203.0.113.10", selected).forwardUrl)
      .toBe(customSandbox.checkoutUrl);

    vi.stubEnv("HOSTED_API_ORIGIN", customSandbox.apiOrigin);
    expect(gatewayReady(customSandbox)).toBe(true);

    vi.stubEnv("HOSTED_CHECKOUT_URL", goZapPay.checkoutUrl);
    expect(gatewayConfig().checkoutUrl).toBe("");
  });
  it("opens the exact configured URL as a local development preview", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
    vi.stubEnv("HOSTED_CHECKOUT_URL", goZapPay.checkoutUrl);
    expect(localCheckoutPreviewUrl()).toBe(goZapPay.checkoutUrl);
    expect(gatewayConfig().checkoutUrl).toBe("");
    const form = hostedPreviewForm({ amountMinor: 500, currency: "EUR" }, config);
    expect(form.forwardUrl).toBe(goZapPay.checkoutUrl);
    expect(form.paymentData).toMatchObject({
      amount: "5.00", currency: "EUR", paymentType: "PA", paymentMode: "CC", paymentBrand: "VISA",
      merchantRedirectUrl: "http://localhost:3000/api/payments/preview/return",
    });
    expect(form.paymentData.checksum).toBe(requestChecksum(config, "5.00",
      form.paymentData.merchantTransactionId, form.paymentData.merchantRedirectUrl));
    expect(JSON.stringify(form)).not.toContain(config.workingKey);

    vi.stubEnv("HOSTED_CHECKOUT_URL", "javascript:alert(1)");
    expect(localCheckoutPreviewUrl()).toBeUndefined();
    vi.stubEnv("HOSTED_CHECKOUT_URL", goZapPay.checkoutUrl);
    vi.stubEnv("NEXTAUTH_URL", "https://mission-noir.example");
    expect(localCheckoutPreviewUrl()).toBeUndefined();
    vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "production");
    expect(localCheckoutPreviewUrl()).toBeUndefined();
    expect(() => hostedPreviewForm({ amountMinor: 500, currency: "EUR" }, config))
      .toThrow("Local checkout preview is unavailable.");
  });
  it("requires a configured checkout and rejects an API origin containing a path", () => {
    vi.stubEnv("TW_GATEWAY_ORIGIN", undefined);
    vi.stubEnv("HOSTED_SANDBOX_API_ORIGIN", customSandbox.apiOrigin);
    expect(gatewayConfig().checkoutUrl).toBe("");
    expect(gatewayReady({ ...customSandbox, checkoutUrl: "" })).toBe(false);
    vi.stubEnv("HOSTED_SANDBOX_CHECKOUT_URL", customSandbox.checkoutUrl);
    vi.stubEnv("HOSTED_SANDBOX_API_ORIGIN", customSandbox.apiOrigin + "/payments");
    expect(gatewayConfig().apiOrigin).toBe("");
    expect(gatewayReady(customSandbox)).toBe(false);
  });
  it("rejects invalid URLs and prevents a known live host from being used in sandbox", () => {
    const invalid = [
      "http://payments.example.test",
      "https://localhost",
      "https://127.0.0.1",
      "https://user@payments.example.test",
      "https://payments.example.test/another-page#fragment",
      "https://secure.gozappay.com.",
    ];
    for (const origin of invalid) {
      vi.stubEnv("HOSTED_SANDBOX_CHECKOUT_URL", origin);
      expect(gatewayConfig().checkoutUrl).toBe("");
      expect(gatewayReady(config)).toBe(false);
    }
  });
  it("rejects ambiguous monetary values", () => {
    expect(minorUnits("25.05")).toBe(2505);
    for (const invalid of ["25", "25.005", "-25.05", "2e2", "25,05"]) expect(() => minorUnits(invalid)).toThrow();
  });
  it.each([config, goZapPay, customSandbox])("authenticates and performs a signed PID Inquiry at $apiOrigin", async gateway => {
    vi.stubEnv("TW_ENVIRONMENT", gateway.environment);
    const prefix = gateway.environment === "live" ? "HOSTED_LIVE_" : "HOSTED_SANDBOX_";
    vi.stubEnv(`${prefix}CHECKOUT_URL`, gateway.checkoutUrl);
    vi.stubEnv(`${prefix}API_ORIGIN`, gateway.apiOrigin);
    const fetcher = vi.fn()
      .mockResolvedValueOnce(Response.json({ AuthToken: "test-issued-token" }))
      .mockResolvedValueOnce(Response.json({
        paymentId: "123456", merchantTransactionId: reference, amount: "25.05", currency: "USD",
        status: "capturesuccess", transactionStatus: "Y", card: "discarded-fixture",
      }));
    vi.stubGlobal("fetch", fetcher);
    const result = await inquirePayment("123456", { ...gateway, authToken: "" });
    expect(result).not.toHaveProperty("card");
    expect(fetcher.mock.calls[0][0]).toBe(gateway.apiOrigin + "/transactionServices/REST/v1/authToken");
    expect(fetcher.mock.calls[1][0]).toBe(gateway.apiOrigin + "/transactionServices/REST/v1/inquiry");
    expect(fetcher.mock.calls[1][1].headers.AuthToken).toBe("test-issued-token");
    expect(fetcher.mock.calls[1][1].body.get("idType")).toBe("PID");
    expect(fetcher.mock.calls[1][1].body.get("paymentType")).toBe("IN");
  });
});
