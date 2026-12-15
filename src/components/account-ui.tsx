import { AgentAvatar } from "@/components/avatar";
import { rankFor } from "@/lib/catalog";
import { siteSettings } from "@/server/site-settings";

export async function IdentityCard({ codename, xp, identifier, avatar }: { codename: string; xp: number; identifier: string; avatar?: string }) {
  const { ranks } = await siteSettings();
  return <article className="identity-card">
    <div className="identity-emblem"><AgentAvatar avatar={avatar} size={72} /></div>
    <div><p className="eyebrow">AGENT IDENTITY CARD</p><h2>{codename}</h2></div>
    <div className="identity-data"><span>{rankFor(xp, ranks)} · {xp.toLocaleString()} XP</span><span>AV-{identifier.toUpperCase()}</span></div>
  </article>;
}

export function DataTable({ columns, rows }: { columns: string[]; rows: React.ReactNode[][] }) {
  if (!rows.length) return <p className="empty-state">No records yet.</p>;
  return <div className="data-table-wrap"><table className="data-table">
    <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
    <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function timeLabel(date: Date) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(date) + " UTC";
}
