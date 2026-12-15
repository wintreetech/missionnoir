import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";
import { PageHeading } from "@/components/public-ui";
import { IdentityCard, timeLabel } from "@/components/account-ui";
import { buttonVariants } from "@/components/ui/button";
import { pointsLedgerReason } from "@/lib/points";
import { pageAgent } from "@/server/authorization";
import { dashboardData } from "@/server/dashboard";
import { siteSettings } from "@/server/site-settings";

export const metadata = { title: "Agent headquarters" };
export default async function Headquarters() {
  const user = await pageAgent();
  const [{ profile, wallet, cases, achievements, activity }, settings] = await Promise.all([dashboardData(user._id), siteSettings()]);
  const active = cases.filter(mission => !mission.progress?.completedAt);
  const completed = cases.filter(mission => mission.progress?.completedAt);
  const xp = profile?.xp ?? 0;
  const previousRank = [...settings.ranks].reverse().find(rank => rank.xp <= xp) ?? settings.ranks[0];
  const nextRank = settings.ranks.find(rank => rank.xp > xp);
  return <div className="stack"><PageHeading title="Agent headquarters" tag="PERSONAL OPERATIONS NEXUS" />
    <IdentityCard codename={profile?.codename ?? "Recruit"} xp={xp} identifier={String(user._id)} avatar={profile?.avatar} />
    <div className="content-panel hq-progress">
      <strong>{nextRank ? `Next rank · ${nextRank.name}` : `Highest rank · ${previousRank.name}`}</strong>
      <progress className="game-progress" max={nextRank ? nextRank.xp - previousRank.xp : 1} value={nextRank ? xp - previousRank.xp : 1} aria-label="Progress to next rank" />
      <span className="muted small">{nextRank ? `${nextRank.xp - xp} XP to promotion` : `${xp.toLocaleString()} XP`}</span>
    </div>
    <div className="stat-grid"><Link className="stat" href="/hq/wallet"><strong>{Math.max(0, wallet?.balance ?? 0)}</strong> Points Balance</Link>
      <Link className="stat" href="/hq/operations"><strong>{active.length}</strong> Active operations</Link>
      <Link className="stat" href="#completed-operations"><strong>{completed.length}</strong> Completed operations</Link></div>
    {active[0] && <div className="continue-card stack">
      <p className="eyebrow">RESUME OPERATION</p><h3>{active[0].title}</h3>
      <div><Link className={buttonVariants()} href={`/hq/operations/${active[0].slug}`}>Continue operation <ArrowUpRight size={16} /></Link></div>
    </div>}
    <section className="content-panel stack">
      <h3><Radio className="accent inline mr-2" size={20} /> Latest intelligence</h3>
      <p>{settings.announcement || "Guest recruits can investigate Operation First Signal at the North Coast Relay."}</p>
    </section>
    <section><h2 className="subheading">Active operations</h2>
      {active.length ? <ul className="row-list">{active.map(mission => <li key={mission.slug}>
        <span>{mission.title}</span><Link className={buttonVariants({ variant: "outline" })} href={`/hq/operations/${mission.slug}`}>Continue mission</Link>
      </li>)}</ul> : <p className="empty-state">You have no active operations. <Link className="accent" href="/operations">Browse case files</Link></p>}
    </section>
    <section id="completed-operations"><h2 className="subheading">Completed operations</h2>
      {completed.length ? <ul className="row-list">{completed.map(item => <li key={item.slug}>
        <Link href={`/hq/operations/${item.slug}`}>{item.title}</Link>
        {item.progress?.completedAt && <span className="muted small">{timeLabel(item.progress.completedAt)}</span>}
      </li>)}</ul> : <p className="empty-state">No completed operations yet.</p>}
    </section>
    <section><h2 className="subheading">Achievements</h2>
      {achievements.length ? <ul className="row-list">{achievements.map(entry => <li key={String(entry._id)}>{entry.title}</li>)}</ul>
        : <p className="empty-state">Complete a premium operation to earn your first badge.</p>}
    </section>
    <section><h2 className="subheading">Recent activity</h2>
      {activity.length ? <ul className="row-list">{activity.map(entry => <li key={String(entry._id)}>
        <div><strong>{pointsLedgerReason(entry.reason)}</strong><span className="muted small">{timeLabel(entry.createdAt)}</span></div>
        <span className="price">{entry.delta > 0 ? "+" : ""}{entry.delta} cr</span>
      </li>)}</ul> : <p className="empty-state">No ledger activity yet.</p>}
    </section>
  </div>;
}
