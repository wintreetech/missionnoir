import { CreditRatesForm } from "@/components/admin-forms";
import { PageHeading } from "@/components/public-ui";
import { pageAgent } from "@/server/authorization";
import { creditRates } from "@/server/storefront";

export default async function AdminCreditPricing() {
  await pageAgent(true);
  const rates = await creditRates();
  return <div className="stack">
    <PageHeading title="Points pricing" copy="Set the number of Points customers receive per US dollar or euro. Existing orders keep their original quote." />
    <CreditRatesForm rates={rates} />
  </div>;
}
