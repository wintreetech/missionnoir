import Link from "next/link";
import { DataTable } from "@/components/account-ui";
import { PageHeading } from "@/components/public-ui";
import { buttonVariants } from "@/components/ui/button";
import { pageAgent } from "@/server/authorization";
import { Mission } from "@/server/models";

export default async function AdminMissions() {
  await pageAgent(true);
  const rows = await Mission.find({ credits: { $gt: 0 } }).sort({ updatedAt: -1 }).limit(200).lean();
  return <div className="stack"><PageHeading title="Manage missions" />
    <div><Link className={buttonVariants()} href="/admin/operations/new">Create mission</Link></div>
    <DataTable columns={["Mission", "Status", "Price", "Stages", "Manage"]} rows={rows.map(mission => [
      mission.title, mission.status, mission.credits, mission.stageCount,
      <Link href={`/admin/operations/${mission._id}/edit`} key={String(mission._id)}>Edit mission</Link>,
    ])} />
  </div>;
}