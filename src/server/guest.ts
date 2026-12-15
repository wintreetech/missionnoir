import { randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { demoMission, type Stage } from "@/lib/catalog";
import { database, databaseConfigured } from "./db";
import { isDuplicate } from "./errors";
import { answerMatches, demoStages, publicStage, tutorial } from "./mission-content";
import { AnalyticsEvent, Mission, MissionStage } from "./models";
import { mac, siteUrl } from "./security";
import { analyticsCookie, cookieChoice } from "./cookie-consent";

const cookieOptions = { path: "/", sameSite: "lax", httpOnly: true, maxAge: 7 * 24 * 60 * 60, secure: siteUrl().protocol === "https:" } as const;
const progressCookie = "av-demo";

async function guestId() {
  const jar = await cookies();
  const stored = jar.get(analyticsCookie)?.value;
  if (stored && /^[a-f0-9]{32}$/.test(stored)) return stored;
  const id = randomBytes(16).toString("hex");
  jar.set(analyticsCookie, id, cookieOptions);
  return id;
}

async function track(kind: string) {
  if (!databaseConfigured() || await cookieChoice() !== "analytics") return;
  try {
    const id = await guestId();
    await database();
    await AnalyticsEvent.create({ kind, day: new Date().toISOString().slice(0, 10), fingerprint: mac(id) });
  } catch (error) {
    if (!isDuplicate(error)) console.error("Mission Noir analytics are unavailable.");
  }
}

export async function trackVisit() {
  await track("visit");
}

function signature(nonce: string, index: number) {
  return mac(`demo:${nonce}:${index}`);
}

export async function demoIndex() {
  const jar = await cookies();
  const token = jar.get(progressCookie)?.value;
  const parsed = token?.match(/^([a-f0-9]{32})\.(\d+)\.([a-f0-9]{64})$/);
  if (!parsed) return 0;
  const [, id, persistedIndex, digest] = parsed;
  const index = Number(persistedIndex);
  if (index < 0 || index > demoStages.length) return 0;
  return timingSafeEqual(Buffer.from(digest, "hex"), Buffer.from(signature(id, index), "hex")) ? index : 0;
}

async function loadDemoStages() {
  if (!databaseConfigured()) return demoStages;
  await database();
  const mission = await Mission.findOne({ slug: demoMission.slug, credits: 0, status: "published" }).select("activeVersion").lean();
  if (!mission?.activeVersion) return demoStages;
  const stages = await MissionStage.find({ versionId: mission.activeVersion }).sort({ index: 1 }).lean();
  return stages.length === demoStages.length ? stages : demoStages;
}

export function demoState(index: number, stages: Stage[] = demoStages) {
  return {
    index, complete: index === stages.length, titles: stages.map(stage => stage.title),
    stage: stages[index] ? publicStage(stages[index]) : null,
  };
}

export async function currentDemoState() {
  return demoState(await demoIndex(), await loadDemoStages());
}

export async function startDemo() {
  await track("demo_start");
}

export const guestAnswerInput = z.object({ index: z.int().min(0).max(30), answer: z.string().trim().min(1).max(180) });

export async function demoAnswer(index: number, answer: string) {
  const [current, stages] = await Promise.all([demoIndex(), loadDemoStages()]);
  if (index !== current || current === stages.length) return { correct: false, changed: true, state: demoState(current, stages) };
  if (!answerMatches(stages[current], answer)) return { correct: false, changed: false, state: demoState(current, stages) };
  const next = current + 1;
  const nonce = randomBytes(16).toString("hex");
  const jar = await cookies();
  jar.set(progressCookie, `${nonce}.${next}.${signature(nonce, next)}`, cookieOptions);
  if (next === stages.length) await track("demo_complete");
  return { correct: true, changed: false, state: demoState(next, stages) };
}

export async function resetDemo() {
  (await cookies()).delete(progressCookie);
  return { state: demoState(0, await loadDemoStages()) };
}

export function tutorialAnswer(answer: string) {
  return { correct: answerMatches(tutorial, answer) };
}
