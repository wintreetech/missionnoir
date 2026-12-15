import Link from "next/link";
import { DataTable, timeLabel } from "@/components/account-ui";
import { CreditStore } from "@/components/credit-store";
import { ActionButton } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
import { buttonVariants } from "@/components/ui/button";
import { money } from "@/lib/catalog";
import { pointsOrderLabel } from "@/lib/points";
import { cardNetworkLabels, checkoutAvailable, gatewayConfig, localCheckoutPreviewUrl } from "@/lib/payments/transactworld/config";
import { merchantReference } from "@/lib/payments/transactworld/protocol";
import { pageAgent } from "@/server/authorization";
import { PaymentOrder, Wallet } from "@/server/models";
import { creditRates } from "@/server/storefront";

export const metadata = { title: "Points Account" };
export default async function WalletPage({ searchParams }: { searchParams: Promise<{ order?: string | string[] }> }) {
  const user = await pageAgent();
  const { order } = await searchParams;
  const parsed = merchantReference.safeParse(order);
  const [wallet, orders, rates, selected] = await Promise.all([
    Wallet.findOne({ userId: user._id }).lean(),
    PaymentOrder.find({ userId: user._id }).sort({ createdAt: -1 }).limit(20).lean(),
    creditRates(),
    parsed.success ? PaymentOrder.findOne({ userId: user._id, reference: parsed.data }).lean() : null,
  ]);
  const config = gatewayConfig();
  return <div className="stack"><PageHeading title="Points Account" />
    <div className="toolbar"><div className="stat"><strong>{Math.max(0, wallet?.balance ?? 0)}</strong> Available Points</div>
      <Link className={buttonVariants({ variant: "outline" })} href="/hq/wallet/history">View transaction history</Link>
    </div>
    {(wallet?.balance ?? 0) < 0 && <p className="notice">A past adjustment left a negative historical balance. <Link href="/contact">Contact support</Link> for a review.</p>}
    {selected && <article className="content-panel"><h3>{pointsOrderLabel(selected.packageName)} payment · {selected.status.replaceAll("_", " ")}</h3>
      <p className="monospaced small">{selected.reference}</p>
      <p>{money(selected.amountMinor, selected.currency)} {selected.currency} · {selected.credits} Points</p>
      {selected.paymentId && <ActionButton label="Verify payment status" endpoint={`/api/payments/status/${selected.reference}`} payload={{}} />}
    </article>}
    <section><h2 className="subheading">Purchase Points</h2>
      <CreditStore rates={rates} enabled={checkoutAvailable(config)} previewEnabled={Boolean(localCheckoutPreviewUrl())}
        cardNetworks={(config.brands ?? []).map(code => ({ code, name: cardNetworkLabels[code] }))} defaultCardBrand={config.brand}
        supported={config.currencies} user verified={Boolean(user.emailVerified)} />
    </section>
    <section><h2 className="subheading">Payment orders</h2>
      <DataTable columns={["Purchase", "Price", "Status", "Created"]} rows={orders.map(entry => [
        <Link key={entry.reference} href={`/hq/wallet/payment/${entry.reference}`}>{pointsOrderLabel(entry.packageName)}</Link>,
        `${money(entry.amountMinor, entry.currency)} ${entry.currency}`, entry.status.replaceAll("_", " "), timeLabel(entry.createdAt),
      ])} />
    </section>
  </div>;
}
