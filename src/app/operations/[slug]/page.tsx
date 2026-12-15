import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock3, Coins, Layers3, Medal } from "lucide-react";
import { currentAgent } from "@/auth";
import { PageHeading } from "@/components/public-ui";
import { ActionButton } from "@/components/forms";
import { buttonVariants } from "@/components/ui/button";
import { operationBriefing } from "@/lib/operations";
import { campaignOperations } from "@/server/campaign";

export default async function MissionDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [operations, agent] = await Promise.all([campaignOperations(), currentAgent()]);
  const mission = operations.find(item => item.slug === slug);
  if (!mission) notFound();
  const free = mission.credits === 0;
  const canPlay = mission.access !== "Locked";
  const { objectives } = operationBriefing(mission);
  return <div className="wrap page-shell">
    <PageHeading tag={`${mission.code} / ${mission.sector}`} title={mission.title} copy={mission.description} />
    <div className="mission-detail">
      <div className="detail-art"><Image src={`/art/${mission.image}.webp`} alt="" fill sizes="(max-width: 760px) 100vw, 55vw" preload />
        <span className="status-chip cyan briefing-status">{mission.access}</span>
      </div>
      <article className="content-panel stack">
        <h2>Mission briefing</h2><p>{mission.briefing}</p>
        <div><h3>Objectives</h3><ul>{objectives.map(goal => <li key={goal}>{goal}</li>)}</ul></div>
        <details><summary>People in the case</summary><ul>{mission.characters.map(character => <li key={character}>{character}</li>)}</ul></details>
        <div className="mission-meta"><span><Layers3 size={16} /> {mission.difficulty} · {mission.stageCount} stages</span><span><Clock3 size={16} /> {mission.minutes} min</span>
          {!free && <span><Medal size={16} /> {mission.xp} XP · {mission.badge}</span>}</div>
        <p className="price"><Coins size={17} /> {free ? "Free" : `${mission.credits} Points`}</p>
        <div className="actions-row">
          {canPlay ? <Link href={free ? "/demo" : `/hq/operations/${slug}`} className={buttonVariants()}>
            {mission.access === "Completed" ? "Open completed operation" : mission.access === "In progress" ? "Continue operation" : "Start mission"} <ArrowRight size={17} />
          </Link> : agent ? <ActionButton label={`Unlock for ${mission.credits} Points`} endpoint="unlock" payload={{ slug }} variant="default"
            to={`/hq/operations/${slug}`} confirm={`Spend ${mission.credits} Points to unlock ${mission.title}?`} />
            : <Link href={`/login?next=/operations/${slug}`} className={buttonVariants()}>Sign in to unlock <ArrowRight size={17} /></Link>}
        </div>
      </article>
    </div>
  </div>;
}
