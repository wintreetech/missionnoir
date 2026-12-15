"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Archive, Award, Coins, History, LayoutGrid, LogOut, Settings2, Shield, UserRound } from "lucide-react";

const player = [
  { href: "/hq", label: "Headquarters", icon: LayoutGrid }, { href: "/hq/operations", label: "My operations", icon: Archive },
  { href: "/hq/points", label: "Points Account", icon: Coins },
  { href: "/hq/points/history", label: "Points History", icon: History },
  { href: "/hq/achievements", label: "Achievements", icon: Award },
  { href: "/hq/profile", label: "Agent profile", icon: UserRound },
  { href: "/hq/settings", label: "Settings", icon: Settings2 },
];
const administration = [
  ["/admin", "Overview"], ["/admin/users", "Users"], ["/admin/operations", "Missions"], ["/admin/payments", "Payments"],
  ["/admin/orders", "Orders"], ["/admin/points-accounts", "Points Accounts"], ["/admin/points-pricing", "Points pricing"],
  ["/admin/analytics", "Analytics"], ["/admin/support", "Support"], ["/admin/settings", "Settings"], ["/admin/audit-logs", "Audit logs"],
].map(([href, label]) => ({ href, label, icon: Shield }));

export function AccountNav({ admin = false, canAdmin = false }: { admin?: boolean; canAdmin?: boolean }) {
  const pathname = usePathname();
  const links = admin ? administration : player;
  const active = links.filter(link => pathname === link.href || pathname.startsWith(link.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return <nav className="side-nav" aria-label={admin ? "Admin navigation" : "Agent navigation"}>
    {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={active === href ? "page" : undefined}><Icon size={16} />{label}</Link>)}
    {admin && <Link href="/hq"><LayoutGrid size={16} /> Agent HQ</Link>}
    {!admin && canAdmin && <Link href="/admin"><Shield size={16} /> Admin</Link>}
    <button type="button" onClick={() => void signOut({ callbackUrl: "/" })}><LogOut size={16} /> Sign out</button>
  </nav>;
}
