import { IdentityCard } from "@/components/account-ui";
import { AgentForm } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
import { pageAgent } from "@/server/authorization";
import { AgentProfile, MissionEntitlement, UserAchievement, Wallet } from "@/server/models";

export const metadata = { title: "Agent identity" };
export default async function ProfilePage() {
  const user = await pageAgent();
  const [profile, wallet, achievements, owned] = await Promise.all([
    AgentProfile.findOne({ userId: user._id }).lean(), Wallet.findOne({ userId: user._id }).lean(),
    UserAchievement.countDocuments({ userId: user._id }), MissionEntitlement.countDocuments({ userId: user._id }),
  ]);
  const codename = profile?.codename ?? "Recruit";
  return <div className="stack"><PageHeading title="Agent identity" />
    <IdentityCard codename={codename} xp={profile?.xp ?? 0} identifier={String(user._id)} avatar={profile?.avatar} />
    <p className="muted">{user.email}</p>
    <div className="stat-grid"><div className="stat"><strong>{achievements}</strong> Achievements</div>
      <div className="stat"><strong>{owned}</strong> Unlocked operations</div>
      <div className="stat"><strong>{Math.max(0, wallet?.balance ?? 0)}</strong> Points Balance</div></div>
    <div className="content-panel"><AgentForm kind="profile" initial={{ codename, avatar: profile?.avatar ?? "signal" }} /></div>
  </div>;
}
