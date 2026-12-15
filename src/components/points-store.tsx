"use client";

import Link from "next/link";
import { Coins, CreditCard, ShieldCheck } from "lucide-react";
import { useId, useRef, useState, type CSSProperties } from "react";
import { money } from "@/lib/catalog";
import { post } from "@/lib/browser-api";
import {
  creditAmountIncrement, creditAmountPresets, creditCurrencies, creditsForAmount,
  initialCreditAmount, maximumCreditAmount, minimumCreditAmount,
  type CreditCurrency, type CreditRates,
} from "@/lib/credit-pricing";
import { Button, buttonVariants } from "./ui/button";

type Hosted = { forwardUrl: string; paymentData: Record<string, string> };
const currencyNames = { USD: "USD · US dollar", EUR: "EUR · Euro" };
const formatPoints = new Intl.NumberFormat("en-US");

function amountForPoints(points: number, currency: CreditCurrency, rates: CreditRates) {
  const pointsPerStep = creditsForAmount(creditAmountIncrement, currency, rates);
  const amount = Math.round(points / pointsPerStep) * creditAmountIncrement;
  return Math.min(maximumCreditAmount, Math.max(minimumCreditAmount, amount));
}

export function PointsStore({ rates, supported, user, verified, enabled, previewEnabled, cardNetworks, defaultCardBrand }: {
  rates: CreditRates; supported: string[]; user: boolean; verified: boolean; enabled: boolean; previewEnabled?: boolean;
  cardNetworks: { code: string; name: string }[]; defaultCardBrand: string;
}) {
  const fieldId = useId();
  const [currency, setCurrency] = useState<CreditCurrency>(supported.includes("USD") || !supported.includes("EUR") ? "USD" : "EUR");
  const [amountMinor, setAmountMinor] = useState(initialCreditAmount);
  const [selectedBrand, setSelectedBrand] = useState(defaultCardBrand);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ quote: string; key: string } | null>(null);
  const submitting = useRef(false);
  const points = creditsForAmount(amountMinor, currency, rates);
  const minimumPoints = creditsForAmount(minimumCreditAmount, currency, rates);
  const maximumPoints = creditsForAmount(maximumCreditAmount, currency, rates);
  const pointsPerStep = creditsForAmount(creditAmountIncrement, currency, rates);
  const price = money(amountMinor, currency);
  const available = enabled && supported.includes(currency);
  const preview = !available && Boolean(previewEnabled);
  const checkoutStatus = available ? "Hosted checkout" : preview ? "Local checkout preview"
    : enabled ? `Purchases unavailable in ${currency}` : "Purchases unavailable";
  const fill = (amountMinor - minimumCreditAmount) / (maximumCreditAmount - minimumCreditAmount) * 100;

  async function checkout() {
    if ((!available && !preview) || !user || !verified || (available && !terms) || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      let hosted: Hosted;
      if (preview) {
        hosted = await post<Hosted>("/api/payments/preview", { amountMinor, currency });
      } else {
        const cardBrand = cardNetworks.length > 1 ? selectedBrand : undefined;
        const quote = `${currency}:${amountMinor}:${points}:${cardBrand ?? ""}`;
        if (attempt.current?.quote !== quote) attempt.current = { quote, key: crypto.randomUUID() };
        hosted = await post<Hosted>("/api/payments/create-order", {
          amountMinor, currency, quotedCredits: points, idempotencyKey: attempt.current.key, terms, cardBrand,
        });
      }
      const form = document.createElement("form");
      form.action = hosted.forwardUrl;
      form.method = "POST";
      for (const [name, value] of Object.entries(hosted.paymentData)) {
        const field = document.createElement("input");
        field.type = "hidden";
        field.name = name;
        field.value = value;
        form.appendChild(field);
      }
      document.body.append(form);
      form.submit();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Checkout could not be started.");
      submitting.current = false;
      setBusy(false);
    }
  }

  function changeAmount(amount: number) {
    setAmountMinor(amount);
    setTerms(false);
    setError("");
  }

  return <form className="points-selector" aria-label="Purchase Points" onSubmit={event => { event.preventDefault(); void checkout(); }}>
    <header className="points-selector-header">
      <h2>Choose your Points</h2>
      <span className="points-provider"><ShieldCheck size={16} aria-hidden="true" /> {checkoutStatus}</span>
    </header>
    <section className="points-quote" aria-label="Purchase summary" aria-live="polite" aria-atomic="true">
      <div>
        <span>Points selected</span>
        <strong className="points-count"><Coins size={26} aria-hidden="true" /> {formatPoints.format(points)}</strong>
      </div>
      <div>
        <span>Total to pay</span>
        <strong>{price} <small>{currency}</small></strong>
      </div>
    </section>
    <div className="points-slider">
      <label htmlFor={`${fieldId}-points`}>Points to purchase</label>
      <input id={`${fieldId}-points`} type="range" min={minimumPoints} max={maximumPoints}
        step={pointsPerStep} value={points} disabled={busy} aria-valuetext={`${formatPoints.format(points)} Points`}
        style={{ "--points-fill": `${fill}%` } as CSSProperties}
        onChange={event => changeAmount(amountForPoints(event.target.valueAsNumber, currency, rates))} />
      <div className="points-bounds" aria-hidden="true">
        <span>{formatPoints.format(minimumPoints)} Points</span><span>{formatPoints.format(maximumPoints)} Points</span>
      </div>
    </div>
    <div className="points-presets" aria-label="Quick Points selections" role="group">
      {creditAmountPresets.map(amount => <button key={amount} type="button" aria-pressed={amount === amountMinor}
        disabled={busy} onClick={() => changeAmount(amount)}>{formatPoints.format(creditsForAmount(amount, currency, rates))} Points</button>)}
    </div>
    <div className="points-currency">
      <label htmlFor={`${fieldId}-currency`}>Payment currency</label>
      <select id={`${fieldId}-currency`} value={currency} disabled={busy} onChange={event => {
        const nextCurrency = event.target.value as CreditCurrency;
        setCurrency(nextCurrency);
        changeAmount(amountForPoints(points, nextCurrency, rates));
      }}>
        {creditCurrencies.map(code => <option key={code} value={code}>{currencyNames[code]}</option>)}
      </select>
    </div>
    <p className="form-foot">Use Points to unlock Mission Noir digital experiences. Points stay in your account and cannot be transferred or exchanged for money or other cash equivalents.</p>
    <div className="actions-row">
      <Link href="/points-policy">Points Purchase Policy</Link>
      <Link href="/refunds">Refund and Cancellation Policy</Link>
      <Link href="/contact">Customer support</Link>
    </div>
    {available && user && verified && cardNetworks.length > 1 && <div className="points-currency">
      <label htmlFor={`${fieldId}-brand`}>Card network</label>
      <select id={`${fieldId}-brand`} value={selectedBrand} disabled={busy} onChange={event => setSelectedBrand(event.target.value)}>
        {cardNetworks.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
      </select>
    </div>}
    {available && user && verified && <label className="check points-terms">
      <input required type="checkbox" checked={terms} disabled={busy} onChange={event => setTerms(event.target.checked)} />
      <span>I agree to the <Link href="/points-policy">Points Purchase Policy</Link> and <Link href="/refunds">Refund and Cancellation Policy</Link>.</span>
    </label>}
    {error && <p role="alert" className="notice error">{error}</p>}
    {(available || preview) && <div className="points-checkout">
      {!user ? <Link href="/login?next=/hq/points" className={buttonVariants()}>{preview ? "Sign in to open checkout" : "Sign in to purchase"}</Link>
        : !verified ? <Link href="/hq/settings" className={buttonVariants()}>{preview ? "Verify email to open checkout" : "Verify email to purchase"}</Link>
          : <Button type="submit" disabled={busy || (available && !terms)}>
            <CreditCard size={16} aria-hidden="true" />
            {busy ? "Opening checkout…" : `Pay ${price} ${currency}`}
          </Button>}
    </div>}
  </form>;
}
