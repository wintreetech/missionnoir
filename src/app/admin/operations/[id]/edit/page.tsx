import { notFound } from "next/navigation";
import { MissionEditor } from "@/components/mission-editor";
import { PageHeading } from "@/components/public-ui";
import { pageAgent } from "@/server/authorization";
import { publicStage } from "@/server/mission-content";
import { Mission, MissionStage } from "@/server/models";
import { objectIdInput } from "@/server/security";

export default async function EditMission({ params }: { params: Promise<{ id: string }> }) {
  await pageAgent(true);
  const { id } = await params;
  if (!objectIdInput.safeParse(id).success) notFound();
  const mission = await Mission.findById(id).lean();
  if (!mission?.activeVersion) notFound();
  const { slug, title, description, briefing, characters, difficulty, credits, xp, badge, minutes, image, status } = mission;
  const stages = await MissionStage.find({ versionId: mission.activeVersion }).sort({ index: 1 }).lean();
  return <div><PageHeading title={title} tag="MISSION EDITOR" /><MissionEditor id={id}
    data={{ slug, title, description, briefing, characters, difficulty, credits, xp, badge, minutes, image, status }}
    stages={stages.map(stage => ({ ...publicStage(stage), answers: stage.answers, evidence: stage.evidence.map(({ label, detail }) => ({ label, detail })) }))} />
  </div>;
}