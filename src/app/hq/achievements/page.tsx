import { Award } from "lucide-react";
import { timeLabel } from "@/components/account-ui";
import { PageHeading } from "@/components/public-ui";
import { pageAgent } from "@/server/authorization";
import { UserAchievement } from "@/server/models";

export const metadata = { title: "Achievements" };
export default async function AchievementsPage() {
  const user = await pageAgent();
  const records = await UserAchievement.find({ userId: user._id }).sort({ createdAt: -1 }).lean();
  return <div><PageHeading title="Achievements" copy="Badges earned by completing premium cases." />
    {records.length ? <ul className="row-list">{records.map(entry => <li key={String(entry._id)}><div>
      <strong><Award className="inline accent mr-1" size={18} /> {entry.title}</strong><span className="small muted">{timeLabel(entry.createdAt)}</span>
    </div></li>)}</ul> : <p className="empty-state">You haven’t earned a badge yet.</p>}
  </div>;
}