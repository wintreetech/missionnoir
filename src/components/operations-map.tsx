"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock3, Coins, Crosshair, Layers3, MapPin, Radio } from "lucide-react";
import { useState } from "react";
import { MapHologram } from "@/components/map-hologram";
import { Button, buttonVariants } from "@/components/ui/button";
import type { CampaignOperation } from "@/lib/operations";

const difficulties = ["All", "Beginner", "Intermediate", "Advanced"] as const;

export function OperationsMap({ operations, full = false }: { operations: CampaignOperation[]; full?: boolean }) {
  const [selected, setSelected] = useState(operations[0]?.slug);
  const [difficulty, setDifficulty] = useState<typeof difficulties[number]>("All");
  const visible = operations.filter(operation => difficulty === "All" || operation.difficulty === difficulty);
  const operation = visible.find(item => item.slug === selected) ?? visible[0];
  return <div className="stack">
    {full && <div className="segmented" aria-label="Filter by difficulty">
      {difficulties.map(item => <Button key={item} type="button" variant="ghost" aria-pressed={difficulty === item} onClick={() => setDifficulty(item)}>{item}</Button>)}
    </div>}
    <div className="campaign">
      <div className="campaign-map" aria-label="Tactical map of fictional operation sectors">
        <div className="map-top"><span><Crosshair size={16} /> Sector grid</span><span><Radio size={15} /> {visible.length} signals</span></div>
        <div className="map-crosshair" aria-hidden="true" />
        <MapHologram />
        {visible.map(item => <button key={item.slug} type="button" className="map-pin"
          style={{ left: `${item.x}%`, top: `${item.y}%` }} aria-label={`Map marker for ${item.title}`}
          aria-pressed={operation?.slug === item.slug} onClick={() => setSelected(item.slug)}>
          <MapPin size={20} fill={operation?.slug === item.slug ? "currentColor" : "none"} />
          <span className="map-label">{item.code}</span>
        </button>)}
        <div className="map-bottom"><span>NORTH GRID</span><span>FICTIONAL SECTORS</span></div>
      </div>
      <section className="campaign-file" aria-label="Selected operation" aria-live="polite">
        {!operation ? <p className="empty-state">No operation matches this difficulty.</p> : <>
          <div className="campaign-image">
            <Image src={`/art/${operation.image}.webp`} sizes="(max-width: 740px) 100vw, 32vw" fill alt="" />
            <span className="status-chip cyan">{operation.access}</span>
          </div>
          <div className="campaign-body">
            <p className="eyebrow">{operation.code} / {operation.sector}</p>
            <h3>{operation.title}</h3>
            <p className="muted">{operation.description}</p>
            <div className="mission-meta"><span><Layers3 size={15} /> {operation.difficulty}</span><span><Clock3 size={15} /> {operation.minutes} min</span>
              <span><Coins size={15} /> {operation.credits ? `${operation.credits} Points` : "Free"}</span></div>
            <Link className={buttonVariants({ variant: operation.credits ? "outline" : "default" })} href={`/operations/${operation.slug}`}>
              Open briefing <ArrowUpRight size={16} />
            </Link>
          </div>
        </>}
      </section>
    </div>
    <div className="operation-index" aria-label="Select operation">
      {visible.map(item => <Button key={item.slug} variant="outline" aria-pressed={item.slug === operation?.slug} onClick={() => setSelected(item.slug)}>
        <span>{item.code}</span>{item.title}
      </Button>)}
    </div>
  </div>;
}
