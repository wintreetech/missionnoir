import { DataTable } from "@/components/account-ui";
import { PageHeading } from "@/components/public-ui";
import { money } from "@/lib/catalog";
import { pageAgent } from "@/server/authorization";
import { AnalyticsEvent, PaymentOrder } from "@/server/models";

const labels: Record<string, string> = {
  visit: "Browser visits", registration: "Registrations", demo_start: "Demo starts",
  demo_complete: "Demo completions", premium_unlock: "Paid unlocks", premium_complete: "Premium completions",
};

export default async function Analytics() {
  await pageAgent(true);
  const [events, totals] = await Promise.all([
    AnalyticsEvent.aggregate<{ _id: string; count: number }>([{ $group: { _id: "$kind", count: { $sum: 1 } } }]),
    PaymentOrder.aggregate<{ _id: { currency: string; environment: string }; gross: number; refunds: number; chargebacks: number }>([
      { $match: { creditedAt: { $exists: true } } },
      { $group: { _id: { currency: "$currency", environment: "$environment" }, gross: { $sum: "$amountMinor" },
        refunds: { $sum: "$refundedMinor" }, chargebacks: { $sum: "$disputedMinor" } } },
    ]),
  ]);
  const counts = new Map(events.map(event => [event._id, event.count]));
  return <div className="stack"><PageHeading title="Analytics" copy="Totals for Mission Noir activity and verified payments." />
    <div className="stat-grid">{Object.entries(labels).map(([kind, label]) =>
      <div className="stat" key={kind}><strong>{counts.get(kind) || 0}</strong>{label}</div>)}</div>
    <div><h2 className="subheading">Verified payment totals</h2>
      <DataTable columns={["Currency", "Environment", "Gross captured", "Refunds", "Chargebacks"]} rows={totals.map(row => [
        row._id.currency, row._id.environment, money(row.gross, row._id.currency), money(row.refunds, row._id.currency), money(row.chargebacks, row._id.currency),
      ])} />
    </div>
  </div>;
}