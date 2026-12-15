import { randomBytes } from "node:crypto";
import { z } from "zod";
import { database } from "./db";
import { assert, isDuplicate } from "./errors";
import { AgentProfile, AnalyticsEvent, audit, User, VerificationToken, Wallet } from "./models";
import { accountMailTransport, smtpFailure } from "./smtp";
import { codenameInput, emailInput, hashPassword, limit, passwordInput, sha256, siteUrl } from "./security";

export const registrationInput = z.object({
  email: emailInput, password: passwordInput, codename: codenameInput, terms: z.literal(true),
});
export const tokenInput = z.string().regex(/^[a-f0-9]{64}$/);

type MailOperation = "signup-verification" | "resend-verification" | "password-reset";

async function sendToken(userId: string, email: string, kind: "verify" | "reset", operation: MailOperation) {
  let phase: "configuration" | "prepare-message" | "smtp" = "configuration";
  try {
    const { transporter, from } = accountMailTransport();
    phase = "prepare-message";
    const token = randomBytes(32).toString("hex");
    const lifetime = kind === "verify"
      ? { milliseconds: 24 * 60 * 60_000, label: "24 hours" }
      : { milliseconds: 30 * 60_000, label: "30 minutes" };
    await VerificationToken.create({ userId, kind, digest: sha256(token), expires: new Date(Date.now() + lifetime.milliseconds) });
    const url = new URL(kind === "verify" ? "/verify-email" : "/reset-password", siteUrl());
    url.searchParams.set("token", token);
    const subject = kind === "verify" ? "Verify your Mission Noir address" : "Reset your Mission Noir password";
    phase = "smtp";
    await transporter.sendMail({
      from, to: { name: "", address: email }, subject, text: subject + ": " + url.href + "\n\nThis link expires in " + lifetime.label + ".",
    });
  } catch (error) {
    console.error("[Mission Noir SMTP]", JSON.stringify({ operation, ...smtpFailure(error, phase) }));
  }
}

export async function register(input: z.infer<typeof registrationInput>) {
  const db = await database();
  const passwordHash = await hashPassword(input.password);
  try {
    const id = await db.connection.transaction(async session => {
      const user = await new User({ email: input.email, passwordHash }).save({ session });
      await new AgentProfile({ userId: user._id, codename: input.codename }).save({ session });
      await new Wallet({ userId: user._id }).save({ session });
      await new AnalyticsEvent({ kind: "registration" }).save({ session });
      await audit("account.registered", user.id, "Accepted account terms.", user._id, session);
      return user.id;
    });
    if (process.env.SMTP_URL || process.env.NODE_ENV === "production") {
      await sendToken(id, input.email, "verify", "signup-verification");
    }
  } catch (error) {
    if (!isDuplicate(error)) throw error;
  }
}

export async function requestAccountEmail(email: string, kind: "verify" | "reset") {
  await limit(`email-${kind}`, email, 4, 3600);
  const user = await User.findOne({ email, disabled: false });
  if (user && (kind === "reset" || !user.emailVerified)) {
    await sendToken(user.id, email, kind, kind === "verify" ? "resend-verification" : "password-reset");
  }
}

export async function consumeAccountToken(token: string, kind: "verify" | "reset", password?: string) {
  const db = await database();
  const passwordHash = password === undefined ? undefined : await hashPassword(password);
  await db.connection.transaction(async session => {
    const entry = await VerificationToken.findOneAndDelete({ digest: sha256(token), kind, expires: { $gt: new Date() } }, { session });
    assert(entry, 400, "This link has expired or already been used. Request a new one.");
    const user = await User.findOne({ _id: entry.userId, disabled: false }).session(session);
    assert(user, 400, "This link cannot be used.");
    if (kind === "reset" && passwordHash !== undefined) {
      user.passwordHash = passwordHash;
      user.sessionVersion += 1;
    } else {
      user.emailVerified ??= new Date();
    }
    await user.save({ session });
    await VerificationToken.deleteMany({ userId: user._id, kind }).session(session);
    await audit(`account.${kind}`, user.id, "One-time email token consumed.", user._id, session);
  });
}
