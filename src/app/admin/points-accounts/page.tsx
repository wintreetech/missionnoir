import Link from "next/link";
import { DataTable, timeLabel } from "@/components/account-ui";
import { WalletAdjustment } from "@/components/admin-forms";
import { PageHeading } from "@/components/public-ui";
import { pointsLedgerReason } from "@/lib/points";
import { pageAgent } from "@/server/authorization";
import { User, Wallet, WalletLedgerEntry } from "@/server/models";
import { objectIdInput } from "@/server/security";

export default async function Wallets({ searchParams }: { searchParams: Promise<{ user?: string }> }) {
  await pageAgent(true);
  const id = objectIdInput.safeParse((await searchParams).user);
  const wallets = await Wallet.find().sort({ updatedAt: -1 }).limit(100).lean();
  const accounts = await User.find({ _id: { $in: wallets.map(wallet => wallet.userId) } }).select("email").lean();
  const map = new Map(accounts.map(account => [String(account._id), account.email]));
  const selected = id.success ? await User.findById(id.data).select("email").lean() : null;
  const history = selected ? await WalletLedgerEntry.find({ userId: selected._id }).sort({ createdAt: -1 }).limit(100).lean() : [];
  return <div className="stack"><PageHeading title="Points Accounts" />
    {!selected && <p>Choose a Points Account below or <Link className="text-link" href="/admin/users">search users by email or codename</Link>.</p>}
    {selected && <section className="stack"><h2 className="subheading">{selected.email}</h2>
      <WalletAdjustment id={String(selected._id)} />
      <DataTable columns={["Kind", "Points", "Balance", "Reason", "Reference", "Date"]} rows={history.map(entry => [
        entry.kind, entry.delta, entry.balanceAfter, pointsLedgerReason(entry.reason), entry.reference, timeLabel(entry.createdAt),
      ])} />
    </section>}
    <DataTable columns={["Agent", "Balance", "Updated"]} rows={wallets.map(entry => [
      <Link href={`/admin/points-accounts?user=${entry.userId}`} key={String(entry.userId)}>{map.get(String(entry.userId)) || String(entry.userId)}</Link>,
      entry.balance, timeLabel(entry.updatedAt),
    ])} />
  </div>;
}