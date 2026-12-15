import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { missionCatalog } from "@/lib/catalog";
import { gatewayConfig } from "@/lib/payments/transactworld/config";
import { responseChecksum } from "@/lib/payments/transactworld/protocol";
import { register, consumeAccountToken, requestAccountEmail } from "@/server/accounts";
import { database } from "@/server/db";
import { premiumStages } from "@/server/mission-content";
import { beginReplay, createVersion, missionState, saveNotes, submitMissionAnswer, unlockMission } from "@/server/missions";
import { AgentProfile, AuditLog, Mission, models, PaymentOrder, ProcessedPaymentEvent, SiteSetting, User, UserAchievement, VerificationToken, Wallet, WalletLedgerEntry } from "@/server/models";
import { applyVerifiedPayment, checkoutInput, createOrder, orderForOwner, receiveCallback } from "@/server/payments";
import { checkPassword, sha256 } from "@/server/security";
import { accountMailTransport } from "@/server/smtp";
import { changeWallet } from "@/server/wallet";

const uri = process.env.TEST_MONGODB_URI;
const dbName = "agentvault_test_" + randomUUID().replaceAll("-", "");
const details = missionCatalog[0];
const authPassword = "first-testing-password";

async function member() {
  const email = `agent-${randomUUID()}@test.invalid`;
  await register({ email, password: authPassword, codename: "Grey Finch", terms: true });
  return (await User.findOne({ email }).orFail())._id;
}

function sandboxSettings() {
  vi.stubEnv("PAYMENTS_ENABLED", "true");
  vi.stubEnv("TW_ENVIRONMENT", "sandbox");
  vi.stubEnv("TW_GATEWAY_ORIGIN", "https://sandbox.transactworld.com");
  vi.stubEnv("HOSTED_CHECKOUT_URL", undefined);
  vi.stubEnv("HOSTED_API_ORIGIN", undefined);
  vi.stubEnv("HOSTED_SANDBOX_CHECKOUT_URL", undefined);
  vi.stubEnv("HOSTED_SANDBOX_API_ORIGIN", undefined);
  vi.stubEnv("PUBLIC_API_URL", "https://agentvault.example.com");
  vi.stubEnv("MEMBER_ID", "1000");
  vi.stubEnv("WORKING_KEY", "unit-test-key-only");
  vi.stubEnv("TW_AUTH_TOKEN", "test-inquiry-token");
}

async function payment(userId: Types.ObjectId, id = randomUUID()) {
  const result = await createOrder(userId, { amountMinor: 2500, currency: "EUR", quotedCredits: 125, idempotencyKey: id, terms: true }, "203.0.113.10");
  const paymentId = BigInt("0x" + result.orderId.slice(-16)).toString();
  const verified = {
    paymentId, merchantTransactionId: result.orderId, amount: "25.00", currency: "EUR" as const,
    status: "capturesuccess", transactionStatus: "Y",
  };
  const notifyBody = {
    paymentId, merchantTransactionId: result.orderId, amount: "25.00", transactionStatus: "Y",
    checksum: responseChecksum(gatewayConfig(), paymentId, result.orderId, "25.00", "Y"),
  };
  const returnBody = {
    paymentId, merchantTransactionId: result.orderId, amount: "25.00", currency: "EUR", status: "capturesuccess",
    checksum: responseChecksum(gatewayConfig(), paymentId, result.orderId, "25.00", "capturesuccess"),
  };
  return { result, verified, notifyBody, returnBody };
}

describe.skipIf(!uri)("Mission Noir MongoDB replica set", () => {
  beforeAll(async () => {
    process.env.MONGODB_URI = uri;
    process.env.MONGODB_DB = dbName;
    const db = await database();
    await Promise.all(models.map(model => model.init()));

    await db.connection.transaction(async session => {
      const mission = await new Mission(details).save({ session });
      mission.activeVersion = await createVersion(mission._id, details, premiumStages[details.slug], session);
      await mission.save({ session });
    });
  });

  afterAll(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("registers a member and wallet and uses verification and reset tokens once", async () => {
    const userId = await member();
    const user = await User.findById(userId).orFail();
    expect(await checkPassword(authPassword, user.passwordHash)).toBe(true);
    expect(user.passwordHash).toMatch(/^argon2id-v1:/);
    expect(user.passwordHash).not.toContain(authPassword);
    expect((await Wallet.findOne({ userId }).orFail()).balance).toBe(0);
    expect((await AgentProfile.findOne({ userId }).orFail()).codename).toBe("Grey Finch");
    const token = "a".repeat(64);
    await VerificationToken.create({ userId, digest: sha256(token), kind: "verify", expires: new Date(Date.now() + 120000) });
    await consumeAccountToken(token, "verify");
    await expect(consumeAccountToken(token, "verify")).rejects.toThrow("expired");
    expect((await User.findById(userId).orFail()).emailVerified).toBeInstanceOf(Date);
    const reset = "b".repeat(64);
    await VerificationToken.create({ userId, digest: sha256(reset), kind: "reset", expires: new Date(Date.now() + 120000) });
    await consumeAccountToken(reset, "reset", "new-testing-password");
    const changed = await User.findById(userId).orFail();
    expect(changed.sessionVersion).toBe(1);
    expect(await checkPassword("new-testing-password", changed.passwordHash)).toBe(true);
  });


  it("delivers account messages through SMTP and rate-limits repeated requests", async () => {
    const messages: string[] = [];
    let rejectRecipient = false;
    const smtp = createServer(socket => {
      socket.setEncoding("utf8");
      socket.write("220 fixture ESMTP\r\n");
      let pending = "";
      let message: string[] | undefined;
      socket.on("data", chunk => {
        pending += chunk;
        const lines = pending.split("\r\n");
        pending = lines.pop() ?? "";
        for (const line of lines) {
          if (message) {
            if (line === ".") {
              messages.push(message.join("\n").replaceAll("=\n", "").replaceAll("=3D", "="));
              message = undefined;
              socket.write("250 Accepted\r\n");
            } else message.push(line);
          } else if (rejectRecipient && line.startsWith("RCPT TO:")) {
            socket.write("550 No delivery fixture-sensitive-response\r\n");
          } else if (line === "DATA") {
            message = [];
            socket.write("354 End with a dot\r\n");
          } else if (line === "QUIT") {
            socket.end("221 Bye\r\n");
          } else {
            socket.write("250 OK\r\n");
          }
        }
      });
    });
    await new Promise<void>(resolve => smtp.listen(0, "127.0.0.1", resolve));
    try {
      const address = smtp.address();
      if (!address || typeof address === "string") throw new Error("Fixture SMTP is unavailable.");
      vi.stubEnv("SMTP_URL", 'smtp://127.0.0.1:' + address.port);
      vi.stubEnv("EMAIL_FROM", "Mission Noir <support@missionnoir.test>");
      vi.stubEnv("NEXTAUTH_URL", "https://missionnoir.test");
      await expect(accountMailTransport().transporter.verify()).resolves.toBe(true);
      expect(messages).toHaveLength(0);
      const email = 'mail-' + randomUUID() + '@test.invalid';
      await register({ email, password: authPassword, codename: "Night Fern", terms: true });
      expect(messages[0]).toContain("Subject: Verify your Mission Noir address");
      expect(messages[0]).toContain("This link expires in 24 hours.");
      expect(messages[0]).toContain('To: ' + email);
      expect(messages[0]).toContain("From: Mission Noir <support@missionnoir.test>");
      await requestAccountEmail(email, "verify");
      expect(messages[1]).toContain("Subject: Verify your Mission Noir address");
      const verifyToken = messages[1].match(/verify-email\?token=([a-f0-9]{64})/)?.[1];
      expect(verifyToken).toBeDefined();
      await consumeAccountToken(verifyToken!, "verify");
      await requestAccountEmail(email, "reset");
      expect(messages[2]).toContain("Subject: Reset your Mission Noir password");
      expect(messages[2]).toContain("This link expires in 30 minutes.");
      const resetToken = messages[2].match(/reset-password\?token=([a-f0-9]{64})/)?.[1];
      expect(resetToken).toBeDefined();
      await consumeAccountToken(resetToken!, "reset", "replacement-testing-password");
      const user = await User.findOne({ email }).orFail();
      expect(await checkPassword("replacement-testing-password", user.passwordHash)).toBe(true);
      for (let index = 0; index < 3; index++) await requestAccountEmail(email, "reset");
      await expect(requestAccountEmail(email, "reset")).rejects.toMatchObject({ status: 429 });
      const missing = 'absent-' + randomUUID() + '@test.invalid';
      const count = messages.length;
      await expect(requestAccountEmail(missing, "verify")).resolves.toBeUndefined();
      expect(messages).toHaveLength(count);

      rejectRecipient = true;
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        const rejected = 'rejected-' + randomUUID() + '@test.invalid';
        await expect(register({ email: rejected, password: authPassword, codename: "Grey Raven", terms: true })).resolves.toBeUndefined();
        expect(await User.exists({ email: rejected })).toBeTruthy();
        await expect(requestAccountEmail(rejected, "reset")).resolves.toBeUndefined();
        for (const [index, operation] of ["signup-verification", "password-reset"].entries()) {
          const [message, diagnostic] = log.mock.calls[index];
          expect(message).toBe("[Mission Noir SMTP]");
          expect(JSON.parse(diagnostic)).toEqual({ operation, stage: "recipient", code: "EENVELOPE", command: "RCPT TO", responseCode: 550 });
          expect(diagnostic).not.toContain(rejected);
          expect(diagnostic).not.toContain("fixture-sensitive-response");
        }
      } finally {
        log.mockRestore();
      }
    } finally {
      await new Promise<void>(resolve => smtp.close(() => resolve()));
    }
  });

  it("rejects inadequate balances and deducts mission credits once under concurrent unlocks", async () => {
    const userId = await member();
    await expect(unlockMission(userId, details.slug)).rejects.toThrow("insufficient Points");
    const db = await database();
    await db.connection.transaction(session => changeWallet({
      userId, delta: 40, kind: "ADJUSTMENT", reference: "test", idempotencyKey: `seed:${userId}`, reason: "Testing credits",
    }, session));
    await Promise.all([unlockMission(userId, details.slug), unlockMission(userId, details.slug), unlockMission(userId, details.slug)]);
    expect((await Wallet.findOne({ userId }).orFail()).balance).toBe(20);
    expect(await WalletLedgerEntry.countDocuments({ userId, kind: "MISSION" })).toBe(1);
    await saveNotes(userId, details.slug, "The berth was inbound.");
    expect((await missionState(userId, details.slug)).notes).toBe("The berth was inbound.");
    for (const [index, stage] of premiumStages[details.slug].entries()) {
      expect((await submitMissionAnswer(userId, details.slug, index, "no match")).correct).toBe(false);
      if (index + 1 === premiumStages[details.slug].length) {
        await Promise.all([submitMissionAnswer(userId, details.slug, index, stage.answers[0]),
          submitMissionAnswer(userId, details.slug, index, stage.answers[0])]);
      } else {
        expect((await submitMissionAnswer(userId, details.slug, index, stage.answers[0])).correct).toBe(true);
      }
    }
    expect((await missionState(userId, details.slug)).complete).toBe(true);
    expect((await AgentProfile.findOne({ userId }).orFail()).xp).toBe(200);
    expect(await UserAchievement.countDocuments({ userId })).toBe(1);
    expect((await beginReplay(userId, details.slug)).index).toBe(0);
    for (const [index, stage] of premiumStages[details.slug].entries()) {
      expect((await submitMissionAnswer(userId, details.slug, index, stage.answers[0], true)).correct).toBe(true);
    }
    expect((await missionState(userId, details.slug)).complete).toBe(true);
    expect((await AgentProfile.findOne({ userId }).orFail()).xp).toBe(200);
    expect(await UserAchievement.countDocuments({ userId })).toBe(1);
  });

  it("records an immutable owned quote and prevents concurrent duplicate order creation", async () => {
    sandboxSettings();
    const userId = await member();
    const anotherUser = await member();
    const key = randomUUID();
    const [a, b] = await Promise.all([payment(userId, key), payment(userId, key)]);
    expect(a.result.orderId).toBe(b.result.orderId);
    const order = await orderForOwner(userId, a.result.orderId);
    expect(order).toMatchObject({ amountMinor: 2500, currency: "EUR", credits: 125, status: "pending" });
    await expect(orderForOwner(anotherUser, a.result.orderId)).rejects.toThrow("could not be found");
  });

  it("validates slider amounts and freezes the credit quote for retries", async () => {
    sandboxSettings();
    const userId = await member();
    const quote = { amountMinor: 2500, currency: "EUR", quotedCredits: 125, idempotencyKey: randomUUID(), terms: true } as const;
    for (const amountMinor of [100, 999, 50001]) {
      expect(checkoutInput.safeParse({ ...quote, amountMinor }).success).toBe(false);
    }
    const start = (input: Parameters<typeof createOrder>[1]) => createOrder(userId, input, "203.0.113.10");
    await expect(start({ ...quote, quotedCredits: 9000 })).rejects.toThrow("pricing has changed");
    const { orderId, paymentData } = await start(quote);
    expect(paymentData).toMatchObject({ amount: "25.00", currency: "EUR", orderDescription: "125 Mission Noir Points" });
    await SiteSetting.create({ key: "creditRates", value: JSON.stringify({ USD: 5, EUR: 6 }) });
    try {
      expect((await start(quote)).orderId).toBe(orderId);
      await expect(start({ ...quote, amountMinor: 1000 })).rejects.toThrow("different quote");
      await expect(start({ ...quote, idempotencyKey: randomUUID() })).rejects.toThrow("pricing has changed");
      vi.stubEnv("HOSTED_SANDBOX_CHECKOUT_URL", "https://alternate-checkout.example.com/hosted?profile=test");
      await expect(start(quote)).resolves.toMatchObject({ orderId, forwardUrl: "https://alternate-checkout.example.com/hosted?profile=test" });
      vi.stubEnv("HOSTED_SANDBOX_API_ORIGIN", "https://different-gateway.example.com");
      await expect(start(quote)).rejects.toThrow("different quote");
    } finally {
      await SiteSetting.deleteOne({ key: "creditRates" });
    }
  });

  it("signs the selected card network and preserves it when retrying checkout", async () => {
    sandboxSettings();
    const userId = await member();
    const quote = { amountMinor: 2500, currency: "EUR", quotedCredits: 125, idempotencyKey: randomUUID(), terms: true } as const;
    vi.stubEnv("PAYMENT_BRAND", "VISA");
    vi.stubEnv("PAYMENT_BRANDS", "");
    const start = (cardBrand: "VISA" | "MC") => createOrder(userId, { ...quote, cardBrand }, "203.0.113.10");
    await expect(start("MC")).rejects.toThrow("card network is currently unavailable");
    vi.stubEnv("PAYMENT_BRANDS", "VISA,MC");
    const checkout = await start("MC");
    expect(checkout.paymentData.paymentBrand).toBe("MC");
    await expect(start("MC")).resolves.toMatchObject({ orderId: checkout.orderId });
    await expect(start("VISA")).rejects.toThrow("different quote");
  });

  it("checks signatures, reference, amount, currency, and independently confirms capture", async () => {
    sandboxSettings();
    const userId = await member();
    const { result, verified, notifyBody, returnBody } = await payment(userId);
    await expect(receiveCallback("notification", result.orderId, { ...notifyBody, checksum: "a".repeat(32) })).rejects.toThrow("checksum");
    await expect(receiveCallback("return", result.orderId, { ...returnBody, currency: "USD" })).rejects.toThrow("currency");
    await expect(applyVerifiedPayment("a6e17a017" + "c".repeat(55), verified, "sandbox")).rejects.toThrow("could not be found");
    const fetcher = vi.fn(() => Promise.resolve(Response.json({ ...verified, status: "authorizationsuccess" })));
    vi.stubGlobal("fetch", fetcher);
    await receiveCallback("notification", result.orderId, notifyBody);
    expect((await Wallet.findOne({ userId }).orFail()).balance).toBe(0);
    expect((await applyVerifiedPayment(result.orderId, { ...verified, status: "declined", transactionStatus: "N" }, "sandbox")).status).toBe("failed");
    await expect(applyVerifiedPayment(result.orderId, { ...verified, amount: "9.99" }, "sandbox")).rejects.toThrow("amount");
    await expect(applyVerifiedPayment(result.orderId, { ...verified, currency: "USD" }, "sandbox")).rejects.toThrow("currency");
    await expect(applyVerifiedPayment(result.orderId, { ...verified, paymentId: "1" }, "sandbox")).rejects.toThrow("reference");
    fetcher.mockImplementation(() => Promise.resolve(Response.json(verified)));
    vi.stubEnv("HOSTED_SANDBOX_CHECKOUT_URL", "");
    await Promise.all([
      receiveCallback("return", result.orderId, returnBody),
      receiveCallback("notification", result.orderId, notifyBody),
      receiveCallback("notification", result.orderId, notifyBody),
      receiveCallback("return", result.orderId, returnBody),
    ]);
    const order = await orderForOwner(userId, result.orderId);
    expect(order.status).toBe("paid");
    expect(await ProcessedPaymentEvent.countDocuments({ orderId: order._id })).toBe(2);
    expect(await WalletLedgerEntry.countDocuments({ userId, kind: "PURCHASE" })).toBe(1);
    expect((await Wallet.findOne({ userId }).orFail()).balance).toBe(125);

    await expect(applyVerifiedPayment(result.orderId, { ...verified, status: "refundsuccess" }, "sandbox")).rejects.toThrow("authoritative");
    const refund = { ...verified, status: "refundsuccess", refundamount: "5.00" };
    await Promise.all([applyVerifiedPayment(result.orderId, refund, "sandbox"), applyVerifiedPayment(result.orderId, refund, "sandbox")]);
    expect((await Wallet.findOne({ userId }).orFail()).balance).toBe(100);
    await applyVerifiedPayment(result.orderId, { ...refund, refundamount: "25.00" }, "sandbox");
    await applyVerifiedPayment(result.orderId, verified, "sandbox");
    expect((await PaymentOrder.findOne({ reference: result.orderId }).orFail()).status).toBe("refunded");
    expect((await Wallet.findOne({ userId }).orFail()).balance).toBe(0);
    expect(await WalletLedgerEntry.countDocuments({ userId, kind: "REFUND" })).toBe(2);
  });

  it("caps a verified chargeback at available Points and records any shortfall once", async () => {
    sandboxSettings();
    const userId = await member();
    const { result, verified, notifyBody } = await payment(userId);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(verified)));
    await receiveCallback("notification", result.orderId, notifyBody);
    const db = await database();
    await db.connection.transaction(session => changeWallet({
      userId, delta: -100, kind: "ADJUSTMENT", reference: "spend", idempotencyKey: 'spend:' + userId, reason: "Fixture usage",
    }, session));
    const chargeback = { ...verified, status: "chargeback", chargebackamount: "25.00" };
    await Promise.all([applyVerifiedPayment(result.orderId, chargeback, "sandbox"), applyVerifiedPayment(result.orderId, chargeback, "sandbox")]);
    expect(await orderForOwner(userId, result.orderId)).toMatchObject({
      status: "disputed", disputedMinor: 2500, reversedCredits: 125, unrecoveredCredits: 100,
      purchasePolicyVersion: "2026-12-14",
    });
    expect((await Wallet.findOne({ userId }).orFail()).balance).toBe(0);
    expect(await WalletLedgerEntry.countDocuments({ userId, kind: "REFUND", delta: -25 })).toBe(1);
    expect(await AuditLog.countDocuments({ action: "payment.reversal_review", reference: result.orderId })).toBe(1);
    await db.connection.transaction(session => changeWallet({
      userId, delta: 20, kind: "ADJUSTMENT", reference: "new", idempotencyKey: 'new:' + userId, reason: "New Points",
    }, session));
    await applyVerifiedPayment(result.orderId, chargeback, "sandbox");
    expect((await Wallet.findOne({ userId }).orFail()).balance).toBe(20);
  });

});
