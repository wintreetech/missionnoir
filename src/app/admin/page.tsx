import Link from "next/link";
import { PageHeading } from "@/components/public-ui";
import { pageAgent } from "@/server/authorization";
import { Mission, PaymentOrder, SupportTicket, User } from "@/server/models";
import { buttonVariants } from "@/components/ui/button";

export default async function AdminPage() {
  await pageAgent(true);
  const [users, missions, waiting, support] = await Promise.all([
    User.countDocuments(), Mission.countDocuments({ status: "published", credits: { $gt: 0 } }),
    PaymentOrder.countDocuments({ status: "pending" }), SupportTicket.countDocuments({ closed: false }),
  ]);
  return <div className="stack"><PageHeading tag="OPERATIONS CONTROL" title="Admin overview" />
    <div className="stat-grid"><Link href="/admin/users" className="stat"><strong>{users}</strong> Agents</Link>
      <Link href="/admin/operations" className="stat"><strong>{missions}</strong> Published missions</Link>
      <Link href="/admin/orders" className="stat"><strong>{waiting}</strong> Pending orders</Link></div>
    <div className="actions-row"><Link href="/admin/users" className={buttonVariants()}>Adjust user Points</Link></div>
    <div className="content-panel"><h3>{support} open support {support === 1 ? "request" : "requests"}</h3>
      <Link className={buttonVariants({ variant: "outline" })} href="/admin/support">Review support inbox</Link></div>
  </div>;
}