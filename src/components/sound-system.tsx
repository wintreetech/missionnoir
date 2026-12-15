"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { loadPreference, setEnabled, soundState, startScore, subscribeSound, tryAutoplay, ui, unlock } from "@/lib/sound";

const INTERACTIVE = "a[href], button, summary, [role=button], [role=tab], select, input[type=checkbox], input[type=radio]";
const serverState = { enabled: true, unlocked: false, scorePlaying: false };

/** Sound on/off switch plus the site-wide listeners for interface sounds. */
export function SoundSystem() {
  const pathname = usePathname();
  const sound = useSyncExternalStore(subscribeSound, soundState, () => serverState);
  const home = pathname === "/";

  // Preference, autoplay attempt, and the first-gesture unlock.
  useEffect(() => {
    loadPreference();
    const begin = async () => {
      if (!(await unlock())) return;
      if (window.location.pathname === "/") startScore();
      remove();
    };
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    const remove = () => events.forEach(event => window.removeEventListener(event, begin, true));
    events.forEach(event => window.addEventListener(event, begin, { capture: true, passive: true }));
    if (window.location.pathname === "/") tryAutoplay().then(ok => { if (ok) { startScore(); remove(); } });
    return remove;
  }, []);

  // Hover and click sounds on links, buttons and other controls.
  useEffect(() => {
    let current: Element | null = null;
    const control = (target: EventTarget | null) =>
      target instanceof Element ? target.closest(INTERACTIVE) : null;
    const over = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const element = control(event.target);
      if (element === current) return;
      current = element;
      if (element && !element.closest("[data-sound=off]")) ui("hover");
    };
    const click = (event: MouseEvent) => {
      const element = control(event.target);
      if (element && !element.closest("[data-sound=off]")) ui("click");
    };
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("click", click, true);
    return () => { document.removeEventListener("pointerover", over); document.removeEventListener("click", click, true); };
  }, []);

  // A soft blip the first time each section scrolls into view.
  useEffect(() => {
    const heard = new WeakSet<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || heard.has(entry.target) || window.scrollY < 80) continue;
        heard.add(entry.target);
        ui("section");
      }
    }, { threshold: 0.3 });
    const sections = document.querySelectorAll("main section, main [data-sound-section]");
    sections.forEach((section, index) => { if (index > 0 || pathname !== "/") observer.observe(section); });
    return () => observer.disconnect();
  }, [pathname]);

  const toggle = async () => {
    if (sound.enabled) { setEnabled(false); return; }
    setEnabled(true);
    if (await unlock()) { ui("toggle-on"); if (home) startScore({ force: true }); }
  };

  const label = sound.enabled ? "Turn sound off" : "Turn sound on";
  return <button type="button" className="sound-toggle" data-sound="off" onClick={toggle}
    aria-label={label} aria-pressed={sound.enabled} data-tip={sound.enabled ? "Sound on" : "Sound off"}
    data-state={!sound.enabled ? "off" : sound.scorePlaying ? "playing" : sound.unlocked ? "on" : "waiting"}>
    {sound.enabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
    <span className="sound-bars" aria-hidden="true"><i /><i /><i /><i /></span>
  </button>;
}
