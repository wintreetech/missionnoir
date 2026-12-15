import Link from "next/link";
import { ArrowRight, Award, Crosshair, Fingerprint, GraduationCap, Radio, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { FaqList, SectionHeading, StoreLink } from "@/components/public-ui";
import { OperationsMap } from "@/components/operations-map";
import { OperationSlider } from "@/components/operation-slider";
import { OperationHero } from "@/components/operation-hero";
import { Counter, Reveal, StoryChapters, type Chapter } from "@/components/cinematic";
import { campaignOperations, communityBadgeTotals } from "@/server/campaign";
import { siteSettings } from "@/server/site-settings";

const chapters: Chapter[] = [
  { code: "CH-01", kicker: "INTERCEPT", title: "Choose a mission", image: "hero", readout: "SIGNAL LOCKED · 02:13 DEAD FREQUENCY",
    text: "Every operation opens with a briefing from your handler. Pick a classified case, meet the characters, and learn exactly what is at stake before you begin." },
  { code: "CH-02", kicker: "INVESTIGATE", title: "Follow the evidence", image: "missing", readout: "EVIDENCE FILE 7/7 · CROSS-REFERENCING",
    text: "Examine manifests, field photographs, and intercepted reports. Each stage reveals a fresh piece of the story only when you have earned it." },
  { code: "CH-03", kicker: "DECODE", title: "Crack the cipher", image: "cipher", readout: "CIPHER KEY ACCEPTED · ACCESS GRANTED",
    text: "Decode transmissions, reconstruct sequences, and reason through logic locks. Hints are there when the trail goes cold." },
  { code: "CH-04", kicker: "ASCEND", title: "Rise through the ranks", image: "blackout", readout: "CLEARANCE UPGRADED · WELCOME, AGENT",
    text: "Close cases to earn XP and cosmetic badges, then climb from Recruit to Director in your personal headquarters." },
];

export default async function HomePage() {
  const [operations, settings, badgeTotals] = await Promise.all([campaignOperations(), siteSettings(), communityBadgeTotals()]);
  const premiums = operations.filter(item => item.credits > 0).sort((left, right) => left.code.localeCompare(right.code));
  const stages = operations.reduce((sum, item) => sum + item.stageCount, 0);
  const minutes = operations.reduce((sum, item) => sum + item.minutes, 0);
  const announcement = settings.announcement || "Operation First Signal is open to all recruits.";
  const tickerItems = [announcement, "Agent Initiation Protocol — free guest training", `${operations.length} operations on the field network`, "Your identity is classified"];

  return <>
    <OperationHero />

    <div className="mission-ticker" role="region" aria-label="Live briefing">
      <div className="ticker-label"><Radio size={16} /> <strong>LIVE BRIEFING</strong></div>
      <div className="marquee"><div className="marquee-track">
        {[0, 1].map(copy => <div key={copy} className="marquee-group" aria-hidden={copy === 1 || undefined}>
          {tickerItems.map(item => <span key={item}>{item}<i>◆</i></span>)}
        </div>)}
      </div></div>
      <Link href="/operations/first-signal" className="ticker-link">Open briefing <ArrowRight size={16} /></Link>
    </div>

    <section className="wrap stats-band" aria-label="Field network at a glance">
      {[[operations.length, "", "Operations"], [stages, "", "Playable stages"], [minutes, "+", "Minutes of casework"], [settings.ranks.length, "", "Agent ranks"]].map(([value, suffix, label], index) =>
        <Reveal key={label as string} delay={index * 0.08} className="stat-cell">
          <strong><Counter value={value as number} suffix={suffix as string} /></strong><span>{label}</span>
        </Reveal>)}
    </section>

    <section id="mission-briefing" className="section story-section">
      <div className="wrap">
        <Reveal><SectionHeading tag="FIELD MANUAL" title="HOW OPERATIONS WORK" copy="Four chapters stand between a recruit and a closed case. Scroll to run the protocol." /></Reveal>
        <StoryChapters chapters={chapters} />
        <Link className="text-link" href="/how-to-play">Read the full field manual <ArrowRight size={17} /></Link>
      </div>
    </section>

    <section id="operations-map" className="wrap section nexus-section">
      <Reveal><SectionHeading tag="FIELD NETWORK" title="TACTICAL OPERATIONS MAP" copy="Select a signal to open its case file.">
        <Link href="/operations" className={buttonVariants({ variant: "outline" })}>Campaign select <ArrowRight size={16} /></Link>
      </SectionHeading></Reveal>
      <Reveal delay={0.1}><OperationsMap operations={operations} /></Reveal>
    </section>

    {premiums.length > 0 && <OperationSlider operations={premiums} />}

    <section id="free-training" className="wrap section nexus-section practice-grid">
      <Reveal as="article" className="content-panel training-promo"><GraduationCap className="accent" size={28} /><p className="eyebrow">GUEST TRAINING</p>
        <h2>Agent Initiation Protocol</h2><p>Read a briefing, inspect an evidence file, and decode your first access code in a five-part exercise.</p>
        <Link href="/training" className={buttonVariants({ variant: "outline" })}>Open training <ArrowRight size={17} /></Link>
      </Reveal>
      <Reveal as="article" delay={0.12} id="first-operation" className="content-panel training-promo signal-promo">        <Crosshair className="accent" size={28} /><p className="eyebrow">FREE OPERATION · OP-000</p>
        <h2>Operation First Signal</h2><p>Follow an intercepted transmission through three playable stages. Guest progress is saved in this browser.</p>
        <Link href="/demo" className={buttonVariants()}>Play free mission <ArrowRight size={17} /></Link>
      </Reveal>
    </section>

    <section className="wrap section home-account-grid nexus-progression">
      <Reveal as="article" id="agent-progression" className="content-panel"><Fingerprint className="accent" size={29} /><h2>Agent progression</h2>
        <p>Complete operations to earn XP and climb the ranks in your personal headquarters.</p>
        <ol className="rank-list">{settings.ranks.map((rank, index) => <Reveal as="li" key={rank.name} delay={0.15 + index * 0.1} y={16}>
          <span className="rank-step">{String(index + 1).padStart(2, "0")}</span><strong>{rank.name}</strong><span>{rank.xp.toLocaleString()} XP</span>
        </Reveal>)}</ol>
      </Reveal>
      <Reveal as="article" delay={0.12} id="points-system" className="content-panel"><ShieldCheck className="accent" size={29} /><h2>Mission Points</h2>
        <p>Choose the exact operation you want to play. Every premium case shows its fixed price and objectives before you unlock it. No subscriptions, no random rewards, no cash value.</p><StoreLink />
      </Reveal>
    </section>

    {premiums.length > 0 && <section className="wrap section nexus-section">
      <Reveal><SectionHeading tag="AGENT RECORDS" title="OPERATION ACHIEVEMENTS" copy="Badges agents can earn by closing a case." /></Reveal>
      <div className="how-grid">{premiums.slice(0, 3).map((mission, index) => <Reveal as="article" delay={index * 0.1} key={mission.slug} className="how-card badge-card">
        <span className="icon-box"><Award size={24} /></span><h3>{mission.badge}</h3><p>Complete {mission.title} · {mission.xp} XP</p>
        <p className="small">{badgeTotals.get(mission.badge) ?? 0} awarded to agents</p>
      </Reveal>)}</div>
    </section>}

    <section className="section split-section"><div className="wrap narrow-content">
      <Reveal><SectionHeading tag="DEBRIEF" title="FIELD QUESTIONS" /></Reveal>
      <Reveal delay={0.1}><FaqList compact /></Reveal>
      <Link className="text-link" href="/faq">See all FAQs <ArrowRight size={17} /></Link>
    </div></section>
  </>;
}
