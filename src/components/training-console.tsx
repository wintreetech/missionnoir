"use client";
import Link from "next/link";
import { CheckCircle2, Circle, FileSearch, Radio, ShieldCheck, Terminal } from "lucide-react";
import { useState } from "react";
import { action } from "@/lib/browser-api";
import { type TrainingProgress, trainingModules } from "@/lib/training";
import { Button, buttonVariants } from "@/components/ui/button";

const prompts = [
  "Control has intercepted a practice transmission. Find the callsign and combine it with the evidence file’s relay number to report in.",
  "An evidence technician archived the relay log. Open the file to inspect the original routing label.",
  "The sender shifted every letter forward one place. Decode the five-letter callsign by shifting each letter back one place.",
  "Combine the decoded callsign with the two-digit relay number. Enter them as CALLSIGN-00.",
];

export function TrainingConsole({ initial }: { initial: TrainingProgress }) {
  const [progress, setProgress] = useState(initial);
  const [answer, setAnswer] = useState("");
  const [opened, setOpened] = useState(initial.step >= 2);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean }>();
  const [busy, setBusy] = useState(false);

  async function advance(gesture: "briefing" | "evidence" | "answer" | "skip" | "reset") {
    if (busy) return;
    setBusy(true);
    try {
      const data = await action<{ correct: boolean; progress: TrainingProgress; changed: boolean }>("training-step", { step: progress.step, gesture, answer });
      setProgress(data.progress);
      if (data.correct || data.changed) setAnswer("");
      if (gesture === "reset") { setFeedback(undefined); setOpened(false); }
      else if (data.changed) setFeedback({ text: "Training state synchronized.", error: false });
      else if (data.correct) setFeedback({ text: gesture === "skip" ? "Module skipped." : "Module verified.", error: false });
      else setFeedback({ text: "That answer doesn’t match the transmission. Check the briefing and try again.", error: true });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "Training action failed.", error: true });
    } finally { setBusy(false); }
  }

  return <div className="training-grid">
    <aside className="game-panel">
      <h2>Training modules</h2>
      <progress className="game-progress" value={progress.step === 4 ? 5 : progress.step} max={5} aria-label="Training progress" />
      <ol className="stage-list">{trainingModules.map((title, i) => <li key={title} className={i < progress.step || progress.step === 4 ? "solved" : ""}
        aria-current={progress.step === i ? "step" : undefined}>
        {i < progress.step || progress.step === 4 ? <CheckCircle2 size={15} /> : <Circle size={15} />}{title}
      </li>)}</ol>
    </aside>
    <section className="game-panel game-center">
      <div key={progress.step} className="training-animate">
        <p className="eyebrow"><Terminal size={16} className="inline mr-2" /> Module {progress.step + 1} of 5</p>
        <h2>{trainingModules[progress.step]}</h2>
        {progress.step < 4 ? <p>{prompts[progress.step]}</p> : <>
          <p><ShieldCheck size={24} className="inline accent mr-2" /> Initiation complete. {progress.skipped > 0
            ? `You skipped ${progress.skipped} module${progress.skipped === 1 ? "" : "s"}.` : "Your full training report was accepted."}</p>
          <div className="actions-row training-actions">
            <Link href="/demo" className={buttonVariants()}>Start Operation First Signal</Link>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void advance("reset")}>Restart training</Button>
          </div>
        </>}
        {progress.step === 0 && <div className="training-actions"><Button type="button" disabled={busy} onClick={() => void advance("briefing")}><Radio size={16} /> Acknowledge briefing</Button></div>}
        {progress.step >= 1 && progress.step < 4 && <div className="training-log">
          <button type="button" className="text-link" aria-expanded={opened} onClick={() => setOpened(!opened)}><FileSearch size={17} /> {opened ? "Close relay log" : "Open relay log"}</button>
          {opened && <p>Recovered routing label · Relay 04 · Training Channel</p>}
        </div>}
        {progress.step === 1 && opened && <Button type="button" disabled={busy} onClick={() => void advance("evidence")}>Mark evidence inspected</Button>}
        {progress.step >= 2 && progress.step < 4 && <>
          <pre className="game-artifact">P S C J U</pre>
          <form className="form" onSubmit={event => { event.preventDefault(); void advance("answer"); }}>
            <label>{progress.step === 2 ? "Decoded callsign" : "Final access code"}<input autoComplete="off" spellCheck={false} required maxLength={120}
              value={answer} onChange={event => setAnswer(event.target.value)} /></label>
            <div><Button type="submit" disabled={busy || !answer.trim()}>Submit solution</Button></div>
          </form>
        </>}
      </div>
      {feedback && <p className={`notice mt-4 ${feedback.error ? "error" : "success"}`} role="status">{feedback.text}</p>}
      {progress.step < 4 && <Button className="training-actions" type="button" variant="ghost" disabled={busy} onClick={() => void advance("skip")}>Skip module</Button>}
    </section>
  </div>;
}
