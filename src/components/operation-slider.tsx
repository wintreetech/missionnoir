"use client";

import Link from "next/link";
import { ArrowDownRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useCalm } from "@/components/cinematic";
import { MissionCard } from "@/components/public-ui";
import { buttonVariants } from "@/components/ui/button";
import type { CampaignOperation } from "@/lib/operations";

const filters = ["All", "Beginner", "Intermediate", "Advanced"] as const;
type Filter = typeof filters[number];

export function OperationSlider({ operations }: { operations: CampaignOperation[] }) {
  const [difficulty, setDifficulty] = useState<Filter>("All");
  const [range, setRange] = useState({ first: 0, last: 0, canBack: false, canForward: false });
  const viewport = useRef<HTMLUListElement>(null);
  const trackId = useId();
  const headingId = useId();
  const calm = useCalm();
  const visible = operations.filter(operation => difficulty === "All" || operation.difficulty === difficulty);

  function measure() {
    const track = viewport.current;
    if (!track) return;
    const left = track.scrollLeft;
    const right = left + track.clientWidth;
    const cards = Array.from(track.children) as HTMLElement[];
    const first = cards.findIndex(card => card.offsetLeft >= left - 4);
    if (first < 0) {
      setRange({ first: 0, last: 0, canBack: false, canForward: false });
      return;
    }
    const last = cards.findLastIndex(card => card.offsetLeft + card.offsetWidth <= right + 4);
    const next = { first, last: Math.max(first, last), canBack: left > 4, canForward: right < track.scrollWidth - 4 };
    setRange(current => current.first === next.first && current.last === next.last &&
      current.canBack === next.canBack && current.canForward === next.canForward ? current : next);
  }

  useEffect(() => {
    const track = viewport.current;
    if (!track) return;
    track.scrollLeft = 0;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [difficulty, operations.length]);

  function move(direction: -1 | 1) {
    const track = viewport.current;
    if (!track) return;
    const card = track.children.item(range.first + direction) as HTMLElement | null;
    if (!card) return;
    track.scrollTo({ left: card.offsetLeft, behavior: calm ? "instant" : "smooth" });
  }

  return <section className="archive-section" id="operations-archive" aria-labelledby={headingId}>
    <div className="wrap">
      <div className="archive-heading">
        <div><p className="eyebrow">OPERATIONS ARCHIVE</p>
          <h2 id={headingId}>FEATURED OPERATIONS</h2>
          <p className="section-copy">Choose a case file to read its briefing, inspect the objectives, and start your investigation.</p>
        </div>
        <Link href="/operations" className={buttonVariants({ variant: "outline", className: "archive-all" })}>
          View all operations <ArrowDownRight size={17} />
        </Link>
      </div>
      <div className="archive-toolbar">
        <div className="archive-filters" aria-label="Filter operations by difficulty" role="group">
          {filters.map(filter => <button type="button" key={filter} aria-pressed={difficulty === filter}
            aria-controls={trackId} onClick={() => setDifficulty(filter)}>{filter}</button>)}
        </div>
        <div className="archive-controls">
          <span className="archive-count" aria-live="polite">
            {visible.length === 0 ? "0 operations" : `${range.first + 1}${range.last > range.first ? `–${Math.min(range.last + 1, visible.length)}` : ""} of ${visible.length}`}
          </span>
          <button type="button" aria-label="Previous operations" aria-controls={trackId}
            disabled={!range.canBack} onClick={() => move(-1)}><ChevronLeft size={23} /></button>
          <button type="button" aria-label="Next operations" aria-controls={trackId}
            disabled={!range.canForward} onClick={() => move(1)}><ChevronRight size={23} /></button>
        </div>
      </div>
      <ul ref={viewport} id={trackId} className="archive-track" aria-label="Featured operation cards" tabIndex={0} onScroll={measure}
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "ArrowLeft" && range.canBack || event.key === "ArrowRight" && range.canForward) {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
        {visible.map(operation => <li key={operation.slug}><MissionCard mission={operation} /></li>)}
      </ul>
      {visible.length === 0 && <p className="empty-state">There are no featured operations at this difficulty.</p>}
    </div>
  </section>;
}
