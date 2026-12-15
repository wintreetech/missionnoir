import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock3, Coins, Crosshair, Layers3, Radar, Search, ShieldCheck, ChevronDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { CampaignOperation } from "@/lib/operations";

export function SectionHeading({ tag, title, copy, children }: { tag?: string; title: string; copy?: string; children?: React.ReactNode }) {
  return <div className="section-heading"><div>
    {tag && <p className="eyebrow">{tag}</p>}
    <h2>{title}</h2>
    {copy && <p className="section-copy">{copy}</p>}
  </div>{children}</div>;
}

export function PageHeading({ title, tag, copy }: { title: string; tag?: string; copy?: string }) {
  return <div className="page-heading">
    {tag && <p className="eyebrow">{tag}</p>}
    <h1>{title}</h1>{copy && <p>{copy}</p>}
  </div>;
}

export function MissionCard({ mission }: { mission: CampaignOperation }) {
  const tone = mission.difficulty === "Beginner" ? "cyan" : mission.difficulty === "Intermediate" ? "amber" : "red";
  return <article className="mission-card">
    <div className="mission-art">
      <Image src={`/art/${mission.image}.webp`} alt="" fill sizes="(max-width: 620px) 84vw, (max-width: 960px) 47vw, 400px" />
      <span className={`status-chip ${tone}`}>{mission.difficulty}</span>
      <span className="card-classification"><Crosshair size={13} /> {mission.code}</span>
    </div>
    <div className="mission-content">
      <h3><Link className="mission-card-link" href={`/operations/${mission.slug}`}>{mission.title}</Link></h3>
      <p>{mission.description}</p>
      <div className="mission-meta"><span><Layers3 size={15} /> {mission.stageCount} stages</span><span><Clock3 size={15} /> {mission.minutes} min</span></div>
      <div className="mission-bottom"><span className="price"><Coins size={17} /> {mission.credits} Points</span>
        <span className="mission-open" aria-hidden="true"><ArrowRight size={18} /></span>
      </div>
    </div>
  </article>;
}

export const faq = [
  { question: "Do I need an account to play the free mission?", answer: "Anyone can play Operation First Signal. Progress is saved temporarily in this browser. Create an account when you’re ready to unlock premium missions." },
  { question: "What are Mission Noir Points?", answer: "Points unlock specific premium missions. Points are for Mission Noir entertainment only and cannot be withdrawn, transferred, or exchanged for cash." },
  { question: "Do I lose progress if I close a mission?", answer: "Premium missions save each solved stage to your account. The free mission saves guest progress in your browser for up to seven days." },
  { question: "Can I replay an unlocked mission?", answer: "You can reopen the version of the mission you unlocked, revisit the completed case, and access your saved progress while your account and the service remain available." },
  { question: "How do Points purchases work?", answer: "The Points Store shows the exact amount, currency, and Points before you pay on the provider’s hosted page. Points appear in your account after payment verification." },
  { question: "Can I play on my phone?", answer: "Yes. Mission stages, evidence, hints, and notes work in a mobile browser." },
];

export function FaqList({ compact = false }: { compact?: boolean }) {
  return <div className="faq-list">{faq.slice(0, compact ? 4 : faq.length).map(item =>
    <details key={item.question}><summary>{item.question}<ChevronDown size={18} /></summary><p>{item.answer}</p></details>)}</div>;
}

const steps = [
  { icon: Radar, title: "Choose a mission", text: "Pick a classified case and read the briefing from your handler." },
  { icon: Search, title: "Follow the evidence", text: "Examine clues, decode messages, and work through each stage." },
  { icon: ShieldCheck, title: "Rise through the ranks", text: "Close cases, earn XP and badges, and advance your agent rank." },
];

export function HowStrip() {
  return <div className="how-grid">{steps.map(({ icon: Icon, title, text }) => <article className="how-card" key={title}>
    <span className="icon-box"><Icon size={24} /></span><h3>{title}</h3><p>{text}</p>
  </article>)}</div>;
}

export function StoreLink() {
  return <Link className={buttonVariants({ variant: "outline" })} href="/points">Purchase Points <ArrowRight size={16} /></Link>;
}
