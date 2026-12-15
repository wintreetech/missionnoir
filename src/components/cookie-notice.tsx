"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { action } from "@/lib/browser-api";
import type { CookieChoice } from "@/server/cookie-consent";
import { Button } from "./ui/button";
import { VisitTracker } from "./visit-tracker";

const preferencesEvent = "mission-noir:cookie-preferences";

export function CookieSettingsButton() {
  return <button type="button" className="cookie-settings-link" onClick={() => window.dispatchEvent(new Event(preferencesEvent))}>
    Cookie settings
  </button>;
}

export function CookieNotice({ initialChoice }: { initialChoice?: CookieChoice }) {
  const [choice, setChoice] = useState(initialChoice);
  const [open, setOpen] = useState(!initialChoice);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    function show() {
      setOpen(true);
      requestAnimationFrame(() => panel.current?.focus());
    }
    window.addEventListener(preferencesEvent, show);
    return () => window.removeEventListener(preferencesEvent, show);
  }, []);

  async function save(next: CookieChoice) {
    setBusy(true);
    setError("");
    try {
      await action("cookie-preferences", { choice: next });
      if (next === "essential") {
        try { sessionStorage.removeItem("av-visit"); } catch { /* Storage is unavailable. */ }
      }
      setChoice(next);
      setOpen(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save your cookie settings.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <VisitTracker analytics={choice === "analytics"} />
    {open && <section ref={panel} className="cookie-notice" tabIndex={-1} aria-labelledby="cookie-notice-title">
      <div>
        <h2 id="cookie-notice-title">Cookie preferences</h2>
        <p>We use essential storage for sign-in and game progress. With your permission, we count visits and demo activity. <Link href="/cookies">Cookie policy</Link></p>
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="cookie-actions">
        <Button type="button" variant="outline" disabled={busy} onClick={() => void save("essential")}>Essential only</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => void save("analytics")}>Allow analytics</Button>
      </div>
    </section>}
  </>;
}
