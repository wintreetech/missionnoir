import { z } from "zod";
import type { Types } from "mongoose";
import { creditRatesKey, type CreditRates } from "@/lib/credit-pricing";
import { database } from "./db";
import { assert } from "./errors";
import { AuditLog, audit, SiteSetting, SupportTicket, User } from "./models";
import { changeWallet } from "./wallet";
import { objectIdInput } from "./security";

export async function saveCreditRates(actor: Types.ObjectId, rates: CreditRates) {
  await saveSetting(actor, { [creditRatesKey]: JSON.stringify(rates) });
}

export async function changeUserStatus(actor: Types.ObjectId, id: string, disabled: boolean) {
  const db = await database();
  await db.connection.transaction(async session => {
    const user = await User.findOne({ _id: id, role: "USER" }).session(session);
    assert(user, 404, "User account could not be found.");
    if (user.disabled === disabled) return;
    user.disabled = disabled;
    user.sessionVersion += 1;
    await user.save({ session });
    await audit(disabled ? "user.suspended" : "user.reactivated", id, user.email, actor, session);
  });
}

export const adjustmentInput = z.object({
  id: objectIdInput, delta: z.int().min(-1000000).max(1000000).refine(value => value !== 0, "Enter a nonzero adjustment."),
  reason: z.string().trim().min(8).max(400), idempotencyKey: z.uuid(),
});

export async function adjustWallet(actor: Types.ObjectId, input: z.infer<typeof adjustmentInput>) {
  const db = await database();
  const reference = `adjustment:${input.idempotencyKey}`;
  await db.connection.transaction(async session => {
    const user = await User.findById(input.id).session(session);
    assert(user, 404, "User account could not be found.");
    const entry = await changeWallet({
      userId: user._id, delta: input.delta, kind: "ADJUSTMENT", reference, idempotencyKey: reference, reason: input.reason,
    }, session);
    const auditKey = String(entry._id);
    const alreadyAudited = await AuditLog.exists({ action: "wallet.adjusted", reference: auditKey }).session(session);
    if (!alreadyAudited) await audit("wallet.adjusted", auditKey, `${user.id} · ${input.delta} · ${input.reason}`, actor, session);
  });
}

export async function saveSetting(actor: Types.ObjectId, settings: Record<string, string>) {
  const db = await database();
  await db.connection.transaction(async session => {
    for (const [key, value] of Object.entries(settings)) {
      const previous = await SiteSetting.findOne({ key }).session(session);
      if (previous?.value === value) continue;
      await SiteSetting.updateOne({ key }, { $set: { value } }, { upsert: true, session });
      await audit("site.setting_changed", key, value || "Setting cleared", actor, session);
    }
  });
}

export async function closeTicket(actor: Types.ObjectId, id: string) {
  const db = await database();
  await db.connection.transaction(async session => {
    const updated = await SupportTicket.findOneAndUpdate({ _id: id, closed: false }, { closed: true }, { session });
    if (updated) await audit("support.closed", id, updated.subject, actor, session);
  });
}
