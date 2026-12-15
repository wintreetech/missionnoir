import { permanentRedirect } from "next/navigation";

export default function LegacyCreditsPage() {
  permanentRedirect("/points");
}
