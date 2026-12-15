"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText, Coins, Crosshair, Fingerprint, House, LogIn, Menu, Radar, UserRound, Wallet, X } from "lucide-react";
import { useRef } from "react";
import { activeHref } from "@/components/nav-dock";

const icons: Record<string, typeof House> = {
  "/": House, "/operations": Radar, "/how-to-play": BookOpenText, "/points": Coins, "/hq": Fingerprint,
  "/tour": Crosshair, "/login": LogIn, "/signup": Fingerprint, "/hq/wallet": Wallet, "/hq/profile": UserRound,
};

export function MobileNav({ links }: { links: { href: string; label: string }[] }) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const active = activeHref(pathname, links.map(link => link.href));

  function close() {
    if (disclosure.current) disclosure.current.open = false;
  }

  return <details className="mobile-nav" ref={disclosure} onKeyDown={event => {
    if (event.key === "Escape" && event.currentTarget.open) {
      close();
      summary.current?.focus();
    }
  }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
    <summary ref={summary} aria-label="Open navigation">
      <Menu className="mobile-menu-icon" size={19} aria-hidden="true" />
      <X className="mobile-close-icon" size={19} aria-hidden="true" />
      <span>Menu</span>
    </summary>
    <nav aria-label="Mobile navigation">{links.map(link => {
      const Icon = icons[link.href] ?? Radar;
      return <Link href={link.href} key={link.href} aria-current={active === link.href ? "page" : undefined} onClick={close}>
        <Icon size={19} aria-hidden="true" /><span>{link.label}</span>
      </Link>;
    })}</nav>
  </details>;
}
