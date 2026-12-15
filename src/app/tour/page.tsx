import Link from "next/link";
import { Crosshair, GraduationCap } from "lucide-react";
import { PageHeading } from "@/components/public-ui";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Website tour" };
export default function TourEntry() {
  return <div className="wrap page-shell narrow-content">
    <PageHeading tag="OPERATIONS NEXUS" title="Website tour" copy="Get oriented in seven steps. Visit the lobby, find the operations map, and learn where to start your first mission." />
    <div className="content-panel actions-row">
      <Link href="/?tour=1" className={buttonVariants()}><Crosshair size={18} /> Begin tour</Link>
      <Link href="/training" className={buttonVariants({ variant: "outline" })}><GraduationCap size={18} /> Open playable training</Link>
    </div>
  </div>;
}
