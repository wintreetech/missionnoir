import { currentAgent } from "@/auth";
import { demoMission } from "@/lib/catalog";
import { operationBriefing, type CampaignOperation } from "@/lib/operations";
import { agentMissions } from "./dashboard";
import { database, databaseConfigured } from "./db";
import { UserAchievement } from "./models";
import { demoIndex } from "./guest";
import { availableMissions } from "./missions";

export async function campaignOperations(): Promise<CampaignOperation[]> {
  const [missions, user, demoProgress] = await Promise.all([availableMissions(), currentAgent(), demoIndex()]);
  const owned = new Map(user ? (await agentMissions(user._id)).map(row => [row.slug, row.progress]) : []);
  return [demoMission, ...missions].map((mission, index) => {
    const progress = owned.get(mission.slug);
    const access = mission.credits === 0
      ? demoProgress === demoMission.stageCount ? "Completed" : demoProgress > 0 ? "In progress" : "Available"
      : progress?.completedAt ? "Completed" : owned.has(mission.slug) ? "In progress" : "Locked";
    const { code, sector, x, y } = operationBriefing(mission, index);
    return { ...mission, code, sector, x, y, access };
  });
}

export async function communityBadgeTotals() {
  if (!databaseConfigured()) return new Map<string, number>();
  await database();
  const rows = await UserAchievement.aggregate<{ _id: string; count: number }>([{ $group: { _id: "$title", count: { $sum: 1 } } }]);
  return new Map(rows.map(row => [row._id, row.count]));
}
