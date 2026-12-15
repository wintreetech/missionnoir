import { creditRatesInput, creditRatesKey, defaultCreditRates } from "@/lib/credit-pricing";
import { database, databaseConfigured } from "./db";
import { SiteSetting } from "./models";

export async function creditRates() {
  if (!databaseConfigured()) return defaultCreditRates;
  await database();
  const setting = await SiteSetting.findOne({ key: creditRatesKey }).lean();
  return setting ? creditRatesInput.parse(JSON.parse(setting.value)) : defaultCreditRates;
}
