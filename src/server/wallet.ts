import type { ClientSession, Types } from "mongoose";
import { Wallet, WalletLedgerEntry, type LedgerKind } from "./models";
import { assert } from "./errors";

type LedgerMutation = {
  userId: Types.ObjectId; delta: number; kind: LedgerKind;
  reference: string; idempotencyKey: string; reason: string;
};

export async function changeWallet(input: LedgerMutation, session: ClientSession) {
  assert(Number.isSafeInteger(input.delta) && input.delta !== 0, 400, "Points changes must be whole numbers.");
  const existing = await WalletLedgerEntry.findOne({ idempotencyKey: input.idempotencyKey }).session(session);
  if (existing) {
    assert(existing.userId.equals(input.userId) && existing.delta === input.delta && existing.kind === input.kind &&
      existing.reference === input.reference, 409, "This transaction reference was already used.");
    return existing;
  }

  const filter = input.delta < 0
    ? { userId: input.userId, balance: { $gte: -input.delta } }
    : { userId: input.userId };
  const wallet = await Wallet.findOneAndUpdate(filter, { $inc: { balance: input.delta } }, { returnDocument: "after", session });
  assert(wallet, 409, "There are insufficient Points for this transaction.");
  assert(Number.isSafeInteger(wallet.balance), 409, "The Points Balance is outside the supported range.");
  return new WalletLedgerEntry({ ...input, balanceAfter: wallet.balance }).save({ session });
}
