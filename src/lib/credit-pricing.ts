import { z } from "zod";

export const creditCurrencies = ["USD", "EUR"] as const;
export type CreditCurrency = (typeof creditCurrencies)[number];

const rate = z.int().min(1).max(100);
export const creditRatesInput = z.object({ USD: rate, EUR: rate });
export type CreditRates = z.infer<typeof creditRatesInput>;

export const defaultCreditRates: CreditRates = { USD: 5, EUR: 5 };
export const creditRatesKey = "creditRates";
export const minimumCreditAmount = 500;
export const maximumCreditAmount = 50000;
export const creditAmountIncrement = 500;
export const initialCreditAmount = 2500;
export const creditAmountPresets = [500, 1000, 2500, 5000, 10000, 25000, 50000];

export const creditAmountInput = z.int().min(minimumCreditAmount).max(maximumCreditAmount).multipleOf(creditAmountIncrement);

export function creditsForAmount(amountMinor: number, currency: CreditCurrency, rates: CreditRates) {
  return amountMinor / 100 * rates[currency];
}
