import { PageHeading } from "@/components/public-ui";
import { OperationsMap } from "@/components/operations-map";
import { campaignOperations } from "@/server/campaign";

export const metadata = { title: "Mission Control" };
export default async function OperationsPage() {
  const operations = await campaignOperations();
  return <div className="wrap page-shell">
    <PageHeading tag="CAMPAIGN SELECT" title="Mission Control" copy="Select a field signal to inspect the operation, or filter the campaign by difficulty." />
    <OperationsMap operations={operations} full />
  </div>;
}