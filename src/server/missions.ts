import { z } from "zod";
import { connection } from "next/server";
import type { ClientSession, Types } from "mongoose";
import { missionCatalog, missionImages, puzzleTypes, type CatalogMission, type Mission as MissionData, type Stage } from "@/lib/catalog";
import { database, databaseConfigured } from "./db";
import { assert } from "./errors";
import { answerMatches, normalizeAnswer, publicStage } from "./mission-content";
import {
  Achievement, AgentProfile, AnalyticsEvent, audit, Mission, MissionEntitlement, MissionProgress, MissionStage,
  MissionVersion, PuzzleAttempt, UserAchievement,
} from "./models";
import { slugInput } from "./security";
import { changeWallet } from "./wallet";

const short = z.string().trim().min(1).max(120);
const stageInput = z.object({
  title: short, type: z.enum(puzzleTypes), prompt: z.string().trim().min(1).max(2000),
  artifact: z.string().max(3000).optional(), options: z.array(short).max(12),
  hints: z.array(z.string().trim().min(1).max(600)).max(8),
  evidence: z.array(z.object({ label: short, detail: z.string().trim().min(1).max(1500) })).max(12),
  answers: z.array(short).min(1).max(12),
}).refine(stage => {
  if (stage.options.length < 2 && ["choice", "dialogue"].includes(stage.type)) return false;
  const options = stage.options.map(normalizeAnswer);
  return new Set(options).size === options.length && (!options.length || stage.answers.every(answer => options.includes(normalizeAnswer(answer))));
}, "Choice puzzles need distinct options and each accepted answer must match an option.");

export const missionInput = z.object({
  slug: slugInput.refine(value => value !== "first-signal", "The demo slug is reserved."),
  title: short, description: z.string().trim().min(1).max(380), briefing: z.string().trim().min(1).max(3000),
  characters: z.array(short).min(1).max(16), difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  credits: z.int().min(1).max(100000), xp: z.int().min(1).max(10000), badge: short, minutes: z.int().min(1).max(600),
  image: z.enum(missionImages), status: z.enum(["draft", "published", "archived"]),
  stages: z.array(stageInput).min(1).max(30),
});

function catalogItem(row: CatalogMission): CatalogMission {
  return {
    slug: row.slug, title: row.title, description: row.description, briefing: row.briefing, characters: row.characters,
    difficulty: row.difficulty, credits: row.credits, xp: row.xp, badge: row.badge, minutes: row.minutes,
    image: row.image, status: row.status, stageCount: row.stageCount,
  };
}

export async function availableMissions() {
  if (!databaseConfigured()) return missionCatalog;
  await connection();
  await database();
  const rows = await Mission.find({ status: "published", credits: { $gt: 0 } }).sort({ credits: 1 }).lean();
  return rows.map(catalogItem);
}

export async function createVersion(missionId: Types.ObjectId, details: MissionData, stages: Stage[], session: ClientSession) {
  const latest = await MissionVersion.findOne({ missionId }).sort({ revision: -1 }).session(session);
  const version = await new MissionVersion({
    missionId, revision: (latest?.revision ?? 0) + 1, title: details.title,
    briefing: details.briefing, characters: details.characters, xp: details.xp, badge: details.badge,
  }).save({ session });
  await MissionStage.insertMany(stages.map((stage, index) => ({ ...stage, versionId: version._id, index })), { session });
  return version._id;
}

export async function saveMission(input: z.infer<typeof missionInput>, actorId: Types.ObjectId, missionId?: string) {
  const db = await database();
  const { stages, ...details } = input;
  return db.connection.transaction(async session => {
    const existing = missionId ? await Mission.findById(missionId).session(session) : null;
    assert(!missionId || existing, 404, "Mission could not be found.");
    assert(!existing || existing.slug === details.slug, 400, "The slug is permanent after creation.");
    // Updating the mission document serializes edits before allocating the next version.
    const mission = existing ?? new Mission({ ...details, stageCount: stages.length });
    mission.set({ ...details, stageCount: stages.length });
    await mission.save({ session });
    mission.activeVersion = await createVersion(mission._id, details, stages, session);
    await mission.save({ session });
    await audit(existing ? "mission.updated" : "mission.created", mission.slug, details.status, actorId, session);
    return mission.id;
  });
}

export async function unlockMission(userId: Types.ObjectId, slug: string) {
  const db = await database();
  return db.connection.transaction(async session => {
    const mission = await Mission.findOne({ slug }).session(session);
    assert(mission, 404, "Mission could not be found.");
    const key = { userId, missionId: mission._id };
    if (await MissionEntitlement.exists(key).session(session)) return;
    assert(mission.status === "published" && mission.credits > 0 && mission.activeVersion, 404, "Mission is unavailable.");
    await changeWallet({
      userId, delta: -mission.credits, kind: "MISSION", reference: mission.slug,
      idempotencyKey: `mission:${userId}:${mission.id}`, reason: mission.title,
    }, session);
    await new MissionEntitlement({ ...key, versionId: mission.activeVersion, credits: mission.credits }).save({ session });
    await new MissionProgress(key).save({ session });
    await new AnalyticsEvent({ kind: "premium_unlock" }).save({ session });
  });
}

async function ownedMission(userId: Types.ObjectId, slug: string, session?: ClientSession) {
  const mission = await Mission.findOne({ slug }).session(session ?? null);
  assert(mission, 404, "Mission could not be found.");
  const entitlement = await MissionEntitlement.findOne({ userId, missionId: mission._id }).session(session ?? null);
  assert(entitlement, 403, "Unlock this mission to access the case file.");
  return { mission, entitlement };
}

export async function missionState(userId: Types.ObjectId, slug: string) {
  const { mission, entitlement } = await ownedMission(userId, slug);
  const [version, progress, stages] = await Promise.all([
    MissionVersion.findById(entitlement.versionId).lean(),
    MissionProgress.findOne({ userId, missionId: mission._id }).lean(),
    MissionStage.find({ versionId: entitlement.versionId }).sort({ index: 1 }).select("-answers").lean(),
  ]);
  assert(version && progress && stages.length, 404, "The mission version is unavailable.");
  const index = progress.replayIndex ?? progress.index;
  const replay = progress.replayIndex !== undefined;
  return {
    title: version.title, briefing: version.briefing, characters: version.characters, xp: version.xp, badge: version.badge,
    index, notes: progress.notes, complete: index >= stages.length, replay, titles: stages.map(stage => stage.title),
    stage: stages[index] ? publicStage(stages[index]) : null,
  };
}

export async function beginReplay(userId: Types.ObjectId, slug: string) {
  const { mission, entitlement } = await ownedMission(userId, slug);
  const total = await MissionStage.countDocuments({ versionId: entitlement.versionId });
  const progress = await MissionProgress.findOne({ userId, missionId: mission._id }).lean();
  assert(progress?.completedAt, 409, "Complete this operation before starting a replay.");
  await MissionProgress.updateOne({ _id: progress._id, $or: [{ replayIndex: { $exists: false } }, { replayIndex: { $gte: total } }] },
    { $set: { replayIndex: 0 } });
  return missionState(userId, slug);
}

export async function submitMissionAnswer(userId: Types.ObjectId, slug: string, index: number, answer: string, replay = false) {
  const db = await database();
  const result = await db.connection.transaction(async session => {
    const { mission, entitlement } = await ownedMission(userId, slug, session);
    const progress = await MissionProgress.findOne({ userId, missionId: mission._id }).session(session);
    assert(progress, 404, "Progress is unavailable.");
    const expectedIndex = replay ? progress.replayIndex : progress.index;
    if ((replay ? !progress.completedAt : progress.completedAt) || expectedIndex !== index) return { correct: false, changed: true };
    const stage = await MissionStage.findOne({ versionId: entitlement.versionId, index }).session(session);
    if (!stage && replay) return { correct: false, changed: true };
    assert(stage, 404, "Stage is unavailable.");
    const correct = answerMatches(stage, answer);
    await new PuzzleAttempt({ userId, missionId: mission._id, versionId: entitlement.versionId, index, correct }).save({ session });
    if (!correct) return { correct, changed: false };
    if (replay) {
      progress.replayIndex = index + 1;
      await progress.save({ session });
      return { correct: true, changed: false };
    }
    progress.index += 1;
    const next = await MissionStage.exists({ versionId: entitlement.versionId, index: progress.index }).session(session);
    if (!next) {
      const version = await MissionVersion.findById(entitlement.versionId).session(session);
      assert(version, 404, "Mission version is unavailable.");
      progress.completedAt = new Date();
      const badge = await Achievement.findOneAndUpdate({ key: `mission:${version.id}` },
        { $setOnInsert: { title: version.badge, missionId: mission._id } }, { upsert: true, returnDocument: "after", session });
      await new UserAchievement({ userId, achievementId: badge._id, title: version.badge }).save({ session });
      await AgentProfile.updateOne({ userId }, { $inc: { xp: version.xp } }).session(session);
      await new AnalyticsEvent({ kind: "premium_complete" }).save({ session });
    }
    await progress.save({ session });
    return { correct, changed: false };
  });
  return { ...result, state: await missionState(userId, slug) };
}

export async function saveNotes(userId: Types.ObjectId, slug: string, notes: string) {
  const { mission } = await ownedMission(userId, slug);
  await MissionProgress.updateOne({ userId, missionId: mission._id }, { $set: { notes } });
}
