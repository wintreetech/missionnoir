import { CookieSettingsButton } from "@/components/cookie-notice";
import { DocumentPage } from "@/components/document-page";

export const metadata = { title: "Cookie policy" };

const sections = [
  ["Essential cookies and storage", [
    "- NextAuth session, CSRF and return URL cookies keep you signed in, protect sign-in requests and return you to the requested page. The session can last up to seven days. The CSRF and return URL cookies last for the browser session.",
    "- av-demo and av-training save guest mission and training progress for up to seven days. Demo notes in av-demo-notes last for the browser tab session.",
    "- mn-cookie-choice saves your cookie preference for up to 180 days.",
    "- mn-sound and agentvault:tour-v1 remember your sound and tour preferences in local storage until you clear site data. mn-score-played keeps the opening score from replaying during the tab session.",
  ]],
  ["Optional analytics", [
    "If you choose Allow analytics, we use av-guest for up to seven days to count visits and demo activity with a random identifier. av-visit records whether this browser tab has already counted a visit. These are first-party measurements.",
  ]],
  ["Optional live chat", [
    "If you start a live chat, Tawk.to uses cookies and browser storage to keep your chat connected. Depending on your chat preferences, it may also store a random visitor identifier for up to six months.",
  ]],
  ["Changing your choice", [
    "Open Cookie settings to change your decision at any time. Choosing Essential only stops optional analytics and removes the analytics identifier from your browser. You can also clear stored preferences and game progress through your browser's site settings.",
  ]],
] as const;

export default function Page() {
  return <>
    <DocumentPage tag="LEGAL · COOKIES" title="Cookie policy"
      intro="How Mission Noir uses cookies and browser storage." sections={sections} />
    <div className="wrap"><CookieSettingsButton /> · <a href="https://help.tawk.to/article/what-are-tawkto-cookies-and-what-do-they-do">Tawk.to cookie details</a></div>
  </>;
}
