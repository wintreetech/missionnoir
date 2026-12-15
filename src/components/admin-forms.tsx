"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { action } from "@/lib/browser-api";
import { creditCurrencies, type CreditRates } from "@/lib/credit-pricing";
import { Button } from "./ui/button";

export function CreditRatesForm({ rates }: { rates: CreditRates }) {
  const router = useRouter();
  const [result, setResult] = useState<{ note: string; error: boolean }>();
  const [busy, setBusy] = useState(false);
  return <form className="form content-panel" onSubmit={async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setResult(undefined);
    try {
      await action("admin-credit-rates", { USD: Number(form.get("USD")), EUR: Number(form.get("EUR")) });
      setResult({ note: "Points pricing saved.", error: false });
      router.refresh();
    } catch (error) {
      setResult({ note: error instanceof Error ? error.message : "Points pricing could not be saved.", error: true });
    } finally {
      setBusy(false);
    }
  }}>
    <div className="fields-grid">
      {creditCurrencies.map(currency => <label key={currency}>
        Points per {currency} <input name={currency} type="number" min={1} max={100} required defaultValue={rates[currency]} />
      </label>)}
    </div>
    {result && <p className={`notice ${result.error ? "error" : "success"}`} role={result.error ? "alert" : "status"}>{result.note}</p>}
    <div><Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save Points pricing"}</Button></div>
  </form>;
}

export function WalletAdjustment({ id }: { id: string }) {
  const router = useRouter();
  const adjustment = useRef<{ input: string; key: string } | null>(null);
  const [state, setState] = useState<{ note: string; error: boolean }>();
  const [busy, setBusy] = useState(false);
  return <form className="form content-panel" onSubmit={async event => {
    event.preventDefault();
    const target = event.currentTarget;
    const form = new FormData(target);
    const delta = Number(form.get("delta"));
    const reason = String(form.get("reason")).trim();
    if (!window.confirm(`Apply a ${delta} Points adjustment? This ledger entry is permanent.`)) return;
    const input = JSON.stringify([delta, reason]);
    if (adjustment.current?.input !== input) adjustment.current = { input, key: crypto.randomUUID() };
    setBusy(true);
    setState(undefined);
    try {
      await action("admin-wallet", { id, delta, reason, idempotencyKey: adjustment.current.key });
      target.reset();
      adjustment.current = null;
      router.refresh();
      setState({ note: "Adjustment entered in the ledger.", error: false });
    } catch (error) {
      setState({ note: error instanceof Error ? error.message : "Adjustment failed.", error: true });
    } finally { setBusy(false); }
  }}>
    <h3>Adjust Points</h3>
    <p className="muted small">Enter a positive number to add Points or a negative number to remove Points.</p>
    <label>Points change<input type="number" name="delta" required min={-1000000} max={1000000} /></label>
    <label>Reason<textarea name="reason" required minLength={8} maxLength={400} /></label>
    {state && <p role={state.error ? "alert" : "status"} className={`notice ${state.error ? "error" : "success"}`}>{state.note}</p>}
    <div><Button type="submit" disabled={busy}>{busy ? "Applying…" : "Apply adjustment"}</Button></div>
  </form>;
}
