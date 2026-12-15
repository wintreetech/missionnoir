"use client";

import Link from "next/link";
import { ArrowRight, Coins, CreditCard, ShieldCheck } from "lucide-react";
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
const symbol = { USD: "$", EUR: "€" };

export function CreditStore({ rates, supported, user, verified, enabled, previewEnabled, cardNetworks, defaultCardBrand }: {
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
  const credits = creditsForAmount(amountMinor, currency, rates);
  const price = money(amountMinor, currency);
  const available = enabled && supported.includes(currency);
  const preview = !available && Boolean(previewEnabled);
  const checkoutStatus = available ? "Hosted checkout" : preview ? "Local checkout preview"
    : enabled ? `Purchases unavailable in ${currency}` : "Purchases unavailable";
  const fill = (amountMinor - minimumCreditAmount) / (maximumCreditAmount - minimumCreditAmount) * 100;
  const formattedCredits = credits.toLocaleString("en-US");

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
        const quote = `${currency}:${amountMinor}:${credits}:${cardBrand ?? ""}`;
        if (attempt.current?.quote !== quote) attempt.current = { quote, key: crypto.randomUUID() };
        hosted = await post<Hosted>("/api/payments/create-order", {
          amountMinor, currency, quotedCredits: credits, idempotencyKey: attempt.current.key, terms, cardBrand,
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

  return <form className="credit-selector" aria-label="Purchase Points" onSubmit={event => { event.preventDefault(); void checkout(); }}>
    <header className="credit-selector-header">
      <h2>Choose your Points</h2>
      <span className="credit-provider"><ShieldCheck size={16} aria-hidden="true" /> {checkoutStatus}</span>
    </header>
    <div className="credit-currency">
      <label htmlFor={`${fieldId}-currency`}>Payment currency</label>
      <select id={`${fieldId}-currency`} value={currency} disabled={busy} onChange={event => {
        setCurrency(event.target.value as CreditCurrency);
        setTerms(false);
        setError("");
      }}>
        {creditCurrencies.map(code => <option key={code} value={code}>{currencyNames[code]}</option>)}
      </select>
    </div>
    <div className="credit-quote">
      <div><span>You choose</span><strong>{price} <small>{currency}</small></strong></div>
      <ArrowRight className="credit-quote-arrow" size={23} aria-hidden="true" />
      <div aria-live="polite" aria-atomic="true">
        <span>You receive</span><strong className="credit-count"><Coins size={26} aria-hidden="true" /> {formattedCredits}</strong>
        <span>Points</span>
      </div>
    </div>
    <div className="credit-slider">
      <label htmlFor={`${fieldId}-amount`}>Purchase amount</label>
      <input id={`${fieldId}-amount`} type="range" min={minimumCreditAmount} max={maximumCreditAmount}
        step={creditAmountIncrement} value={amountMinor} disabled={busy} aria-valuetext={`${price} ${currency}`}
        style={{ "--credit-fill": `${fill}%` } as CSSProperties} onChange={event => changeAmount(event.target.valueAsNumber)} />
      <div className="credit-bounds" aria-hidden="true"><span>{money(minimumCreditAmount, currency)}</span><span>{money(maximumCreditAmount, currency)}</span></div>
    </div>
    <div className="credit-presets" aria-label="Quick amounts" role="group">
      {creditAmountPresets.map(amount => <button key={amount} type="button" aria-pressed={amount === amountMinor}
        disabled={busy} onClick={() => changeAmount(amount)}>{symbol[currency]}{amount / 100}</button>)}
    </div>
    <p className="credit-rate">{rates[currency]} Points per {money(100, currency)} {currency}</p>
    <p className="form-foot">Use Points to unlock Mission Noir digital experiences. Points stay in your account and cannot be transferred or exchanged for money or other cash equivalents.</p>
    <div className="actions-row">
      <Link href="/points-policy">Points Purchase Policy</Link>
      <Link href="/refunds">Refund and Cancellation Policy</Link>
      <Link href="/contact">Customer support</Link>
    </div>
    {available && user && verified && cardNetworks.length > 1 && <div className="credit-currency">
      <label htmlFor={`${fieldId}-brand`}>Card network</label>
      <select id={`${fieldId}-brand`} value={selectedBrand} disabled={busy} onChange={event => setSelectedBrand(event.target.value)}>
        {cardNetworks.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
      </select>
    </div>}
    {available && user && verified && <label className="check credit-terms">
      <input required type="checkbox" checked={terms} disabled={busy} onChange={event => setTerms(event.target.checked)} />
      <span>I agree to the <Link href="/points-policy">Points Purchase Policy</Link> and <Link href="/refunds">Refund and Cancellation Policy</Link>.</span>
    </label>}
    {error && <p role="alert" className="notice error">{error}</p>}
    {(available || preview) && <div className="credit-checkout">
      {!user ? <Link href="/login?next=/hq/wallet" className={buttonVariants()}>{preview ? "Sign in to open checkout" : "Sign in to purchase"}</Link>
        : !verified ? <Link href="/hq/settings" className={buttonVariants()}>{preview ? "Verify email to open checkout" : "Verify email to purchase"}</Link>
          : <Button type="submit" disabled={busy || (available && !terms)}>
            <CreditCard size={16} aria-hidden="true" />
            {busy ? "Opening checkout…" : `Pay ${price} ${currency}`}
          </Button>}
    </div>}
  </form>;
}
