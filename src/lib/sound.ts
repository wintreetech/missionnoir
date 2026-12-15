/*
 * Site sound: one shared AudioContext, the visitor's on/off choice, short
 * interface sounds, and the 15-second opening score on the home page.
 * Every sound is synthesised, so no audio files are downloaded.
 *
 * Browsers only allow sound after the visitor clicks, taps or presses a key,
 * so nothing plays until that first gesture.
 */
import { playNoirScore, type ScoreHandle } from "@/lib/noir-score";

const PREF_KEY = "mn-sound";          // "on" | "off" (default on)
const SCORE_KEY = "mn-score-played";  // sessionStorage: score plays once per visit

let ctx: AudioContext | undefined;
let uiBus: GainNode | undefined;
let score: ScoreHandle | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());

export type SoundState = { enabled: boolean; unlocked: boolean; scorePlaying: boolean };
let state: SoundState = { enabled: true, unlocked: false, scorePlaying: false };
const set = (patch: Partial<SoundState>) => { state = { ...state, ...patch }; notify(); };

export const soundState = () => state;
export function subscribeSound(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

export function loadPreference() {
  try { set({ enabled: localStorage.getItem(PREF_KEY) !== "off" }); } catch { /* storage blocked */ }
}

function audio() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return undefined;
    ctx = new Ctor();
    uiBus = ctx.createGain(); uiBus.gain.value = 0.8; uiBus.connect(ctx.destination);
  }
  return ctx;
}

/** Call from a user gesture. Resolves true once audio can play. */
export async function unlock() {
  const context = audio();
  if (!context) return false;
  if (context.state !== "running") { try { await context.resume(); } catch { return false; } }
  const ok = (context.state as AudioContextState) === "running";
  if (ok && !state.unlocked) set({ unlocked: true });
  return ok;
}

/** Tries to start audio without a gesture; most browsers refuse until the first click. */
export async function tryAutoplay() {
  const context = audio();
  if (!context) return false;
  if (context.state === "running") { if (!state.unlocked) set({ unlocked: true }); return true; }
  try { await Promise.race([context.resume(), new Promise(resolve => setTimeout(resolve, 250))]); } catch { /* blocked */ }
  const running = (context.state as AudioContextState) === "running";
  if (running) set({ unlocked: true });
  return running;
}

export function startScore({ force = false } = {}) {
  if (!state.enabled || !ctx || ctx.state !== "running" || score) return;
  try { if (!force && sessionStorage.getItem(SCORE_KEY)) return; sessionStorage.setItem(SCORE_KEY, "1"); } catch { /* storage blocked */ }
  const handle = playNoirScore(ctx);
  score = handle;
  set({ scorePlaying: true });
  handle.done.then(() => { if (score === handle) { score = undefined; set({ scorePlaying: false }); } });
}

export function stopScore(fade = 0.6) {
  if (!score) return;
  score.stop(fade);
  score = undefined;
  set({ scorePlaying: false });
}

export function setEnabled(enabled: boolean) {
  try { localStorage.setItem(PREF_KEY, enabled ? "on" : "off"); } catch { /* storage blocked */ }
  if (!enabled) stopScore();
  set({ enabled });
}

/* ------------------------------------------------------------------ */
/* Interface sounds: short, quiet and rate-limited                     */
/* ------------------------------------------------------------------ */
export type UiSound = "hover" | "click" | "section" | "toggle-on";
const lastPlayed: Partial<Record<UiSound, number>> = {};
const minGap: Record<UiSound, number> = { hover: 70, click: 40, section: 900, "toggle-on": 0 };

export function ui(kind: UiSound) {
  if (!state.enabled || !ctx || !uiBus || ctx.state !== "running") return;
  const now = performance.now();
  if (now - (lastPlayed[kind] ?? -1e9) < minGap[kind]) return;
  lastPlayed[kind] = now;
  const t = ctx.currentTime + 0.005;
  const tone = (freq: number, to: number, at: number, length: number, level: number, type: OscillatorType = "sine") => {
    const osc = ctx!.createOscillator(); osc.type = type;
    osc.frequency.setValueAtTime(freq, at); osc.frequency.exponentialRampToValueAtTime(to, at + length);
    const env = ctx!.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(level, at + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(env).connect(uiBus!); osc.start(at); osc.stop(at + length + 0.02);
  };
  const tick = (at: number, freq: number, length: number, level: number) => {
    const buffer = ctx!.createBuffer(1, Math.floor(ctx!.sampleRate * length), ctx!.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
    const source = ctx!.createBufferSource(); source.buffer = buffer;
    const filter = ctx!.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq; filter.Q.value = 1.4;
    const gain = ctx!.createGain(); gain.gain.value = level;
    source.connect(filter).connect(gain).connect(uiBus!); source.start(at);
  };
  switch (kind) {
    case "hover":   // light, glassy tick
      tick(t, 5200, 0.018, 0.35); tone(2600, 2100, t, 0.03, 0.035); break;
    case "click":   // switch-like click with a small body
      tick(t, 2300, 0.022, 0.9); tone(1100, 520, t, 0.07, 0.09, "triangle"); break;
    case "section": // soft radar blip and its quieter echo
      tone(1320, 1240, t, 0.22, 0.045); tone(1980, 1900, t + 0.16, 0.2, 0.018); break;
    case "toggle-on":
      tone(660, 660, t, 0.12, 0.07, "triangle"); tone(990, 990, t + 0.09, 0.18, 0.07, "triangle"); break;
  }
}
