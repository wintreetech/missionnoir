"use client";

import Image from "next/image";
import { AnimatePresence, animate, motion, useInView, useScroll, useSpring } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Fingerprint, KeyRound, Radio, ScanSearch } from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;

const motionQuery = "(prefers-reduced-motion: reduce)";
const motionListeners = new Set<() => void>();
let disconnectMotion: (() => void) | undefined;

function subscribeToMotion(listener: () => void) {
  motionListeners.add(listener);
  if (!disconnectMotion) {
    const media = window.matchMedia(motionQuery);
    const notify = () => motionListeners.forEach(callback => callback());
    const observer = new MutationObserver(notify);
    media.addEventListener("change", notify);
    observer.observe(document.body, { attributes: true, attributeFilter: ["data-reduced-motion"] });
    disconnectMotion = () => {
      media.removeEventListener("change", notify);
      observer.disconnect();
    };
  }
  return () => {
    motionListeners.delete(listener);
    if (motionListeners.size === 0) {
      disconnectMotion?.();
      disconnectMotion = undefined;
    }
  };
}

function motionPreference() {
  return window.matchMedia(motionQuery).matches || document.body.dataset.reducedMotion === "true";
}

export function useCalm() {
  return useSyncExternalStore(subscribeToMotion, motionPreference, () => false);
}

/* ------------------------------------------------------------------ */
/* Header shell: glass on scroll + reading progress                   */
/* ------------------------------------------------------------------ */
/* Home page header: hidden when the site first opens. The first scroll
   merges it in as a floating bar, and it then stays for the rest of the
   visit. Opening or reloading the site starts hidden again. */
const FLOAT_TOP = 60; // px of scrolling before the header appears
let revealedThisVisit = false; // survives page changes inside the site, not a reload

export function HeaderShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const floating = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [shown, setShown] = useState(revealedThisVisit);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 40, restDelta: 0.001 });
  useEffect(() => {
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      if (!revealedThisVisit && y > FLOAT_TOP) { revealedThisVisit = true; setShown(true); }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const state = floating ? (shown ? "shown" : "hidden") : undefined;
  return <header className="header" data-scrolled={scrolled || undefined} data-float={state}>
    {children}
    <motion.span className="scroll-progress" style={{ scaleX }} aria-hidden="true" />
  </header>;
}

/* ------------------------------------------------------------------ */
/* Reveal on scroll                                                   */
/* ------------------------------------------------------------------ */
export function Reveal({ children, delay = 0, y = 42, className, id, as = "div" }: {
  children: React.ReactNode; delay?: number; y?: number; className?: string; id?: string; as?: "div" | "li" | "article" | "section";
}) {
  const calm = useCalm();
  const Tag = motion[as];
  return <Tag className={["cine-reveal", className].filter(Boolean).join(" ")} id={id}
    initial={calm ? false : { opacity: 0, y, filter: "blur(10px)" }}
    whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
    viewport={{ once: true, margin: "0px 0px -12% 0px" }}
    transition={{ duration: 0.9, delay, ease }}>{children}</Tag>;
}

/* ------------------------------------------------------------------ */
/* Decrypt / scramble text                                            */
/* ------------------------------------------------------------------ */
const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/\\<>*";
export function Decrypt({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true });
  const calm = useCalm();
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (!seen || calm) return;
    let frame = 0;
    const total = 26;
    let timer: number;
    const start = window.setTimeout(() => {
      timer = window.setInterval(() => {
        frame += 1;
        const settled = Math.floor((frame / total) * text.length);
        setShown(text.split("").map((char, i) => i < settled || char === " " ? char : glyphs[(i * 7 + frame * 3) % glyphs.length]).join(""));
        if (frame >= total) { window.clearInterval(timer); setShown(text); }
      }, 38);
    }, delay * 1000);
    return () => { window.clearTimeout(start); window.clearInterval(timer); };
  }, [seen, calm, text, delay]);
  return <i ref={ref} className={["decrypt", className].filter(Boolean).join(" ")} aria-label={text}><i aria-hidden="true">{calm ? text : shown}</i></i>;
}

/* ------------------------------------------------------------------ */
/* Animated counter                                                   */
/* ------------------------------------------------------------------ */
export function Counter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const calm = useCalm();
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!seen || calm) return;
    const controls = animate(0, value, { duration: 1.8, ease, onUpdate: latest => setDisplay(Math.round(latest)) });
    return () => controls.stop();
  }, [seen, calm, value]);
  return <span ref={ref}>{(calm ? value : display).toLocaleString("en-US")}{suffix}</span>;
}

/* ------------------------------------------------------------------ */
/* Scrollytelling chapters with a sticky dossier screen               */
/* ------------------------------------------------------------------ */
export type Chapter = { code: string; kicker: string; title: string; text: string; image: string; readout: string };
const chapterIcons = [Radio, ScanSearch, KeyRound, Fingerprint];

export function StoryChapters({ chapters }: { chapters: Chapter[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const calm = useCalm();
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
    }, { rootMargin: "-48% 0px -48% 0px" });
    refs.current.forEach(node => node && observer.observe(node));
    return () => observer.disconnect();
  }, []);
  const chapter = chapters[active];
  const Icon = chapterIcons[active % chapterIcons.length];
  return <div className="story">
    <div className="story-steps">
      {chapters.map((item, index) => {
        const StepIcon = chapterIcons[index % chapterIcons.length];
        return <article key={item.code} ref={node => { refs.current[index] = node; }} data-index={index}
          className="story-step" data-active={index === active || undefined}>
          <p className="story-code"><StepIcon size={15} /> {item.code} · {item.kicker}</p>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </article>;
      })}
    </div>
    <div className="story-screen-wrap">
      <div className="story-screen spot" aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={chapter.image + active} className="story-art"
            initial={calm ? false : { opacity: 0, scale: 1.18, filter: "blur(12px) saturate(0)" }}
            animate={{ opacity: 1, scale: 1.04, filter: "blur(0px) saturate(1)" }}
            exit={calm ? undefined : { opacity: 0, scale: 0.96, filter: "blur(8px)" }}
            transition={{ duration: 1.1, ease }}>
            <Image src={`/art/${chapter.image}.webp`} alt="" fill sizes="(max-width: 900px) 100vw, 50vw" />
          </motion.div>
        </AnimatePresence>
        <div className="story-scan" />
        <div className="story-hud">
          <span className="story-hud-top"><Icon size={16} /> {chapter.code} <em>REC ●</em></span>
          <div className="story-reticle"><span /><span /><span /><span /></div>
          <span className="story-hud-bottom"><Decrypt key={chapter.readout} text={chapter.readout} /></span>
        </div>
        <ol className="story-rail">{chapters.map((item, index) => <li key={item.code} data-on={index <= active || undefined} />)}</ol>
      </div>
    </div>
  </div>;
}

/* ------------------------------------------------------------------ */
/* Pointer spotlight for any .spot element                            */
/* ------------------------------------------------------------------ */
export function CinematicEffects() {
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest?.(".spot, .mission-card, .how-card, .price-card, .content-panel") as HTMLElement | null;
      if (!target) return;
      const box = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${event.clientX - box.left}px`);
      target.style.setProperty("--my", `${event.clientY - box.top}px`);
    };
    document.addEventListener("pointermove", move, { passive: true });
    return () => document.removeEventListener("pointermove", move);
  }, []);
  return null;
}
