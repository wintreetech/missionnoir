import Link from "next/link";
import { PageHeading } from "@/components/public-ui";
import { buttonVariants } from "@/components/ui/button";
import { pageAgent } from "@/server/authorization";
import { agentMissions } from "@/server/dashboard";

export const metadata = { title: "My operations" };
export default async function OwnedMissions() {
  const user = await pageAgent();
  const entries = await agentMissions(user._id);
  return <div className="stack"><PageHeading title="My operations" copy="Resume an investigation or reopen a completed case." />
    {entries.length ? <ul className="row-list">{entries.map(mission => <li key={mission.slug}>
      <div><strong>{mission.title}</strong><span className="small muted">{mission.progress?.completedAt ? "Complete" : `Solved stages: ${mission.progress?.index ?? 0}`}</span></div>
      <Link href={`/hq/operations/${mission.slug}`} className={buttonVariants({ variant: "outline" })}>
        {mission.progress?.completedAt ? "View case" : "Continue"}</Link>
    </li>)}</ul> : <p className="empty-state">Your mission archive is empty.</p>}
    <div><Link href="/operations" className={buttonVariants()}>Browse missions</Link></div>
  </div>;
}