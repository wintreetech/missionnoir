import { MissionEditor } from "@/components/mission-editor";
import { PageHeading } from "@/components/public-ui";
import { pageAgent } from "@/server/authorization";

export default async function NewMission() {
  await pageAgent(true);
  return <div><PageHeading title="Create mission" /><MissionEditor /></div>;
}