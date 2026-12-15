import { currentAgent } from "@/auth";
import { PointsStore } from "@/components/points-store";
import { PageHeading } from "@/components/public-ui";
import { creditRates } from "@/server/storefront";
import { cardNetworkLabels, checkoutAvailable, gatewayConfig, localCheckoutPreviewUrl } from "@/lib/payments/transactworld/config";

export const metadata = { title: "Points Store" };
export default async function PricingPage() {
  const config = gatewayConfig();
  const [rates, user] = await Promise.all([creditRates(), currentAgent()]);
  return <div className="wrap page-shell">
    <PageHeading title="Purchase Points" tag="POINTS STORE" copy="Choose how many Points you want to unlock premium operations. See the total price in USD or EUR before you pay." />
    <PointsStore rates={rates} enabled={checkoutAvailable(config)} previewEnabled={Boolean(localCheckoutPreviewUrl())}
      cardNetworks={(config.brands ?? []).map(code => ({ code, name: cardNetworkLabels[code] }))} defaultCardBrand={config.brand}
      verified={Boolean(user?.emailVerified)} user={Boolean(user)} supported={config.currencies} />
  </div>;
}
