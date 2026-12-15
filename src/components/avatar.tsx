import { AudioLines, ScanFace, Waypoints } from "lucide-react";
import type { Avatar } from "@/lib/identity";

const icons = { signal: AudioLines, specter: ScanFace, vector: Waypoints };
export function AgentAvatar({ avatar = "signal", size = 26 }: { avatar?: string; size?: number }) {
  const Icon = icons[avatar as Avatar] ?? icons.signal;
  return <span className="agent-avatar" aria-hidden="true"><Icon size={size} strokeWidth={1.4} /></span>;
}
