"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Circle, Crosshair, DoorOpen, Flag, Radio, ShieldCheck, Volume2, VolumeX } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { type PublicStage } from "@/lib/catalog";
import { action } from "@/lib/browser-api";
import { Button, buttonVariants } from "./ui/button";

export type GameState = {
  complete: boolean; index: number; titles: string[]; stage: PublicStage | null;
  notes?: string; title?: string; briefing?: string; characters?: string[]; xp?: number; badge?: string; replay?: boolean;
};
type AnswerResult = { correct: boolean; changed: boolean; state: GameState };

function AnswerForm({ stage, onAnswer }: { stage: PublicStage; onAnswer: (value: string) => Promise<void> }) {
  const uid = useId();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  return <form className="form" onSubmit={async event => {
    event.preventDefault();
    setBusy(true);
    try { await onAnswer(value); } finally { setBusy(false); }
  }}>
    {stage.options.length ? <fieldset className="game-options">
      <legend className="sr-only">Choose an answer</legend>
      {stage.options.map(option => <label className="check" key={option}>
        <input name={uid} type="radio" value={option} checked={value === option} onChange={() => setValue(option)} required />{option}
      </label>)}
    </fieldset> : <label>{stage.type === "sequence" ? "Enter the sequence" : "Enter your answer"}
      <input autoComplete="off" spellCheck={false} required maxLength={180} value={value} onChange={event => setValue(event.target.value)} />
    </label>}
    <div><Button type="submit" disabled={busy || !value.trim()}><Crosshair size={17} /> {busy ? "Checking…" : "Submit answer"}</Button></div>
  </form>;
}

export function TutorialPuzzle({ stage }: { stage: PublicStage }) {
  const [feedback, setFeedback] = useState<{ text: string; error: boolean }>();
  return <div className="game-panel game-center">
    <p className="eyebrow">TRAINING EXERCISE</p><h2>{stage.title}</h2><p>{stage.prompt}</p>
    <pre className="game-artifact">{stage.artifact}</pre>
    {feedback && <p className={`notice ${feedback.error ? "error" : "success"}`} role="status">{feedback.text}</p>}
    <AnswerForm stage={stage} onAnswer={async value => {
      try {
        const result = await action<{ correct: boolean }>("tutorial-answer", { answer: value });
        setFeedback({ text: result.correct ? "Transmission decoded. You’re ready for your first mission." : "That transmission is still encrypted. Check the shift and try again.", error: !result.correct });
      } catch (error) {
        setFeedback({ text: error instanceof Error ? error.message : "Answer could not be checked.", error: true });
      }
    }} />
    {stage.hints.map(hint => <details key={hint}><summary>Reveal hint</summary><p>{hint}</p></details>)}
  </div>;
}

function Notes({ initial, slug }: { initial: string; slug?: string }) {
  const [message, setMessage] = useState("");
  const notesField = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(Promise.resolve());

  useEffect(() => {
    if (!slug && notesField.current) notesField.current.value = sessionStorage.getItem("av-demo-notes") ?? "";
    return () => {
      if (pending.current) clearTimeout(pending.current);
    };
  }, [slug]);

  function save(value: string) {
    if (pending.current) clearTimeout(pending.current);
    if (!slug) {
      sessionStorage.setItem("av-demo-notes", value);
      setMessage("Notes saved.");
      return;
    }
    // Serialize autosaves so a slower earlier request cannot overwrite newer notes.
    request.current = request.current.then(async () => {
      try {
        await action("mission-notes", { slug, notes: value });
        if (notesField.current?.value === value) setMessage("Notes saved.");
      } catch {
        setMessage("Autosave failed. Use Save notes to retry.");
      }
    });
  }

  return <div className="game-panel">
    <label className="form-field">Field notes<textarea ref={notesField} maxLength={5000} rows={4} defaultValue={initial} onChange={event => {
      const value = event.target.value;
      if (pending.current) clearTimeout(pending.current);
      setMessage("");
      if (slug) pending.current = setTimeout(() => save(value), 600);
      else save(value);
    }} /></label>
    {slug && <Button type="button" variant="ghost" onClick={() => save(notesField.current?.value ?? "")}>Save notes</Button>}
    {message && <p className="small muted" role="status">{message}</p>}
  </div>;
}

function tone(correct: boolean) {
  try {
    const audio = new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = correct ? 520 : 160;
    gain.gain.setValueAtTime(0.055, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.16);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.onended = () => { void audio.close(); };
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.17);
  } catch { /* Sound is an optional enhancement. */ }
}

export function MissionGame({ initial, slug, briefing, characters, objectives = [], soundEnabled = false, reducedMotion = false }: {
  initial: GameState; slug?: string; briefing?: string; characters?: string[]; objectives?: string[];
  soundEnabled?: boolean; reducedMotion?: boolean;
}) {
  const [state, setState] = useState(initial);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean }>();
  const [panel, setPanel] = useState("Puzzle");
  const [sound, setSound] = useState(soundEnabled);
  const stage = state.stage;
  const demo = !slug;
  useEffect(() => { if (demo) void action("demo-start", {}).catch(() => undefined); }, [demo]);

  return <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
    <div className="toolbar game-toolbar">
      <div><span className="eyebrow">{state.replay ? "OPERATION REPLAY" : state.complete ? "CASE CLOSED" : `STAGE ${state.index + 1} / ${state.titles.length}`}</span>
        <progress className="game-progress" aria-label="Mission progress" value={state.index} max={state.titles.length} /></div>
      <div className="actions-row">
        <Button type="button" variant="ghost" aria-pressed={sound} onClick={() => setSound(!sound)}>
          {sound ? <Volume2 size={17} /> : <VolumeX size={17} />} Sound {sound ? "on" : "off"}
        </Button>
        <Link href={demo ? "/operations/first-signal" : "/hq/operations"} className={buttonVariants({ variant: "outline" })}><DoorOpen size={17} /> Exit operation</Link>
      </div>
    </div>
    <div className="game-tabs segmented" aria-label="Mission panels">{["Puzzle", "Stages", "Evidence"].map(label =>
      <Button key={label} variant="ghost" type="button" aria-pressed={panel === label} onClick={() => setPanel(label)}>{label}</Button>)}</div>
    <div className="game-layout">
      <aside className="game-panel" data-mobile={panel === "Stages"}>
        {objectives.length > 0 && <><h3>Objectives</h3><ul className="game-objectives muted small">{objectives.map(goal => <li key={goal}>{goal}</li>)}</ul></>}
        <h3>Mission stages</h3>
        <ol className="stage-list">{state.titles.map((title, index) => <li key={`${index}-${title}`}
          className={index < state.index ? "solved" : ""} aria-current={index === state.index ? "step" : undefined}>
          {index < state.index ? <CheckCircle2 size={15} /> : index === state.index ? <Radio size={15} /> : <Circle size={15} />}
          {title}
        </li>)}</ol>
      </aside>
      <section className="game-panel game-center" data-mobile={panel === "Puzzle"} aria-label="Mission puzzle">
        {state.complete ? <div className="game-complete">
          <ShieldCheck size={48} /><h2>Mission complete</h2>
          <p>{demo ? "You recovered the rendezvous point and closed your first case." : state.replay
            ? "Replay complete. Your original achievement remains in your agent record."
            : `+${state.xp} XP. Achievement earned · ${state.badge}.`}</p>
          <div className="actions-row">
            <Link href={demo ? "/signup" : "/hq/operations"} className={buttonVariants()}>{demo ? "Create my agent account" : "Return to mission archive"}</Link>
            <Button type="button" variant="outline" onClick={async () => {
              try {
                const result = await action<{ state: GameState }>(demo ? "demo-reset" : "mission-replay", { slug });
                setState(result.state);
                setFeedback(undefined);
              } catch (error) {
                setFeedback({ text: error instanceof Error ? error.message : "The operation could not restart.", error: true });
              }
            }}>{demo ? "Replay demo" : "Replay operation"}</Button>
          </div>
        </div> : stage && <motion.div key={state.index} initial={{ opacity: .55, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .18 }}>
          <p className="eyebrow">Stage {state.index + 1} of {state.titles.length}</p>
          <h2>{stage.title}</h2><p>{stage.prompt}</p>
          {stage.artifact && <pre className="game-artifact">{stage.artifact}</pre>}
          <div className={stage.artifact ? "" : "mt-4"}>
            <AnswerForm stage={stage} onAnswer={async answer => {
              try {
                const result = await action<AnswerResult>(demo ? "demo-answer" : "mission-answer", { slug, index: state.index, answer, replay: state.replay });
                if (sound && !result.changed) tone(result.correct);
                setState(result.state);
                setFeedback(result.correct ? { text: "Correct. Stage saved.", error: false } : result.changed
                  ? { text: "Progress refreshed. Continue with the current stage.", error: false }
                  : { text: "That answer doesn’t match the evidence. Try again.", error: true });
              } catch (error) {
                setFeedback({ text: error instanceof Error ? error.message : "Answer could not be checked.", error: true });
              }
            }} />
          </div>
        </motion.div>}
        {feedback && <p className={`notice ${feedback.error ? "error" : "success"} mt-4`} role="status">{feedback.text}</p>}
        {(briefing || state.briefing) && <details><summary><Flag size={14} className="inline mr-1" /> Mission briefing</summary>
          <p>{briefing || state.briefing}</p>
          {(characters || state.characters)?.map(character => <p key={character}>{character}</p>)}
        </details>}
      </section>
      <aside className="game-aside" data-mobile={panel === "Evidence"}>
        <div className="game-panel"><h3>Evidence &amp; hints</h3>
          {stage?.evidence.map(item => <details key={item.label}><summary>{item.label}</summary><p>{item.detail}</p></details>)}
          {stage?.hints.map((hint, index) => <details key={hint}><summary>Reveal hint {index + 1}</summary><p>{hint}</p></details>)}
          {!stage?.evidence.length && !stage?.hints.length && <p className="small muted">No evidence files for this stage.</p>}
        </div>
        <Notes slug={slug} initial={initial.notes || ""} />
      </aside>
    </div>
  </MotionConfig>;
}
