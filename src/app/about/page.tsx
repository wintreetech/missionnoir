import { DocumentPage } from "@/components/document-page";
export const metadata = { title: "About Mission Noir" };
const content = {
  "tag": "OPERATOR INFORMATION",
  "title": "About Mission Noir",
  "intro": "Mission Noir is the Secret Mission Club for interactive spy fiction. Each operation begins with an intelligence briefing and ends when you connect the evidence.",
  "sections": [
    [
      "The game",
      "Play original detective and secret-agent operations, decipher intercepted messages, and resolve fictional mysteries at your own pace. Agent Initiation Protocol and Operation First Signal are free to guests."
    ],
    [
      "Points and rewards",
      "Premium operations have fixed prices in Points. Missions award cosmetic badges and experience points. Points apply only to digital entertainment inside Mission Noir."
    ]
  ]
} as const;
export default function Page() { return <DocumentPage {...content} />; }