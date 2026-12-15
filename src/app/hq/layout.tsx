import { AccountNav } from "@/components/account-nav";
import { pageAgent } from "@/server/authorization";

export const dynamic = "force-dynamic";
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await pageAgent();
  return <div className="wrap page-shell account-layout"><AccountNav canAdmin={user.role === "ADMIN"} /><div className="min-w-0">{children}</div></div>;
}