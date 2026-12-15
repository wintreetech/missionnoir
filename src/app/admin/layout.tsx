import { AccountNav } from "@/components/account-nav";
import { pageAgent } from "@/server/authorization";

export const dynamic = "force-dynamic";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await pageAgent(true);
  return <div className="wrap page-shell account-layout"><AccountNav admin /><div className="min-w-0">{children}</div></div>;
}