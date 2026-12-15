import type { Types } from "mongoose";
import { AgentProfile, Mission, MissionEntitlement, MissionProgress, UserAchievement, Wallet, WalletLedgerEntry } from "./models";

export async function agentMissions(userId: Types.ObjectId) {
  const [entitlements, progress] = await Promise.all([
    MissionEntitlement.find({ userId }).sort({ createdAt: -1 }).lean(),
    MissionProgress.find({ userId }).lean(),
  ]);
  const missions = await Mission.find({ _id: { $in: entitlements.map(entry => entry.missionId) } }).lean();
  const stageProgress = new Map(progress.map(entry => [String(entry.missionId), entry]));
  return missions.map(mission => ({ title: mission.title, slug: mission.slug, progress: stageProgress.get(String(mission._id)) }));
}

export async function dashboardData(userId: Types.ObjectId) {
  const [profile, wallet, cases, achievements, activity] = await Promise.all([
    AgentProfile.findOne({ userId }).lean(),
    Wallet.findOne({ userId }).lean(),
    agentMissions(userId),
    UserAchievement.find({ userId }).sort({ createdAt: -1 }).limit(10).lean(),
    WalletLedgerEntry.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  return { profile, wallet, cases, achievements, activity };
}
