"use client";
import { useEffect } from "react";

export function VisitTracker({ analytics }: { analytics: boolean }) {
  useEffect(() => {
    if (!analytics) return;
    try { if (sessionStorage.getItem("av-visit")) return; } catch { /* Storage is unavailable. */ }
    const controller = new AbortController();
    void fetch("/api/actions/visit", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", signal: controller.signal,
    }).then(response => { if (response.ok) sessionStorage.setItem("av-visit", "1"); }).catch(() => undefined);
    return () => controller.abort();
  }, [analytics]);
  return null;
}
