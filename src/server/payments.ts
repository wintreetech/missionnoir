import { randomBytes } from "node:crypto";
import { creditAmountInput, creditsForAmount } from "@/lib/credit-pricing";
import { pointsPurchasePolicyVersion } from "@/lib/points";
import { z } from "zod";
import type { Types } from "mongoose";
import { checkoutAvailable, gatewayConfig, gatewayVerificationReady } from "@/lib/payments/transactworld/config";
import { hostedForm, merchantReference, minorUnits, verifyCallback, type InquiryResult } from "@/lib/payments/transactworld/protocol";
import { inquirePayment } from "@/lib/payments/transactworld/client";
import { database } from "./db";
import { assert, isDuplicate } from "./errors";
import { audit, PaymentOrder, ProcessedPaymentEvent, Wallet, type OrderData } from "./models";
import { changeWallet } from "./wallet";
import { currencyInput, sha256 } from "./security";
import { creditRates } from "./storefront";

export const checkoutInput = z.object({
  amountMinor: creditAmountInput, currency: currencyInput, quotedCredits: z.int().positive(),
  idempotencyKey: z.uuid(), terms: z.literal(true), cardBrand: z.enum(["VISA", "MC"]).optional(),
});

export async function createOrder(userId: Types.ObjectId, input: z.infer<typeof checkoutInput>, ip: string) {
  const config = gatewayConfig();
  assert(checkoutAvailable(config), 503, "Checkout is currently disabled.");
  assert(config.currencies.includes(input.currency), 409, "Checkout is unavailable for this currency.");
  const brand = input.cardBrand ?? config.brand;
  assert((config.brands ?? [config.brand]).includes(brand), 409, "This card network is currently unavailable.");
  await database();
  const ownerKey = { userId, idempotencyKey: input.idempotencyKey };
  let order = await PaymentOrder.findOne(ownerKey);
  if (!order) {
    const wallet = await Wallet.findOne({ userId }).select("balance").lean();
    assert(wallet && wallet.balance >= 0, 409, "Please contact support to review your Points Account before purchasing.");
    const credits = creditsForAmount(input.amountMinor, input.currency, await creditRates());
    assert(credits === input.quotedCredits, 409, "Points pricing has changed. Refresh this page to see your updated quote.");
    // Keep the existing merchant reference namespace for TransactWorld.
    const reference = `a6e17a017${randomBytes(28).toString("hex").slice(0, 55)}`;
    const db = await database();
    try {
      order = await db.connection.transaction(async session => {
        const saved = await new PaymentOrder({
          ...ownerKey, reference, packageName: "Mission Noir Points", purchasePolicyVersion: pointsPurchasePolicyVersion,
          amountMinor: input.amountMinor, currency: input.currency, credits,
          provider: "transactworld", environment: config.environment, gatewayOrigin: config.apiOrigin,
          paymentBrand: brand, status: "pending",
        }).save({ session });
        await audit("payment.created", reference, `${saved.amountMinor} ${saved.currency} minor units`, userId, session);
        return saved;
      });
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      order = await PaymentOrder.findOne(ownerKey);
    }
  }
  assert(order && !order.packageId && order.amountMinor === input.amountMinor && order.currency === input.currency &&
    order.credits === input.quotedCredits && order.environment === config.environment &&
    (!order.gatewayOrigin || order.gatewayOrigin === config.apiOrigin) && (order.paymentBrand ?? config.brand) === brand,
    409, "This checkout reference was already used for a different quote.");
  assert(order.status === "pending" && !order.paymentId, 409, "This checkout already has a gateway result. Check its status in your Points Account.");
  return { orderId: order.reference, ...hostedForm(order, ip, { ...config, brand }) };
}

export function verifyOrderMatch(order: OrderData, result: InquiryResult) {
  assert(order.paymentId === result.paymentId && order.reference === result.merchantTransactionId, 400, "The verified gateway reference does not match this order.");
  assert(order.amountMinor === minorUnits(result.amount) && order.currency === result.currency, 400, "The verified amount or currency does not match this order.");
}

export async function applyVerifiedPayment(reference: string, result: InquiryResult, environment: OrderData["environment"]) {
  const db = await database();
  return db.connection.transaction(async session => {
    const order = await PaymentOrder.findOne({ reference, environment }).session(session);
    assert(order, 404, "Gateway order could not be found.");
    verifyOrderMatch(order, result);
    const refund = result.refundamount === undefined ? undefined : minorUnits(result.refundamount);
    const dispute = result.chargebackamount === undefined ? undefined : minorUnits(result.chargebackamount);
    assert(!/refund|chargeback/i.test(result.status) || refund !== undefined || dispute !== undefined,
      503, "The gateway reversal requires authoritative cumulative amounts.");
    assert((refund ?? 0) <= order.amountMinor && (dispute ?? 0) <= order.amountMinor, 400, "The gateway reversal exceeds the order.");
    const previous = order.status;
    const captured = result.status === "capturesuccess" && result.transactionStatus === "Y";
    if (captured && !order.creditedAt) {
      await changeWallet({
        userId: order.userId, delta: order.credits, kind: "PURCHASE", reference,
        idempotencyKey: `purchase:${reference}`, reason: `Verified hosted payment · ${order.packageName}`,
      }, session);
      order.creditedAt = new Date();
    }
    order.refundedMinor = Math.max(order.refundedMinor, refund ?? 0);
    order.disputedMinor = Math.max(order.disputedMinor, dispute ?? 0);
    if (order.creditedAt) {
      const reversedMinor = Math.min(order.amountMinor, order.refundedMinor + order.disputedMinor);
      const target = Math.ceil(order.credits * reversedMinor / order.amountMinor);
      if (target > order.reversedCredits) {
        const requested = target - order.reversedCredits;
        const wallet = await Wallet.findOne({ userId: order.userId }).select("balance").session(session);
        const removed = Math.min(requested, Math.max(0, wallet?.balance ?? 0));
        if (removed > 0) {
          await changeWallet({
            userId: order.userId, delta: -removed, kind: "REFUND", reference,
            idempotencyKey: `reversal:${reference}:${target}`, reason: "Verified payment reversal",
          }, session);
        }
        if (requested > removed) {
          const unrecovered = requested - removed;
          order.unrecoveredCredits = (order.unrecoveredCredits ?? 0) + unrecovered;
          await audit("payment.reversal_review", reference, `${unrecovered} Points unavailable for reversal.`, undefined, session);
        }
        order.reversedCredits = target;
      }
      order.status = order.disputedMinor ? "disputed" : target === order.credits ? "refunded" : target > 0 ? "partially_refunded" : "paid";
    } else if (result.transactionStatus === "N") {
      order.status = "failed";
    }
    order.gatewayStatus = result.status;
    order.verifiedAt = new Date();
    await order.save({ session });
    if (previous !== order.status) await audit("payment.status_changed", reference, `${previous} → ${order.status}`, undefined, session);
    return order;
  });
}

export async function reconcilePayment(order: OrderData) {
  const config = gatewayConfig();
  assert(gatewayVerificationReady(config) && config.environment === order.environment &&
    (!order.gatewayOrigin || order.gatewayOrigin === config.apiOrigin), 503, "Gateway reconciliation is unavailable.");
  assert(order.paymentId, 409, "The payment gateway has yet to return a payment reference.");
  const result = await inquirePayment(order.paymentId, config);
  return applyVerifiedPayment(order.reference, result, config.environment);
}

export async function receiveCallback(kind: "notification" | "return", reference: string, payload: unknown) {
  merchantReference.parse(reference);
  const config = gatewayConfig();
  const verified = verifyCallback(kind, payload, reference, config);
  const db = await database();

  let order;
  try {
    order = await db.connection.transaction(async session => {
      const found = await PaymentOrder.findOne({ reference, environment: config.environment }).session(session);
      assert(found, 404, "Gateway order could not be found.");
      assert(!found.gatewayOrigin || found.gatewayOrigin === config.apiOrigin, 409, "This order belongs to a different gateway host.");
      assert(found.amountMinor === minorUnits(verified.amount) && (!("currency" in verified) || found.currency === verified.currency),
        400, "The gateway callback amount or currency does not match the order.");
      assert(!found.paymentId || found.paymentId === verified.paymentId, 409, "A different gateway payment is already linked to this order.");
      found.paymentId = verified.paymentId;
      await found.save({ session });
      const key = sha256(`${kind}|${reference}|${verified.paymentId}|${verified.checksum.toLowerCase()}`);
      await ProcessedPaymentEvent.updateOne({ key }, { $setOnInsert: { key, orderId: found._id, kind } }, { upsert: true, session });
      return found;
    });
  } catch (error) {
    if (isDuplicate(error)) assert(false, 409, "This gateway payment reference is already in use.");
    throw error;
  }
  return reconcilePayment(order);
}

export async function orderForOwner(userId: Types.ObjectId, reference: string) {
  merchantReference.parse(reference);
  const order = await PaymentOrder.findOne({ userId, reference });
  assert(order, 404, "Payment order could not be found.");
  return order;
}
