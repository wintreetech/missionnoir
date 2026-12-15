"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText, Coins, Fingerprint, House, Radar } from "lucide-react";
import { mainLinks } from "@/lib/navigation";

const icons = {
  "/": House,
  "/operations": Radar,
  "/how-to-play": BookOpenText,
  "/points": Coins,
  "/hq": Fingerprint,
};

export function activeHref(pathname: string, hrefs: readonly string[]) {
  return hrefs.filter(href => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"))
    .sort((first, second) => second.length - first.length)[0];
}

export function NavDock() {
  const pathname = usePathname();
  const active = activeHref(pathname, mainLinks.map(link => link.href));
  return <nav className="dock" aria-label="Main navigation">
    {mainLinks.map(({ href, label }) => {
      const Icon = icons[href];
      return <Link key={href} href={href} aria-label={label} aria-current={active === href ? "page" : undefined}
        className="dock-link" data-tip={label}>
        <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
        <span className="dock-label">{label}</span>
      </Link>;
    })}
  </nav>;
}
