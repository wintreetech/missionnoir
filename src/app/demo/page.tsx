import { MissionGame } from "@/components/game";
import { PageHeading } from "@/components/public-ui";
import { demoMission } from "@/lib/catalog";
import { operationBriefing } from "@/lib/operations";
import { currentDemoState } from "@/server/guest";

export const metadata = { title: "Operation First Signal" };
export default async function DemoPage() {
  return <div className="wrap page-shell"><PageHeading tag="FREE TRAINING MISSION" title={demoMission.title} copy={demoMission.description} />
    <MissionGame initial={await currentDemoState()} briefing={demoMission.briefing} characters={demoMission.characters} objectives={operationBriefing(demoMission).objectives} />
  </div>;
}