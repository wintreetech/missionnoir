import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/chakra-petch/600.css";
import "@fontsource/chakra-petch/700.css";
import "./globals.css";
import "./nexus.css";
import "./cinematic.css";
import "./credit-store.css";
import "./cookie-notice.css";
import "./live-chat.css";
import { currentAgent } from "@/auth";
import { Footer, Header } from "@/components/chrome";
import { CinematicEffects } from "@/components/cinematic";
import { SoundSystem } from "@/components/sound-system";
import { Tour } from "@/components/tour";
import { CookieNotice } from "@/components/cookie-notice";
import { LiveChat } from "@/components/live-chat";
import { AgentProfile, Wallet } from "@/server/models";
import { cookieChoice } from "@/server/cookie-consent";
import { siteSettings } from "@/server/site-settings";

export const metadata: Metadata = {
  title: { default: "Mission Noir — Secret Mission Club", template: "%s | Mission Noir" },
  description: "Enter a world of classified operations, encrypted intelligence, and fictional mysteries.",
  icons: { icon: "/mark.svg" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, settings, consent] = await Promise.all([currentAgent(), siteSettings(), cookieChoice()]);
  const [profile, wallet] = user ? await Promise.all([
    AgentProfile.findOne({ userId: user._id }).lean(), Wallet.findOne({ userId: user._id }).lean(),
  ]) : [null, null];
  const account = user ? { codename: profile?.codename || "Recruit", avatar: profile?.avatar, balance: Math.max(0, wallet?.balance ?? 0) } : undefined;

  return <html lang="en"><body id="site-top" data-reduced-motion={profile?.reducedMotion || undefined}>
    <a className="skip-link" href="#main">Skip to content</a>
    <Header account={account} />
    <main id="main">{children}</main>
    <Footer subtitle={settings.brandSubtitle} supportEmail={settings.supportEmail} />
    <Tour authenticated={Boolean(user)} preference={profile?.tourPreference} />
    <CookieNotice initialChoice={consent} />
    <LiveChat />
    <CinematicEffects />
    <SoundSystem />
  </body></html>;
}
