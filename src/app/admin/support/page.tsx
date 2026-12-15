import { DataTable, timeLabel } from "@/components/account-ui";
import { ActionButton } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
import { pageAgent } from "@/server/authorization";
import { SupportTicket } from "@/server/models";

export default async function SupportPage() {
  await pageAgent(true);
  const support = await SupportTicket.find().sort({ closed: 1, createdAt: -1 }).limit(100).lean();
  return <div className="stack">
    <PageHeading title="Support requests" />
    <DataTable columns={["Request", "Details", "Created", "Status"]} rows={support.map(ticket => [
      <div key={String(ticket._id)}><strong>{ticket.subject}</strong><br />{ticket.email}</div>,
      <p key="message" className="whitespace-pre-wrap">{ticket.message}</p>, timeLabel(ticket.createdAt),
      ticket.closed ? "Closed" : <ActionButton key="close" label="Close ticket" endpoint="admin-support" payload={{ id: String(ticket._id) }} />,
    ])} />
  </div>;
}
