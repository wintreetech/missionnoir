import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import { assert } from "@/server/errors";
import { siteUrl } from "@/server/security";
import { approvedCheckoutUrl, approvedGatewayOrigin, callbackUrl, gatewayConfig, localCheckoutPreviewUrl, type GatewayConfig } from "./config";

export const merchantReference = z.string().regex(/^a6e17a017[a-f0-9]{55}$/);
export const paymentIdInput = z.string().regex(/^\d{1,32}$/);
export const md5 = (input: string) => createHash("md5").update(input, "utf8").digest("hex");
export const decimalAmount = z.string().regex(/^\d{1,8}\.\d{2}$/);
export const providerCurrency = z.string().transform(value => value.toUpperCase()).pipe(z.enum(["USD", "EUR"]));

export function minorUnits(amount: string) {
  const [whole, fraction] = decimalAmount.parse(amount).split(".");
  return Number(whole) * 100 + Number(fraction);
}

export function requestChecksum(config: GatewayConfig, amount: string, reference: string, returnUrl: string) {
  return md5([config.memberId, config.toType, amount, reference, returnUrl, config.workingKey].join("|"));
}

export function responseChecksum(config: GatewayConfig, paymentId: string, reference: string, amount: string, status: string) {
  return md5([paymentId, reference, amount, status, config.workingKey].join("|"));
}

type CheckoutAmount = { amountMinor: number; currency: string };
type CheckoutTarget = {
  forwardUrl: string; merchantRedirectUrl: string; notificationUrl: string;
  paymentType: "DB" | "PA"; orderDescription: string;
};

function buildHostedForm(order: CheckoutAmount & { reference: string }, shopperIp: string, config: GatewayConfig, target: CheckoutTarget) {
  assert(config.currencies.includes(order.currency), 409, "Checkout is unavailable for this currency.");
  const ip = shopperIp.replace(/^::ffff:/, "");
  assert(isIP(ip), 400, "A valid shopper IP address is required.");
  const amount = (order.amountMinor / 100).toFixed(2);
  const { forwardUrl, merchantRedirectUrl, notificationUrl, paymentType, orderDescription } = target;
  return {
    forwardUrl,
    paymentData: {
      memberId: config.memberId, totype: config.toType, language: config.language, amount, currency: order.currency,
      ...(config.terminalId ? { terminalid: config.terminalId } : {}),
      TMPL_AMOUNT: amount, TMPL_CURRENCY: order.currency, paymentType, paymentBrand: config.brand, paymentMode: config.mode, ip,
      merchantTransactionId: order.reference, merchantRedirectUrl, notificationUrl, orderDescription,
      checksum: requestChecksum(config, amount, order.reference, merchantRedirectUrl),
    },
  };
}

export function hostedForm(
  order: CheckoutAmount & { reference: string; credits: number },
  shopperIp: string, config: GatewayConfig,
) {
  assert(approvedGatewayOrigin(config), 503, "Invalid gateway origin.");
  assert(approvedCheckoutUrl(config), 503, "Invalid hosted checkout URL.");
  return buildHostedForm(order, shopperIp, config, {
    forwardUrl: config.checkoutUrl,
    merchantRedirectUrl: callbackUrl(config.redirectBase, order.reference, config),
    notificationUrl: callbackUrl(config.notificationBase, order.reference, config),
    paymentType: "DB",
    orderDescription: `${order.credits} Mission Noir Points`,
  });
}

export function hostedPreviewForm(order: CheckoutAmount, config = gatewayConfig()) {
  const forwardUrl = localCheckoutPreviewUrl();
  assert(forwardUrl, 404, "Local checkout preview is unavailable.");
  assert(config.memberId && config.workingKey, 503, "Enter your merchant ID and working key to open checkout.");
  const returnUrl = new URL("/api/payments/preview/return", siteUrl()).href;
  return buildHostedForm({ ...order, reference: randomBytes(32).toString("hex") }, "127.0.0.1", config, {
    forwardUrl, merchantRedirectUrl: returnUrl, notificationUrl: returnUrl,
    paymentType: "PA", orderDescription: "Mission Noir checkout preview",
  });
}

const signedFields = z.object({
  paymentId: paymentIdInput, merchantTransactionId: merchantReference, amount: decimalAmount,
  checksum: z.string().regex(/^[a-f0-9]{32}$/i),
});
const notificationInput = signedFields.extend({ transactionStatus: z.enum(["Y", "N", "P"]) });
const returnInput = signedFields.extend({ currency: providerCurrency, status: z.string().regex(/^[a-z0-9_]{1,64}$/i) });

export function verifyCallback(kind: "notification" | "return", body: unknown, reference: string, config: GatewayConfig) {
  assert(config.workingKey, 503, "Gateway signature verification is unavailable.");
  const fields = kind === "notification" ? notificationInput.parse(body) : returnInput.parse(body);
  assert(fields.merchantTransactionId === reference, 400, "Gateway transaction reference mismatch.");
  const status = "status" in fields ? fields.status : fields.transactionStatus;
  const expected = responseChecksum(config, fields.paymentId, reference, fields.amount, status);
  assert(timingSafeEqual(Buffer.from(fields.checksum, "hex"), Buffer.from(expected, "hex")), 400, "Invalid gateway callback checksum.");
  return fields;
}

export const inquiryResult = z.object({
  paymentId: z.union([paymentIdInput, z.int().nonnegative().transform(String)]),
  merchantTransactionId: merchantReference, amount: decimalAmount, currency: providerCurrency,
  status: z.string().max(120), transactionStatus: z.string().max(32),
  refundamount: decimalAmount.optional(), chargebackamount: decimalAmount.optional(),
});
export type InquiryResult = z.infer<typeof inquiryResult>;
