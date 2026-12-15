"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const steps = [
  ["Choose a mission", "Open the case archive to compare difficulties, estimated times, and prices in Points. Operation First Signal is open to every recruit."],
  ["Read the classified briefing", "Review the assignment and the characters involved. You can reopen the briefing from inside the mission."],
  ["Investigate evidence", "Open the evidence files alongside the puzzle. Record names, times, and other clues in Field notes."],
  ["Decode messages", "Use the instructions in the prompt to interpret the transmission. The training exercise on this page uses a one-letter shift."],
  ["Solve each puzzle", "Enter an answer or select an option. If an answer doesn’t fit, investigate again or open a hint."],
  ["Complete the stages", "A correct answer unlocks the next stage. The final stage asks you to connect the clues and resolve the case."],
  ["Earn XP and badges", "A completed premium case adds XP and awards its badge to your agent record."],
  ["Unlock another case", "Visit the Points store or use your existing balance to unlock a specific mission at its displayed price in Points."],
];

export function TrainingSteps() {
  const [index, setIndex] = useState(0);
  return <div className="stack">
    <ol className="training-steps">{steps.map(([title, detail], position) => <li key={title}>
      <Button className="training-step" type="button" variant="ghost" aria-expanded={position === index}
        aria-controls={`training-step-${position}`} onClick={() => setIndex(position)}>
        <span className="monospaced small">{position + 1}</span> {title}
      </Button>
      <p id={`training-step-${position}`} hidden={index !== position}>{detail}</p>
    </li>)}</ol>
    <div className="actions-row">
      <Button variant="outline" type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous step</Button>
      <Button variant="outline" type="button" disabled={index === steps.length - 1} onClick={() => setIndex(index + 1)}>Next step</Button>
    </div>
  </div>;
}
