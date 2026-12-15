import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { type TrainingProgress } from "@/lib/training";
import { normalizeAnswer } from "./mission-content";
import { mac, siteUrl } from "./security";

const name = "av-training";
const cookieOptions = { path: "/", httpOnly: true, sameSite: "lax", maxAge: 7 * 24 * 60 * 60, secure: siteUrl().protocol === "https:" } as const;
const signature = (step: number, skipped: number) => mac(`training:${step}:${skipped}`);

export async function trainingProgress(): Promise<TrainingProgress> {
  const token = (await cookies()).get(name)?.value;
  const match = token?.match(/^([0-4])\.([0-4])\.([a-f0-9]{64})$/);
  if (match) {
    const step = Number(match[1]);
    const skipped = Number(match[2]);
    if (skipped <= step && timingSafeEqual(Buffer.from(match[3], "hex"), Buffer.from(signature(step, skipped), "hex"))) return { step, skipped };
  }
  return { step: 0, skipped: 0 };
}

export const trainingInput = z.object({
  step: z.int().min(0).max(4), gesture: z.enum(["briefing", "evidence", "answer", "skip", "reset"]),
  answer: z.string().trim().max(120).optional(),
});

export function trainingCheck(step: number, gesture: string, answer = "") {
  const response = normalizeAnswer(answer);
  return (step === 0 && gesture === "briefing") ||
    (step === 1 && gesture === "evidence") ||
    (step === 2 && gesture === "answer" && response === "orbit") ||
    (step === 3 && gesture === "answer" && /^orbit[ -]+04$/.test(response));
}

export async function advanceTraining(input: z.infer<typeof trainingInput>) {
  const current = await trainingProgress();
  const jar = await cookies();
  if (input.gesture === "reset") {
    jar.delete(name);
    return { correct: true, progress: { step: 0, skipped: 0 }, changed: false };
  }
  if (input.step !== current.step || current.step >= 4) return { correct: false, progress: current, changed: true };
  const skip = input.gesture === "skip";
  if (!skip && !trainingCheck(current.step, input.gesture, input.answer)) return { correct: false, progress: current, changed: false };
  const progress = { step: current.step + 1, skipped: current.skipped + Number(skip) };
  jar.set(name, `${progress.step}.${progress.skipped}.${signature(progress.step, progress.skipped)}`, cookieOptions);
  return { correct: true, progress, changed: false };
}
