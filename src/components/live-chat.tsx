"use client";

import Link from "next/link";
import Script from "next/script";
import { MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";

const widgetUrl = "https://embed.tawk.to/6b1fcd646d6fad43eff758dc/1k9q3kkeg";
const position = { position: "br" as const, xOffset: 16, yOffset: 16 };

declare global {
  interface Window {
    Tawk_LoadStart?: Date;
    Tawk_API?: {
      customStyle?: { visibility: { desktop: typeof position; mobile: typeof position } };
      onLoad?: () => void;
      showWidget?: () => void;
      maximize?: () => void;
    };
  }
}

export function LiveChat() {
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "unavailable">("idle");

  useEffect(() => {
    if (status !== "loading") return;
    const timer = window.setTimeout(() => setStatus("unavailable"), 15000);
    return () => window.clearTimeout(timer);
  }, [status]);

  function openChat() {
    window.Tawk_LoadStart = new Date();
    window.Tawk_API = {
      ...window.Tawk_API,
      customStyle: { visibility: { desktop: position, mobile: position } },
      onLoad() {
        window.Tawk_API?.showWidget?.();
        window.Tawk_API?.maximize?.();
        setStatus("ready");
      },
    };
    setStatus("loading");
  }

  if (status === "ready") return null;

  return <div className="live-chat">
    {visible && <section id="live-chat-panel" className="live-chat-panel" aria-label="Live chat support">
      {status === "idle" && <>
        <p>Tawk.to provides live chat and uses cookies to run it.</p>
        <Button type="button" onClick={openChat}>Start chat</Button>
        <Link href="/contact">Contact form</Link>
      </>}
      {status === "loading" && <p role="status">Opening live chat…</p>}
      {status === "unavailable" && <p role="status">Chat could not connect. <Link href="/contact">Use the contact form</Link>.</p>}
    </section>}
    <Button className="live-chat-launcher" type="button" aria-expanded={visible}
      aria-controls={visible ? "live-chat-panel" : undefined} disabled={status === "loading"}
      onClick={() => setVisible(previous => !previous)}>
      <MessageCircle size={20} aria-hidden="true" /> Live chat
    </Button>
    {status === "loading" && <Script id="mission-noir-tawk" src={widgetUrl} strategy="afterInteractive"
      crossOrigin="anonymous" onError={() => setStatus("unavailable")} />}
  </div>;
}
