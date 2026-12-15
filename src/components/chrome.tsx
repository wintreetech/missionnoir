import Image from "next/image";
import Link from "next/link";
import { ArrowUp, ArrowUpRight, AudioWaveform, Coins, Crosshair, Fingerprint, LogIn, RadioTower } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MobileNav } from "@/components/mobile-nav";
import { NavDock } from "@/components/nav-dock";
import { HeaderShell } from "@/components/cinematic";
import { mainLinks } from "@/lib/navigation";
import { demoMission } from "@/lib/catalog";
import { CompanyDetails } from "@/components/company-details";
import { CookieSettingsButton } from "@/components/cookie-notice";
import { AgentAvatar } from "@/components/avatar";
import { operator } from "@/lib/identity";
import { approvedPaymentMarks } from "@/server/site-settings";

export function Brand() {
  return <Link href="/" className="brand" aria-label="Mission Noir home">
    <span className="brand-icon"><AudioWaveform size={21} strokeWidth={1.85} /></span>
    <span>MISSION <span>NOIR</span></span>
  </Link>;
}

export function Header({ account }: { account?: { codename: string; balance: number; avatar?: string } }) {
  return <HeaderShell><div className="wrap header-inner">
    <Brand />
    <NavDock />
    <div className="nav-account">
      <Link href="/tour" aria-label="Website tour" data-tip="Website tour" className="nav-icon"><Crosshair size={18} /></Link>
      {account ? <>
        <Link href="/hq/points" className="nav-chip" data-tip="Points Account" aria-label={`Points Account, ${account.balance} Points`}><Coins size={16} /> {account.balance}</Link>
        <Link href="/hq/profile" className="nav-icon nav-avatar" data-tip={account.codename} aria-label={`Agent profile, ${account.codename}`}>
          <AgentAvatar avatar={account.avatar} size={18} />
        </Link>
      </> : <>
        <Link href="/login" className="nav-sign-in" aria-label="Sign In" data-tip="Sign in"><LogIn size={17} /><span>Sign in</span></Link>
        <Link href="/signup" className={buttonVariants({ className: "join-button" })}><Fingerprint size={16} /> Enlist</Link>
      </>}
    </div>
    <MobileNav links={[...mainLinks, { href: "/tour", label: "Website tour" }, ...(account
      ? [{ href: "/hq/points", label: `Points Account · ${account.balance} Points` }, { href: "/hq/profile", label: "Agent profile" }]
      : [{ href: "/login", label: "Sign In" }, { href: "/signup", label: "Enlist" }])]} />
  </div></HeaderShell>;
}

const explore = [
  ["/", "Home"], ["/operations", "Operations"], ["/how-to-play", "How to Play"], ["/points", "Points Store"], ["/about", "About"],
];

const support = [
  ["/faq", "FAQ"], ["/contact", "Contact"], ["/terms", "Terms and Conditions"], ["/privacy", "Privacy Policy"],
  ["/points-policy", "Points Purchase Policy"], ["/refunds", "Refund and Cancellation Policy"], ["/cookies", "Cookie Policy"],
];

export function Footer({ subtitle, supportEmail }: { subtitle: string; supportEmail?: string }) {
  const marks = approvedPaymentMarks();
  return <footer className="footer">
    <div className="wrap">
      <section className="footer-mission" aria-labelledby="footer-mission-title">
        <Image className="footer-mission-art" src="/art/quay-footer.webp" alt="" fill sizes="(max-width: 740px) 95vw, (max-width: 1336px) 92vw, 1240px" />
        <div className="footer-mission-copy">
          <p className="eyebrow footer-mission-label"><RadioTower size={16} aria-hidden="true" /> Free mission · {demoMission.stageCount} stages</p>
          <h2 id="footer-mission-title">{demoMission.title}</h2>
          <p>Follow an intercepted transmission and decode your first case. Play without an account.</p>
          <Link href="/demo" className={buttonVariants({ className: "footer-mission-link" })}>
            Play the free mission <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="footer-grid">
        <div className="footer-brand">
          <Brand />
          <p className="footer-subtitle">{subtitle}</p>
        </div>
        <nav aria-label="Explore Mission Noir">
          <h2>Explore</h2>
          {explore.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
        <nav aria-label="Support and legal">
          <h2>Support and legal</h2>
          {support.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
          <CookieSettingsButton />
        </nav>
        <CompanyDetails title="Company details" supportEmail={supportEmail} />
      </div>

      {marks.length > 0 && <div className="payment-marks" aria-label="Accepted card networks">
        {marks.map(mark => <span className="mark-tile" key={mark.label}>
          <Image src={mark.src} alt={mark.label} width={86} height={48} unoptimized />
        </span>)}
      </div>}

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {operator.name}. All rights reserved.</span>
        <a className="footer-top-link" href="#site-top">Back to top <ArrowUp size={15} aria-hidden="true" /></a>
      </div>
    </div>
  </footer>;
}
