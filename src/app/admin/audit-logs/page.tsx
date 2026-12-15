import { DataTable, timeLabel } from "@/components/account-ui";
import { PageHeading } from "@/components/public-ui";
import { pageAgent } from "@/server/authorization";
import { AuditLog } from "@/server/models";

export default async function AuditLogs() {
  await pageAgent(true);
  const records = await AuditLog.find().sort({ createdAt: -1 }).limit(200).lean();
  return <div><PageHeading title="Audit logs" copy="Administrative changes, account events, and payment state transitions." />
    <DataTable columns={["When", "Action", "Actor", "Reference", "Details"]} rows={records.map(log => [
      timeLabel(log.createdAt), log.action === "wallet.adjusted" ? "Points adjusted" : log.action, log.actorId ? String(log.actorId) : "System", log.reference, log.detail,
    ])} />
  </div>;
}