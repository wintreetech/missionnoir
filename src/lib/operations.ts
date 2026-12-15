import type { CatalogMission } from "./catalog";

export type OperationStatus = "Available" | "Locked" | "In progress" | "Completed";
export type CampaignOperation = CatalogMission & {
  code: string; sector: string; x: number; y: number; access: OperationStatus;
};

const sectors: Record<string, { code: string; sector: string; x: number; y: number; objectives: string[] }> = {
  "first-signal": { code: "OP-000", sector: "North Coast Relay", x: 23, y: 34,
    objectives: ["Decode the intercepted transmission.", "Recover the hidden direction from the field report.", "Identify the rendezvous point."] },
  "the-missing-agent": { code: "OP-001", sector: "Halcyon Docks", x: 32, y: 72,
    objectives: ["Identify the courier from the manifest.", "Decode Agent Wren’s field marker.", "Locate Wren’s fallback point."] },
  "the-stolen-cipher": { code: "OP-002", sector: "Meridian Archive", x: 66, y: 55,
    objectives: ["Reconstruct the archive inventory.", "Match the transfer ledger and the original seal.", "Recover the cipher disk."] },
  "blackout-protocol": { code: "OP-003", sector: "Highland Relay", x: 75, y: 25,
    objectives: ["Recover the missing telemetry.", "Reconstruct the simulator event sequence.", "Locate the matching recovery record."] },
  "the-glass-embassy": { code: "OP-004", sector: "Glass Quarter", x: 48, y: 33,
    objectives: ["Identify the witness on the guest roster.", "Decode the greenhouse marker.", "Locate the hidden deposition in the gallery."] },
  "the-midnight-dispatch": { code: "OP-005", sector: "Vesper Terminal", x: 51, y: 78,
    objectives: ["Find the night train on the platform board.", "Reconstruct the dispatch’s itinerary.", "Identify the compartment holding the record."] },
  "the-silent-observatory": { code: "OP-006", sector: "Rimeglass Ridge", x: 83, y: 76,
    objectives: ["Restore the missing observation interval.", "Decode the constellation label.", "Match the observation to its original dome and record."] },
};

export function operationBriefing(mission: Pick<CatalogMission, "slug">, index = 0) {
  return sectors[mission.slug] ?? {
    code: `OP-${mission.slug.slice(0, 6).toUpperCase()}`, sector: "Classified sector",
    x: 18 + (index * 23) % 65, y: 20 + (index * 19) % 60,
    objectives: ["Read the case briefing.", "Investigate the evidence.", "Resolve the case."],
  };
}
