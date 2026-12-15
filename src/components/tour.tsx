"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Crosshair, X } from "lucide-react";
import { action } from "@/lib/browser-api";
import type { TourPreference } from "@/lib/identity";
import { Button, buttonVariants } from "@/components/ui/button";

const storageKey = "agentvault:tour-v1";
const steps = [
  { target: "nexus-hero", title: "Welcome to Headquarters", text: "Mission Noir is the home of a fictional intelligence agency. This lobby is your starting point for training and classified investigations." },
  { target: "operations-map", title: "Operations map", text: "Select an operation marker to inspect a case. The campaign screen shows its difficulty, objectives, and access status." },
  { target: "free-training", title: "Free training", text: "Practice in Agent Initiation Protocol or go directly into Operation First Signal. Both are free and playable as a guest." },
  { target: "mission-briefing", title: "Mission briefing", text: "Read the case briefing, examine evidence, and submit solutions. Each mission reveals its story one stage at a time." },
  { target: "points-system", title: "Points system", text: "Each premium operation has a fixed price in Points. Unlocking it adds that specific operation to your headquarters." },
  { target: "agent-progression", title: "Agent profile", text: "Your headquarters keeps your codename, identity, progress, XP, and cosmetic achievements in one place." },
  { target: "first-operation", title: "Begin your first operation", text: "An intercepted message is waiting at the relay. Follow it to the rendezvous in your first playable operation." },
];
type Spotlight = { left: number; top: number; width: number; height: number };

export function Tour({ authenticated, preference }: { authenticated: boolean; preference?: TourPreference }) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [offer, setOffer] = useState(false);
  const [index, setIndex] = useState<number | null>(null);
  const [rect, setRect] = useState<Spotlight>();
  const step = index === null ? undefined : steps[index];

  function start() {
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOffer(false);
    setIndex(0);
  }

  function dismiss(status: TourPreference) {
    try { localStorage.setItem(storageKey, status); } catch { /* Storage may be disabled. */ }
    if (authenticated) void action("tour-preference", { preference: status }).catch(() => undefined);
    dialog.current?.close();
    setOffer(false);
    setIndex(null);
    if (trigger.current?.isConnected && trigger.current.offsetWidth > 0) trigger.current.focus();
    else document.getElementById("nexus-heading")?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (path !== "/") return;
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      if (url.searchParams.get("tour") === "1") {
        url.searchParams.delete("tour");
        window.history.replaceState(window.history.state, "", url);
        start();
      } else if (!preference) {
        try { if (!localStorage.getItem(storageKey)) setOffer(true); }
        catch { setOffer(true); }
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [path, preference]);

  useEffect(() => {
    if (!step || path !== "/") return;
    const target = document.getElementById(step.target);
    const modal = dialog.current;
    if (!modal) return;
    if (!modal.open) modal.showModal();
    const isCompact = window.innerWidth < 640;
    target?.scrollIntoView({ behavior: "instant", block: isCompact ? "center" : "start" });
    heading.current?.focus({ preventScroll: true });

    function measure() {
      const bounds = target?.getBoundingClientRect();
      if (!bounds) return;
      const top = Math.max(8, bounds.top - 5);
      const left = Math.max(8, bounds.left - 5);
      const bottom = Math.min(window.innerHeight - 8, bounds.bottom + 5);
      const right = Math.min(window.innerWidth - 8, bounds.right + 5);
      setRect({ top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) });
    }
    const frame = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [step, path]);

  if (path !== "/") return null;
  return <>
    {offer && <aside className="tour-offer" aria-labelledby="recruit-heading">
      <div className="tour-offer-title"><Crosshair size={19} /><h2 id="recruit-heading">New recruit detected</h2></div>
      <p>Would you like a guided introduction to Mission Noir?</p>
      <div className="actions-row"><Button type="button" onClick={start}>Begin tour</Button>
        <Button type="button" variant="ghost" onClick={() => dismiss("skipped")}>Skip for now</Button></div>
    </aside>}
    <dialog ref={dialog} className="tour-dialog" aria-labelledby="tour-heading" aria-describedby="tour-description"
      onCancel={event => { event.preventDefault(); dismiss("skipped"); }}
      onKeyDown={event => {
        if (index === null) return;
        if (event.key === "ArrowRight" && index < steps.length - 1) { event.preventDefault(); setIndex(index + 1); }
        if (event.key === "ArrowLeft" && index > 0) { event.preventDefault(); setIndex(index - 1); }
      }}>
      {step && index !== null && <>
        <div className="tour-spotlight" style={rect} aria-hidden="true" />
        <div className={`tour-panel ${rect && rect.top > 220 ? "tour-upper" : ""}`}>
          <div className="tour-counter"><span>Website tour · {index + 1} / {steps.length}</span>
            <button type="button" aria-label="Close tour" className="tour-close" onClick={() => dismiss("skipped")}><X size={20} /></button>
          </div>
          <h2 id="tour-heading" ref={heading} tabIndex={-1}>{step.title}</h2>
          <p id="tour-description">{step.text}</p>
          <div className="tour-progress" aria-hidden="true">{steps.map((entry, position) => <span className={position <= index ? "current" : ""} key={entry.target} />)}</div>
          <div className="actions-row">
            <Button type="button" variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft size={15} /> Previous</Button>
            {index < steps.length - 1
              ? <Button type="button" onClick={() => setIndex(index + 1)}>Next <ChevronRight size={15} /></Button>
              : <Link href="/demo" className={buttonVariants()} onClick={() => dismiss("completed")}>Play free mission</Link>}
            <Button type="button" variant="ghost" onClick={() => dismiss(index === steps.length - 1 ? "completed" : "skipped")}>
              {index === steps.length - 1 ? "Finish tour" : "Skip tour"}
            </Button>
          </div>
        </div>
      </>}
    </dialog>
  </>;
}
