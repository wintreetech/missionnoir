import { PageHeading } from "@/components/public-ui";
import { TrainingConsole } from "@/components/training-console";
import { trainingProgress } from "@/server/training";

export const metadata = { title: "Agent Initiation Protocol" };
export default async function TrainingPage() {
  return <div className="wrap page-shell">
    <PageHeading tag="FIELD SIMULATOR" title="Agent Initiation Protocol" copy="Complete a short training exercise before your first operation." />
    <TrainingConsole initial={await trainingProgress()} />
  </div>;
}
