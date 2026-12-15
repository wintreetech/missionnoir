import { currentAgent } from "@/auth";
import { CreditStore } from "@/components/credit-store";
import { PageHeading } from "@/components/public-ui";
import { creditRates } from "@/server/storefront";
import { cardNetworkLabels, checkoutAvailable, gatewayConfig, localCheckoutPreviewUrl } from "@/lib/payments/transactworld/config";

export const metadata = { title: "Points Store" };
export default async function PricingPage() {
  const config = gatewayConfig();
  const [rates, user] = await Promise.all([creditRates(), currentAgent()]);
  return <div className="wrap page-shell">
    <PageHeading title="Purchase Points" tag="POINTS STORE" copy="Choose an amount in USD or EUR and unlock the premium cases you want to investigate." />
    <CreditStore rates={rates} enabled={checkoutAvailable(config)} previewEnabled={Boolean(localCheckoutPreviewUrl())}
      cardNetworks={(config.brands ?? []).map(code => ({ code, name: cardNetworkLabels[code] }))} defaultCardBrand={config.brand}
      verified={Boolean(user?.emailVerified)} user={Boolean(user)} supported={config.currencies} />
  </div>;
}
