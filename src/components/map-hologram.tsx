"use client";
import { useEffect, useRef } from "react";

export function MapHologram() {
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mount = viewport.current;
    if (!mount || document.body.dataset.reducedMotion === "true" ||
      !window.matchMedia("(min-width: 1040px) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;

    let dispose: (() => void) | undefined;
    let cancelled = false;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      void import("./radar-3d").then(({ mountRadar }) => { if (!cancelled) dispose = mountRadar(mount); }).catch(() => undefined);
    });
    observer.observe(mount);
    return () => { cancelled = true; observer.disconnect(); dispose?.(); };
  }, []);
  return <div ref={viewport} className="map-hologram" aria-hidden="true" />;
}
