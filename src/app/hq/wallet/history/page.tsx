import Link from "next/link";
import { DataTable, timeLabel } from "@/components/account-ui";
import { PageHeading } from "@/components/public-ui";
import { pointsLedgerReason } from "@/lib/points";
import { pageAgent } from "@/server/authorization";
import { WalletLedgerEntry } from "@/server/models";

export const metadata = { title: "Points History" };
export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await pageAgent();
  const page = Math.max(1, Math.min(1000, Number((await searchParams).page) || 1));
  const records = await WalletLedgerEntry.find({ userId: user._id }).sort({ createdAt: -1, _id: -1 }).skip((Math.trunc(page) - 1) * 50).limit(51).lean();
  return <div className="stack"><PageHeading title="Points History" copy="Purchases, mission unlocks, and adjustments appear in your Points ledger." />
    <DataTable columns={["Type", "Details", "Points", "Balance", "Reference", "Date"]} rows={records.slice(0, 50).map(entry => [
      entry.kind, pointsLedgerReason(entry.reason), `${entry.delta > 0 ? "+" : ""}${entry.delta}`, entry.balanceAfter,
      <span key={entry.reference} className="monospaced">{entry.reference}</span>, timeLabel(entry.createdAt),
    ])} />
    <div className="actions-row">{page > 1 && <Link className="accent" href={`?page=${Math.trunc(page) - 1}`}>Previous page</Link>}
      {records.length > 50 && <Link className="accent" href={`?page=${Math.trunc(page) + 1}`}>Next page</Link>}</div>
  </div>;
}
