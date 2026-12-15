import mongoose, { Schema, type Model, type Types, type ClientSession } from "mongoose";
import { missionImages, puzzleTypes, type Mission as MissionData, type CreditPackage as PackageData, type Stage } from "@/lib/catalog";

type Timed = { createdAt: Date; updatedAt: Date };
type Ref = Types.ObjectId;
const oid = Schema.Types.ObjectId;
const integer = { type: Number, required: true, validate: Number.isSafeInteger };
const positive = { ...integer, min: 1 };
const string = { type: String, required: true };
const time = { timestamps: true, strict: "throw" } as const;

function model<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

export type UserData = Timed & { email: string; passwordHash: string; role: "USER" | "ADMIN"; emailVerified?: Date; disabled: boolean; sessionVersion: number };
export const User = model("User", new Schema<UserData>({
  email: { ...string, unique: true }, passwordHash: string,
  role: { ...string, enum: ["USER", "ADMIN"], default: "USER" },
  emailVerified: Date, disabled: { type: Boolean, default: false }, sessionVersion: { ...integer, default: 0 },
}, time));

export const Account = model("Account", new Schema<Timed & { userId: Ref; provider: string; providerAccountId: string }>({
  userId: { type: oid, required: true, index: true }, provider: string, providerAccountId: string,
}, time).index({ provider: 1, providerAccountId: 1 }, { unique: true }));

export const Session = model("Session", new Schema<Timed & { userId: Ref; sessionToken: string; expires: Date }>({
  userId: { type: oid, required: true, index: true }, sessionToken: { ...string, unique: true },
  expires: { type: Date, required: true, expires: 0 },
}, time));

export const VerificationToken = model("VerificationToken", new Schema<Timed & { userId: Ref; kind: "verify" | "reset"; digest: string; expires: Date }>({
  userId: { type: oid, required: true, index: true }, kind: { ...string, enum: ["verify", "reset"] },
  digest: { ...string, unique: true }, expires: { type: Date, required: true, expires: 0 },
}, time));

export const AgentProfile = model("AgentProfile", new Schema<Timed & { userId: Ref; codename: string; xp: number; avatar?: string; tourPreference?: "completed" | "skipped"; sound?: boolean; reducedMotion?: boolean }>({
  userId: { type: oid, required: true, unique: true }, codename: string, xp: { ...integer, min: 0, default: 0 },
  avatar: { type: String, enum: ["signal", "specter", "vector"], default: "signal" },
  tourPreference: { type: String, enum: ["completed", "skipped"] },
  sound: { type: Boolean, default: false }, reducedMotion: { type: Boolean, default: false },
}, time));

export const Mission = model("Mission", new Schema<Timed & MissionData & { activeVersion?: Ref; stageCount: number }>({
  slug: { ...string, unique: true }, title: string, description: string, briefing: string, characters: [String],
  difficulty: { ...string, enum: ["Beginner", "Intermediate", "Advanced"] }, credits: { ...integer, min: 0 }, xp: { ...integer, min: 0 }, badge: string,
  minutes: positive, image: { ...string, enum: missionImages },
  status: { ...string, enum: ["draft", "published", "archived"], index: true },
  stageCount: positive, activeVersion: oid,
}, time));

export type MissionVersionData = Timed & { missionId: Ref; revision: number; briefing: string; characters: string[]; title: string; xp: number; badge: string };
export const MissionVersion = model("MissionVersion", new Schema<MissionVersionData>({
  missionId: { type: oid, required: true }, revision: positive, briefing: string, characters: [String], title: string, xp: { ...integer, min: 0 }, badge: string,
}, time).index({ missionId: 1, revision: 1 }, { unique: true }));

export const MissionStage = model("MissionStage", new Schema<Timed & Stage & { versionId: Ref; index: number }>({
  versionId: { type: oid, required: true }, index: { ...integer, min: 0 },
  title: string, type: { ...string, enum: puzzleTypes }, prompt: string, artifact: String,
  options: [String], hints: [String], evidence: [{ _id: false, label: string, detail: string }], answers: [String],
}, time).index({ versionId: 1, index: 1 }, { unique: true }));

export const MissionProgress = model("MissionProgress", new Schema<Timed & { userId: Ref; missionId: Ref; index: number; completedAt?: Date; notes: string; replayIndex?: number }>({
  userId: { type: oid, required: true }, missionId: { type: oid, required: true },
  index: { ...integer, min: 0, default: 0 }, notes: { type: String, default: "" }, completedAt: Date, replayIndex: { ...integer, required: false, min: 0 },
}, time).index({ userId: 1, missionId: 1 }, { unique: true }));

export const MissionEntitlement = model("MissionEntitlement", new Schema<Timed & { userId: Ref; missionId: Ref; versionId: Ref; credits: number }>({
  userId: { type: oid, required: true }, missionId: { type: oid, required: true },
  versionId: { type: oid, required: true }, credits: positive,
}, time).index({ userId: 1, missionId: 1 }, { unique: true }));

export const PuzzleAttempt = model("PuzzleAttempt", new Schema<Timed & { userId: Ref; missionId: Ref; versionId: Ref; index: number; correct: boolean }>({
  userId: { type: oid, required: true, index: true }, missionId: { type: oid, required: true },
  versionId: { type: oid, required: true }, index: { ...integer, min: 0 }, correct: { type: Boolean, required: true },
}, time));

export const Wallet = model("Wallet", new Schema<Timed & { userId: Ref; balance: number }>({
  userId: { type: oid, required: true, unique: true }, balance: { ...integer, default: 0 },
}, time));

export type LedgerKind = "PURCHASE" | "MISSION" | "REFUND" | "ADJUSTMENT";
export const WalletLedgerEntry = model("WalletLedgerEntry", new Schema<Timed & { userId: Ref; delta: number; balanceAfter: number; kind: LedgerKind; reference: string; idempotencyKey: string; reason: string }>({
  userId: { type: oid, required: true, immutable: true }, delta: { ...integer, immutable: true },
  balanceAfter: { ...integer, immutable: true }, kind: { ...string, enum: ["PURCHASE", "MISSION", "REFUND", "ADJUSTMENT"], immutable: true },
  reference: { ...string, immutable: true }, idempotencyKey: { ...string, unique: true, immutable: true }, reason: { ...string, immutable: true },
}, { ...time, timestamps: { createdAt: true, updatedAt: false } }).index({ userId: 1, createdAt: -1 }));

export const CreditPackage = model("CreditPackage", new Schema<Timed & PackageData>({
  slug: string, name: string, currency: { ...string, enum: ["USD", "EUR"] }, amountMinor: positive,
  credits: positive, active: { type: Boolean, default: true },
}, time).index({ slug: 1, currency: 1 }, { unique: true }));

export type PaymentStatus = "pending" | "failed" | "paid" | "partially_refunded" | "refunded" | "disputed";
export type OrderData = Timed & {
  userId: Ref; reference: string; idempotencyKey: string; packageId?: Ref; packageName: string; amountMinor: number;
  currency: "USD" | "EUR"; credits: number; provider: "transactworld"; environment: "sandbox" | "live";
  gatewayOrigin?: string; paymentBrand?: string; paymentId?: string; status: PaymentStatus; creditedAt?: Date; refundedMinor: number;
  disputedMinor: number; reversedCredits: number; unrecoveredCredits?: number; purchasePolicyVersion?: string;
  gatewayStatus?: string; verifiedAt?: Date; lastCheckedAt?: Date;
};
export const PaymentOrder = model("PaymentOrder", new Schema<OrderData>({
  userId: { type: oid, required: true }, reference: { ...string, unique: true }, idempotencyKey: string,
  packageId: { type: oid }, packageName: string, amountMinor: positive,
  currency: { ...string, enum: ["USD", "EUR"] }, credits: positive, provider: { ...string, enum: ["transactworld"] },
  environment: { ...string, enum: ["sandbox", "live"] }, gatewayOrigin: String, paymentBrand: String, paymentId: String,
  status: { ...string, enum: ["pending", "failed", "paid", "partially_refunded", "refunded", "disputed"], default: "pending" },
  creditedAt: Date, refundedMinor: { ...integer, default: 0 }, disputedMinor: { ...integer, default: 0 },
  reversedCredits: { ...integer, default: 0 }, unrecoveredCredits: { ...integer, min: 0, required: false },
  purchasePolicyVersion: { type: String, immutable: true }, gatewayStatus: String, verifiedAt: Date, lastCheckedAt: Date,
}, time)
  .index({ userId: 1, idempotencyKey: 1 }, { unique: true })
  .index({ environment: 1, paymentId: 1 }, { unique: true, partialFilterExpression: { paymentId: { $type: "string" } } })
  .index({ userId: 1, createdAt: -1 }).index({ lastCheckedAt: 1, createdAt: -1 }));

export const ProcessedPaymentEvent = model("ProcessedPaymentEvent", new Schema<Timed & { key: string; orderId: Ref; kind: string }>({
  key: { ...string, unique: true }, orderId: { type: oid, required: true, index: true }, kind: string,
}, time));

export const Achievement = model("Achievement", new Schema<Timed & { key: string; title: string; missionId: Ref }>({
  key: { ...string, unique: true }, title: string, missionId: { type: oid, required: true },
}, time));

export const UserAchievement = model("UserAchievement", new Schema<Timed & { userId: Ref; achievementId: Ref; title: string }>({
  userId: { type: oid, required: true }, achievementId: { type: oid, required: true }, title: string,
}, time).index({ userId: 1, achievementId: 1 }, { unique: true }));

export const SupportTicket = model("SupportTicket", new Schema<Timed & { email: string; subject: string; message: string; closed: boolean }>({
  email: string, subject: string, message: string, closed: { type: Boolean, default: false },
}, time));

export const AuditLog = model("AuditLog", new Schema<Timed & { actorId?: Ref; action: string; reference: string; detail: string }>({
  actorId: oid, action: { ...string, index: true }, reference: string, detail: string,
}, time).index({ createdAt: -1 }));

export const SiteSetting = model("SiteSetting", new Schema<Timed & { key: string; value: string }>({
  key: { ...string, unique: true }, value: string,
}, time));

export const AnalyticsEvent = model("AnalyticsEvent", new Schema<Timed & { kind: string; day?: string; fingerprint?: string }>({
  kind: { ...string, index: true }, day: String, fingerprint: String,
}, time).index({ kind: 1, day: 1, fingerprint: 1 }, { unique: true, partialFilterExpression: { fingerprint: { $type: "string" } } }));

export const RateBucket = model("RateBucket", new Schema<{ _id: string; count: number; expires: Date }>({
  _id: string, count: integer, expires: { type: Date, required: true, expires: 0 },
}));

export const models = [
  User, Account, Session, VerificationToken, AgentProfile, Mission, MissionVersion, MissionStage, MissionProgress,
  MissionEntitlement, PuzzleAttempt, Wallet, WalletLedgerEntry, CreditPackage, PaymentOrder, ProcessedPaymentEvent,
  Achievement, UserAchievement, SupportTicket, AuditLog, SiteSetting, AnalyticsEvent, RateBucket,
];

export async function audit(action: string, reference: string, detail: string, actorId?: Ref, session?: ClientSession) {
  await new AuditLog({ action, reference, detail, actorId }).save({ session });
}
