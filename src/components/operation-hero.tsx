import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock3, Crosshair, Layers3, RadioTower } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { demoMission } from "@/lib/catalog";
import { operationBriefing } from "@/lib/operations";

export function OperationHero() {
  const { code, sector } = operationBriefing(demoMission);
  const briefing = `/operations/${demoMission.slug}`;

  return <section className="operation-hero" id="nexus-hero" aria-labelledby="nexus-heading">
    <div className="operation-hero-scene" aria-hidden="true">
      <Image src="/art/nexus-field-recon.webp" alt="" sizes="100vw" fill preload />
    </div>
    <div className="operation-hero-frame" aria-hidden="true" />
    <div className="wrap operation-hero-layout">
      <div className="operation-hero-copy">
        <p className="operation-hero-eyebrow"><RadioTower size={16} aria-hidden="true" /> The Operations Nexus</p>
        <h1 id="nexus-heading" tabIndex={-1}>
          <span>THE WORLD HAS</span>{" "}
          <strong>SECRETS.</strong>{" "}
          <em>YOU HAVE MISSIONS.</em>
        </h1>
        <p className="operation-hero-lede">Intercept transmissions, piece together the evidence, and uncover what went missing.</p>
        <div className="operation-hero-actions">
          <Link className={buttonVariants({ className: "operation-hero-start" })} href="/demo">
            <Crosshair size={19} aria-hidden="true" /> Start free operation <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link className={buttonVariants({ variant: "outline", className: "operation-hero-explore" })} href="/operations">
            Enter Mission Control
          </Link>
        </div>
      </div>
      <aside className="operation-hero-brief" aria-label="Free mission briefing">
        <div className="operation-hero-brief-top">
          <span><span className="operation-hero-indicator" aria-hidden="true" /> Free operation</span>
          <span>{code}</span>
        </div>
        <div className="operation-hero-brief-body">
          <div>
            <p className="operation-hero-sector">{sector}</p>
            <h2>{demoMission.title}</h2>
          </div>
          <RadioTower size={37} strokeWidth={1.25} className="operation-hero-brief-icon" aria-hidden="true" />
          <div className="operation-hero-metadata">
            <span><Layers3 size={15} aria-hidden="true" /> {demoMission.stageCount} stages</span>
            <span><Clock3 size={15} aria-hidden="true" /> {demoMission.minutes} min</span>
          </div>
          <Link href={briefing} className="operation-hero-brief-link">Read briefing <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </aside>
    </div>
  </section>;
}
