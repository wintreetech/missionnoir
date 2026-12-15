import Link from "next/link";
import { Crosshair } from "lucide-react";
import { TutorialPuzzle } from "@/components/game";
import { PageHeading } from "@/components/public-ui";
import { TrainingSteps } from "@/components/training-steps";
import { buttonVariants } from "@/components/ui/button";
import { publicStage, tutorial } from "@/server/mission-content";

export const metadata = { title: "How to play" };
export default function HowToPlayPage() {
  return <div className="wrap page-shell">
    <PageHeading tag="FIELD TRAINING" title="How to play" copy="Open a case, work through the evidence, and report what you discover." />
    <div className="mission-detail"><article className="content-panel stack"><h2>The investigation</h2>
      <TrainingSteps />
      <div className="actions-row"><Link href="/training" className={buttonVariants()}><Crosshair size={17} /> Play agent training</Link>
        <Link href="/tour" className={buttonVariants({ variant: "outline" })}>Website tour</Link></div>
    </article><TutorialPuzzle stage={publicStage(tutorial)} /></div>
  </div>;
}