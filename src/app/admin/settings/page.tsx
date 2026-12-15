import Link from "next/link";
import { AgentForm } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
import { checkoutAvailable, gatewayConfig, gatewayName, gatewayReady } from "@/lib/payments/transactworld/config";
import { pageAgent } from "@/server/authorization";
import { siteSettings } from "@/server/site-settings";

export default async function AdminSettings() {
  await pageAgent(true);
  const settings = await siteSettings();
  const config = gatewayConfig();
  return <div className="stack"><PageHeading title="Site settings" />
    <div className="content-panel"><AgentForm kind="admin-settings" initial={{ announcement: settings.announcement, brandSubtitle: settings.brandSubtitle, supportEmail: settings.supportEmail || "" }} /></div>
    <div className="content-panel stack"><h3>User Points</h3>
      <Link href="/admin/users" className="text-link">Adjust user Points</Link></div>
    <div className="content-panel"><h3>{gatewayName(config)}</h3><p>{config.environment} · {config.currencies.join(", ")} · {gatewayReady(config) ? "Configured" : "Configuration incomplete"}</p>
      <p>New checkout {checkoutAvailable(config) ? "enabled" : "disabled"}. Merchant credentials and live approval are managed in deployment configuration.</p></div>
  </div>;
}
