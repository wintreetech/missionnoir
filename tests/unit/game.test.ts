import { describe, expect, it } from "vitest";
import { creditPackages, missionCatalog, rankFor } from "@/lib/catalog";
import { answerMatches, demoStages, premiumStages, publicStage, tutorial } from "@/server/mission-content";
import { missionInput } from "@/server/missions";

function decode(text: string, shift: number) {
  return text.replace(/[A-Z]/g, letter => String.fromCharCode(65 + (letter.charCodeAt(0) - 65 - shift + 26) % 26));
}

describe("mission puzzles", () => {
  it("includes the tutorial and all three sequential demo solutions", () => {
    expect(answerMatches(tutorial, "code")).toBe(true);
    expect(decode(demoStages[0].artifact!, 3)).toBe("LIGHTHOUSE");
    expect(demoStages[1].artifact?.split("\n").map(line => line[0]).join("")).toBe("NORTH");
    expect(demoStages.map(stage => stage.answers[0])).toEqual(["lighthouse", "north", "North Lighthouse"]);
  });
  it("publishes solvable original stages with hints and private answer fields", () => {
    const knownSolutions = [
      ["Berth 14", decode("CPEJQT", 2), "Is the anchor still down?", "Lock, Signal, Transfer", "Anchor Room"],
      ["25", "opal", "Sable", decode("WBVMU", 1), "OPAL-25", "Vault Annex"],
      ["63", decode("VIPEC", 4), "C", "Copy the logs before restarting.", "Test, Drop, Alert", "RELAY-63", "C / RELAY-63"],
      ["Arden", decode("QSJTN", 1), "Gallery 07", "Arden / Gallery 07"],
      ["Platform 04", "Board, Exchange, Depart", "ember", "Compartment 12", "04 / 12"],
      ["36", decode("OBUD", 3), "Dome 2", "Calibrate, Observe, Compare", "LYRA-36", "Dome 2 / LYRA-36"],
    ];
    missionCatalog.forEach((mission, index) => {
      const stages = premiumStages[mission.slug];
      expect(stages).toHaveLength(mission.stageCount);
      expect(missionInput.safeParse({ ...mission, stages }).success).toBe(true);
      stages.forEach((stage, stageIndex) => {
        expect(stage.hints.length).toBeGreaterThan(0);
        expect(answerMatches(stage, knownSolutions[index][stageIndex])).toBe(true);
        expect(answerMatches(stage, "deliberately incorrect")).toBe(false);
        expect(publicStage(stage)).not.toHaveProperty("answers");
      });
    });
  });
  it("normalizes case and sequence spacing while preserving order", () => {
    const stage = premiumStages["blackout-protocol"][4];
    expect(answerMatches(stage, "  TEST , drop ,  alert ")).toBe(true);
    expect(answerMatches(stage, "alert, test, drop")).toBe(false);
  });
  it("uses two supported package currencies and the intended rank thresholds", () => {
    expect(creditPackages.map(row => row.currency)).toEqual(["USD", "USD", "USD", "EUR", "EUR", "EUR"]);
    expect(creditPackages.map(row => row.amountMinor)).toEqual([99, 249, 499, 99, 249, 499]);
    expect([0, 200, 600, 1200].map(xp => rankFor(xp))).toEqual(["Recruit", "Field Agent", "Specialist", "Director"]);
  });
});