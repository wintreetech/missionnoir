import Link from "next/link";
import { pointsOrderLabel } from "@/lib/points";
import { DataTable, timeLabel } from "@/components/account-ui";
import { ActionButton } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
import { money } from "@/lib/catalog";
import { pageAgent } from "@/server/authorization";
import { PaymentOrder } from "@/server/models";
import { objectIdInput } from "@/server/security";

export async function AdminPayments({ ledger, selection }: { ledger: boolean; selection?: string }) {
  await pageAgent(true);
  const filter = ledger ? { paymentId: { $type: "string" as const } } : {};
  const records = await PaymentOrder.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  const current = objectIdInput.safeParse(selection);
  const selected = current.success ? await PaymentOrder.findById(current.data).lean() : null;
  const route = ledger ? "/admin/payments" : "/admin/orders";
  return <div className="stack"><PageHeading title={ledger ? "Gateway payments" : "Points orders"}
    copy={ledger ? "Review linked provider payments, verified captures, and recorded reversals." : "Review internal order quotes and current checkout status."} />
    {selected && <div className="content-panel stack">
      <h3>{pointsOrderLabel(selected.packageName)} · {selected.status.replaceAll("_", " ")}</h3>
      <p className="monospaced small">{selected.reference}</p>
      <p>{money(selected.amountMinor, selected.currency)} {selected.currency} · {selected.credits} Points · {selected.environment}</p>
      <p>Provider payment: {selected.paymentId || "Awaiting gateway reference"}</p>
      <p>Verified refunds: {money(selected.refundedMinor, selected.currency)} · Chargebacks: {money(selected.disputedMinor, selected.currency)} · Reversed Points: {selected.reversedCredits - (selected.unrecoveredCredits ?? 0)}</p>
      {Boolean(selected.unrecoveredCredits) && <p className="notice">{selected.unrecoveredCredits} Points unavailable for reversal. The payment requires manual review.</p>}
      <p>{selected.verifiedAt ? `Last verified ${timeLabel(selected.verifiedAt)}` : "Awaiting verification"}</p>
      <div className="actions-row">
        <Link className="accent" href={`/admin/points-accounts?user=${selected.userId}`}>Open owner Points Account</Link>
        {selected.paymentId && <ActionButton label="Run provider inquiry" endpoint="admin-reconcile" payload={{ id: String(selected._id) }} />}
      </div>
    </div>}
    <DataTable columns={["Purchase", "Price", "Provider ID", "Status", "Refunded", "Created"]} rows={records.map(entry => [
      <Link key={String(entry._id)} href={`${route}?order=${entry._id}`}>{pointsOrderLabel(entry.packageName)}</Link>,
      `${money(entry.amountMinor, entry.currency)} ${entry.currency}`, entry.paymentId || "—", entry.status.replaceAll("_", " "),
      money(entry.refundedMinor, entry.currency), timeLabel(entry.createdAt),
    ])} />
  </div>;
}
