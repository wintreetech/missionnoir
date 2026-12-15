import { type PublicStage, type PuzzleType, type Stage } from "@/lib/catalog";

function stage(
  title: string, type: PuzzleType, prompt: string, answer: string,
  { artifact, options = [], hints = [], evidence = [], aliases = [] }: Partial<PublicStage> & { aliases?: string[] } = {},
): Stage {
  return { title, type, prompt, artifact, options, hints, evidence, answers: [answer, ...aliases] };
}

export const tutorial = stage("Read the channel", "caesar",
  "Each letter was moved one place forward. Move each of the four letters back one place to decode the transmission.", "code",
  { artifact: "D P E F", hints: ["D becomes C. Apply the same rule to P, E, and F."] });

export const demoStages = [
  stage("Intercepted Transmission", "caesar",
    "Echo sent the rendezvous marker using a Caesar cipher. Move each letter three places backward in the alphabet. What word did Echo send?", "lighthouse",
    { artifact: "OLJKWKRXVH", hints: ["O goes back to L. Wrap around the alphabet when needed."],
      evidence: [{ label: "Echo’s radio log", detail: "Shift: +3 during transmission." }] }),
  stage("The Field Report", "evidence",
    "Find the compass direction concealed in the dock report. Read the first letter of each line from top to bottom.", "north",
    { artifact: "Night watch relieved at dusk.\nOuter gate latched.\nRadio batteries exchanged.\nTide gauge stable.\nHarbor flag lowered.",
      hints: ["The first letters of the first two lines spell NO."],
      evidence: [{ label: "Control’s annotation", detail: "Five lines. Read the initials." }] }),
  stage("The Rendezvous", "resolution",
    "Combine the landmark you decoded with the direction in the field report. Which rendezvous point matches both clues?", "North Lighthouse",
    { options: ["West Warehouse", "South Lighthouse", "North Lighthouse", "North Signal Tower"],
      hints: ["The landmark was LIGHTHOUSE. The field report gives NORTH."],
      evidence: [{ label: "Dock chart", detail: "Two lighthouses are marked, one each on the north and south shores." }] }),
];

export const premiumStages: Record<string, Stage[]> = {
  "the-missing-agent": [
    stage("Manifest Anomaly", "evidence", "Wren's courier uses the only berth marked both inbound and held. Which berth is it?", "Berth 14",
      { options: ["Berth 06", "Berth 14", "Berth 21"], artifact: "06 / OUTBOUND / HELD\n14 / INBOUND / HELD\n21 / INBOUND / CLEARED", hints: ["Match both labels on a single row."] }),
    stage("Wren’s Marker", "caesar", "The mark beneath the berth number is shifted two letters forward. Decode it.", "anchor",
      { artifact: "CPEJQT", hints: ["C becomes A."], evidence: [{ label: "Iris’s key", detail: "The dock alphabet uses standard A–Z with wraparound." }] }),
    stage("Courier Check", "dialogue", "Vale will answer a question that references Wren’s marker without naming Wren. Which line establishes contact?", "Is the anchor still down?",
      { options: ["Where is Wren?", "Is the anchor still down?", "Do you know Iris?"], hints: ["Use the last decoded word and avoid personal names."] }),
    stage("Dispatch Order", "sequence", "Put the dispatches in chronological order. Enter the three labels separated by commas.", "Lock, Signal, Transfer",
      { artifact: "Transfer / 02:19\nLock / 01:48\nSignal / 02:02", hints: ["Read the timestamps from earliest to latest."] }),
    stage("Wren’s Fallback", "resolution", "Pick the fallback point that matches both Berth 14 and Wren’s anchor marker.", "Anchor Room",
      { options: ["Crane Office", "Anchor Room", "Signal Loft"], hints: ["The correct room has the decoded marker."],
        evidence: [{ label: "Port directory", detail: "Berth 14: Anchor Room, Crane Office. Berth 21: Signal Loft." }] }),
  ],
  "the-stolen-cipher": [
    stage("Shelf Audit", "pattern", "The cabinet labels follow successive square numbers. Which label is missing?", "25",
      { artifact: "01 · 04 · 09 · 16 · __ · 36", hints: ["The missing label equals five squared."] }),
    stage("Broken Impression", "text", "The disk’s maker used the first letter of every line as a maker’s mark. Enter the four-letter mark.", "opal",
      { artifact: "Old metal holds heat.\nPolish reveals strokes.\nAfter rain the print darkens.\nLeave it beside the ledger.", hints: ["The mark starts with O."] }),
    stage("The Visitor Ledger", "logic", "The person who moved the disk entered after Noa but before Kite. Who was it?", "Sable",
      { options: ["Noa", "Sable", "Kite"], evidence: [{ label: "Entry times", detail: "Noa 09:06. Sable 09:11. Kite 09:17." }], hints: ["Only one entry falls between 09:06 and 09:17."] }),
    stage("Routing Slip", "caesar", "Decode the storage marker by shifting each letter backward one place.", "vault",
      { artifact: "WBVMU", hints: ["W becomes V."] }),
    stage("Compare the Seals", "evidence", "Which seal matches the maker’s mark and the missing cabinet number?", "OPAL-25",
      { options: ["OPAL-16", "ONYX-25", "OPAL-25"], hints: ["Combine OPAL with the square number from the audit."] }),
    stage("Recover the Disk", "resolution", "Choose the storage space that matches the routing marker and the correct seal.", "Vault Annex",
      { options: ["Ledger Room", "Vault Annex", "North Cabinet"], hints: ["Match both VAULT and OPAL-25."],
        evidence: [{ label: "Storage map", detail: "Ledger Room: OPAL-16. Vault Annex: OPAL-25. North Cabinet: ONYX-25." }] }),
  ],
  "blackout-protocol": [
    stage("Telemetry Gap", "pattern", "Each value is the previous value doubled plus one. Find the missing value.", "63",
      { artifact: "3 · 7 · 15 · 31 · __", hints: ["Double 31 and add 1."] }),
    stage("Packet Header", "caesar", "Move each letter four spaces back to read the test channel name.", "relay",
      { artifact: "VIPEC", hints: ["V becomes R. Wrap around when needed."] }),
    stage("Crosscheck Towers", "logic", "Tower A acknowledged before C. B acknowledged after C. Which tower acknowledged second?", "C",
      { options: ["A", "B", "C"], hints: ["Both constraints place C between A and B."] }),
    stage("Observer Transcript", "dialogue", "Which response preserves the exercise logs while you investigate?", "Copy the logs before restarting.",
      { options: ["Clear all logs.", "Copy the logs before restarting.", "Replace the logs with estimates."], hints: ["Choose the action that preserves the original evidence."] }),
    stage("Event Reconstruction", "sequence", "Order the recorded events by timestamp. Enter the event labels separated by commas.", "Test, Drop, Alert",
      { artifact: "Alert / 03:07:19\nTest / 03:06:50\nDrop / 03:07:04", hints: ["Compare minutes, then seconds."] }),
    stage("Simulator Record", "evidence", "Find the record matching the decoded channel and missing telemetry value.", "RELAY-63",
      { options: ["RELAY-31", "GRID-63", "RELAY-63"], hints: ["The channel is RELAY and the missing value is 63."] }),
    stage("Restore Contact", "resolution", "Which simulation recovery script starts with the second tower and uses the matching record?", "C / RELAY-63",
      { options: ["A / RELAY-63", "C / RELAY-63", "C / GRID-63"], hints: ["The second tower is C. Keep the channel and telemetry value together."] }),
  ],
  "the-glass-embassy": [
    stage("Reception Ledger", "evidence", "Linn says the witness arrived before 21:00 and carried a silver badge. Who fits both details?", "Arden",
      { artifact: "MIRA / SILVER / 21:04\nARDEN / SILVER / 20:48\nIVO / BRASS / 20:51",
        options: ["Mira", "Arden", "Ivo"], hints: ["Mira’s badge matches, but she arrived after 21:00."] }),
    stage("Greenhouse Note", "caesar", "Arden shifted each letter one step forward. Shift it back to read the exhibit marker.", "prism",
      { artifact: "QSJTN", hints: ["Q becomes P, and S becomes R."],
        evidence: [{ label: "Greenhouse memo", detail: "The decoded word is the inventory marker for the exhibit." }] }),
    stage("Exhibit Inventory", "logic", "Which gallery contains the prism exhibit in the inventory?", "Gallery 07",
      { artifact: "GALLERY 02 / MOSAIC\nGALLERY 05 / MIRROR\nGALLERY 07 / PRISM",
        options: ["Gallery 02", "Gallery 05", "Gallery 07"], hints: ["Follow the marker from the greenhouse note."] }),
    stage("Signed Deposition", "resolution", "Which signed deposition belongs to the witness and the gallery you identified?", "Arden / Gallery 07",
      { options: ["Mira / Gallery 07", "Arden / Gallery 05", "Arden / Gallery 07"],
        hints: ["Pair the name from the reception ledger with the gallery from the inventory."],
        evidence: [{ label: "Curator’s note", detail: "Each slip lists its signer followed by the gallery where it was filed." }] }),
  ],
  "the-midnight-dispatch": [
    stage("Last Departure", "evidence", "Find the platform for the Rookhaven train departing after midnight.", "Platform 04",
      { artifact: "02 / ROOKHAVEN / 23:42\n04 / ROOKHAVEN / 00:16\n06 / WESTMERE / 00:05",
        options: ["Platform 02", "Platform 04", "Platform 06"], hints: ["The train must satisfy the destination and time clues."] }),
    stage("Ticket Stubs", "sequence", "Sort the three events from earliest to latest. Enter their labels separated by commas.", "Board, Exchange, Depart",
      { artifact: "DEPART / 00:16\nEXCHANGE / 00:09\nBOARD / 00:03", hints: ["All three events are after midnight. Compare the minute values."] }),
    stage("Porter's Note", "text", "Read the first letter of each line from top to bottom to recover the dispatch marker.", "ember",
      { artifact: "Engine ready.\nMessages loaded.\nBlue carriage lit.\nEnvelope accounted for.\nReturn receipt filed.",
        hints: ["The first two lines give E and M."] }),
    stage("Compartment Labels", "logic", "The dispatch sits in the compartment with the recovered marker. Which compartment is it?", "Compartment 12",
      { artifact: "09 / ASH\n12 / EMBER\n15 / COAL", options: ["Compartment 09", "Compartment 12", "Compartment 15"],
        hints: ["Use the five-letter marker from the porter’s note."] }),
    stage("Final Manifest", "resolution", "Choose the manifest entry that matches the original platform and the dispatch’s compartment.", "04 / 12",
      { options: ["02 / 12", "04 / 09", "04 / 12"], hints: ["The platform comes first. The compartment comes second."],
        evidence: [{ label: "Manifest key", detail: "Each entry is written as PLATFORM / COMPARTMENT." }] }),
  ],
  "the-silent-observatory": [
    stage("Missing Interval", "pattern", "These interval values are consecutive squares. Find the missing number.", "36",
      { artifact: "4 · 9 · 16 · 25 · __ · 49", hints: ["The last value is seven squared. The missing value comes just before it."] }),
    stage("Constellation Cipher", "caesar", "Shift every letter three places backward, wrapping around A when necessary.", "lyra",
      { artifact: "OBUD", hints: ["O moves back to L. B wraps around to Y."] }),
    stage("Dome Handover", "logic", "Which dome observed after Dome 1 but before Dome 3?", "Dome 2",
      { options: ["Dome 1", "Dome 2", "Dome 3"], hints: ["Find the only timestamp between 22:54 and 23:12."],
        evidence: [{ label: "Dome schedule", detail: "Dome 1: 22:54. Dome 2: 23:06. Dome 3: 23:12." }] }),
    stage("Observation Sequence", "sequence", "Reconstruct the order of the observations. Enter the three labels separated by commas.", "Calibrate, Observe, Compare",
      { artifact: "COMPARE / 23:18\nOBSERVE / 23:06\nCALIBRATE / 22:57", hints: ["The action before 23:00 comes first."] }),
    stage("Reference Prints", "evidence", "Which print matches both the decoded constellation and the missing interval?", "LYRA-36",
      { options: ["LYRA-25", "VEGA-36", "LYRA-36"], hints: ["The constellation is LYRA. Use the squared value you recovered."] }),
    stage("Quinn’s Record", "resolution", "Select the original sky record using the matching print and the middle dome.", "Dome 2 / LYRA-36",
      { options: ["Dome 1 / LYRA-36", "Dome 2 / LYRA-25", "Dome 2 / LYRA-36"],
        hints: ["The middle dome is Dome 2. Keep the constellation and interval from the reference print together."],
        evidence: [{ label: "Sky record key", detail: "The record lists its recording dome before its print identifier." }] }),
  ],
};

export function publicStage(stage: PublicStage): PublicStage {
  return {
    title: stage.title, type: stage.type, prompt: stage.prompt, artifact: stage.artifact,
    options: stage.options, hints: stage.hints, evidence: stage.evidence,
  };
}

export function normalizeAnswer(value: string) {
  return value.normalize("NFKC").trim().toLowerCase()
    .replace(/\s*,\s*/g, ",").replace(/\s+/g, " ");
}

export function answerMatches(stage: Stage, answer: string) {
  const value = normalizeAnswer(answer);
  return stage.answers.some(answer => normalizeAnswer(answer) === value);
}
