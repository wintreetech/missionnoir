export const puzzleTypes = [
  "choice", "text", "caesar", "pattern", "evidence", "logic", "dialogue", "sequence", "resolution",
] as const;

export type PuzzleType = typeof puzzleTypes[number];
export type Evidence = { label: string; detail: string };
export type PublicStage = {
  title: string; type: PuzzleType; prompt: string; artifact?: string;
  options: string[]; hints: string[]; evidence: Evidence[];
};
export type Stage = PublicStage & { answers: string[] };
export const missionArtwork = {
  missing: "Shipyard", cipher: "Archive", blackout: "Relay tower", hero: "City skyline",
  embassy: "Glass embassy", dispatch: "Night train", observatory: "Mountain observatory",
} as const;
export type MissionImage = keyof typeof missionArtwork;
export const missionImages = Object.keys(missionArtwork) as MissionImage[];

export type Mission = {
  slug: string; title: string; description: string; briefing: string; characters: string[];
  difficulty: "Beginner" | "Intermediate" | "Advanced"; credits: number; xp: number;
  badge: string; minutes: number; image: MissionImage;
  status: "draft" | "published" | "archived";
};
export type CatalogMission = Mission & { stageCount: number };
export type CreditPackage = {
  slug: string; name: string; currency: "USD" | "EUR"; amountMinor: number; credits: number; active: boolean;
};

export const demoMission: CatalogMission = {
  slug: "first-signal", title: "Operation First Signal", description: "A broken transmission is your first assignment. Follow the signal before it goes dark.",
  briefing: "At 02:13, a training relay received a message on a dead frequency. Your handler has recovered three fragments. Decode the first, examine the field report, and identify the rendezvous.",
  characters: ["Control — your handler", "Echo — the field radio operator"],
  difficulty: "Beginner", credits: 0, xp: 0, badge: "First Signal", minutes: 10, image: "hero", status: "published", stageCount: 3,
};

export const missionCatalog: CatalogMission[] = [
  { slug: "the-missing-agent", title: "The Missing Agent", description: "A field operative has gone dark. Follow the trail before their identity is erased.",
    briefing: "Agent Wren missed two check-ins at the Halcyon docks. Courier Vale recovered a manifest, a field photograph and a dropped entry card. Identify Wren's fallback point before the morning shift clears the port.",
    characters: ["Wren — missing field operative", "Vale — port courier", "Iris — operations handler"],
    difficulty: "Beginner", credits: 20, xp: 200, badge: "Field Tracker", minutes: 25, image: "missing", status: "published", stageCount: 5 },
  { slug: "the-stolen-cipher", title: "The Stolen Cipher", description: "A cipher disk has vanished from a sealed archive. Every clue changes who you can trust.",
    briefing: "The Meridian archive's cipher disk went missing during a scheduled inventory. Archivist Noa recovered a maintenance ledger and a partial impression. Reconstruct the transfer and retrieve the disk before the archive reopens.",
    characters: ["Noa — senior archivist", "Sable — catalog technician", "Kite — independent auditor"],
    difficulty: "Intermediate", credits: 40, xp: 400, badge: "Cipher Specialist", minutes: 40, image: "cipher", status: "published", stageCount: 6 },
  { slug: "blackout-protocol", title: "Blackout Protocol", description: "The city's emergency network is silent. Reconstruct the sequence and find the source.",
    briefing: "A fictional relay simulator has lost contact with the city's three towers. Analyst Sol must reconstruct the simulated event log and bring the training network back online in the correct order.",
    characters: ["Sol — relay analyst", "Juno — network observer", "Rook — night supervisor"],
    difficulty: "Advanced", credits: 60, xp: 600, badge: "Signal Restorer", minutes: 55, image: "blackout", status: "published", stageCount: 7 },
  { slug: "the-glass-embassy", title: "The Glass Embassy", description: "A witness left a deposition among the exhibits. Find it before the gallery doors close.",
    briefing: "Archivist Linn received word that a witness left a signed deposition inside the glass embassy. A guest roster, a greenhouse note, and the gallery inventory are all that remain. Connect them and identify where the witness placed the record.",
    characters: ["Linn — embassy archivist", "Arden — a guest with a silver badge", "Ivo — gallery attendant"],
    difficulty: "Beginner", credits: 25, xp: 220, badge: "Prism Reader", minutes: 20, image: "embassy", status: "published", stageCount: 4 },
  { slug: "the-midnight-dispatch", title: "The Midnight Dispatch", description: "A sealed dispatch vanished on the night train. Reconstruct its journey across the station.",
    briefing: "The last train from Vesper Terminal left with a dispatch marked for recovery. Station keeper Rue saved the platform board, a bundle of receipts, and a porter’s note. Trace the dispatch before the train reaches its next stop.",
    characters: ["Rue — station keeper", "Aster — overnight conductor", "Fen — the porter"],
    difficulty: "Intermediate", credits: 45, xp: 420, badge: "Night Courier", minutes: 35, image: "dispatch", status: "published", stageCount: 5 },
  { slug: "the-silent-observatory", title: "The Silent Observatory", description: "Three sky records disagree. Work out which one holds the astronomer’s last message.",
    briefing: "At the Rimeglass Observatory, astronomer Quinn left a coded sky record before the exhibits went dark. Three teaching domes logged similar signals that night. Reconstruct the observation and identify Quinn’s original record.",
    characters: ["Quinn — the astronomer", "Sana — observatory curator", "Morrow — night-shift recorder"],
    difficulty: "Advanced", credits: 65, xp: 620, badge: "Star Archivist", minutes: 50, image: "observatory", status: "published", stageCount: 6 },
];

export const creditPackages: CreditPackage[] = (["USD", "EUR"] as const).flatMap(currency =>
  [
    { slug: "starter", name: "Starter", amountMinor: 99, credits: 100 },
    { slug: "agent", name: "Agent", amountMinor: 249, credits: 260 },
    { slug: "elite", name: "Elite", amountMinor: 499, credits: 550 },
  ].map(entry => ({ ...entry, currency, active: true })),
);

export const ranks = [
  { name: "Recruit", xp: 0 },
  { name: "Field Agent", xp: 200 },
  { name: "Specialist", xp: 600 },
  { name: "Director", xp: 1200 },
];

export function rankFor(xp: number, levels = ranks) {
  return [...levels].reverse().find(rank => xp >= rank.xp)?.name ?? "Recruit";
}

export function money(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amountMinor / 100);
}
