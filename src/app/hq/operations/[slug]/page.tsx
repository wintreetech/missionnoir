import { notFound, redirect } from "next/navigation";
import { MissionGame } from "@/components/game";
import { PageHeading } from "@/components/public-ui";
import { operationBriefing } from "@/lib/operations";
import { pageAgent } from "@/server/authorization";
import { AppError } from "@/server/errors";
import { missionState } from "@/server/missions";
import { AgentProfile } from "@/server/models";

export default async function GameplayPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await pageAgent();
  const { slug } = await params;
  const [state, profile] = await Promise.all([
    missionState(user._id, slug).catch(error => {
      if (error instanceof AppError && error.status === 403) redirect(`/operations/${slug}`);
      if (error instanceof AppError && error.status === 404) notFound();
      throw error;
    }), AgentProfile.findOne({ userId: user._id }).lean(),
  ]);
  const { code, objectives } = operationBriefing({ slug });
  return <div><PageHeading title={state.title} tag={code} /><MissionGame initial={state} slug={slug} objectives={objectives}
    soundEnabled={profile?.sound} reducedMotion={profile?.reducedMotion} /></div>;
}
