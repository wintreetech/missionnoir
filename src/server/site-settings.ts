import { existsSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { connection } from "next/server";
import { z } from "zod";
import { ranks } from "@/lib/catalog";
import { cardNetworkLabels, checkoutAvailable, gatewayConfig } from "@/lib/payments/transactworld/config";
import { database, databaseConfigured } from "./db";
import { SiteSetting } from "./models";

export const settingInput = z.object({
  announcement: z.string().trim().max(250),
  brandSubtitle: z.string().trim().max(46),
  supportEmail: z.union([z.literal(""), z.email()]),
});

export const siteSettings = cache(async () => {
  if (databaseConfigured()) await connection();
  const rows = databaseConfigured()
    ? await database().then(() => SiteSetting.find({ key: { $in: ["announcement", "brandSubtitle", "supportEmail", "rankLevels"] } }).lean())
    : [];
  const settings = new Map(rows.map(entry => [entry.key, entry.value]));
  const supportEmail = z.email().safeParse(settings.get("supportEmail") ?? process.env.SUPPORT_EMAIL?.trim());
  let levels = ranks;
  const rankLevels = settings.get("rankLevels");
  if (rankLevels) {
    try {
      const parsed = z.array(z.object({ name: z.string().min(1), xp: z.int().nonnegative() })).min(1).parse(JSON.parse(rankLevels));
      if (parsed[0].xp === 0 && parsed.every((rank, index) => index === 0 || rank.xp > parsed[index - 1].xp)) levels = parsed;
    } catch { /* Use the default rank thresholds. */ }
  }
  return {
    ranks: levels,
    announcement: settings.get("announcement") || "",
    brandSubtitle: settings.get("brandSubtitle") || "Secret Mission Club",
    supportEmail: supportEmail.success ? supportEmail.data : undefined,
  };
});

export function approvedPaymentMarks(config = gatewayConfig()) {
  if (config.environment !== "live" || config.mode !== "CC" || !checkoutAvailable(config)) return [];
  return (config.brands ?? [config.brand]).flatMap(brand => {
    const label = cardNetworkLabels[brand];
    if (!label) return [];
    const src = ["svg", "png"].map(ext => `/payment-marks/${label.toLowerCase()}.${ext}`)
      .find(path => existsSync(join(process.cwd(), "public", path.slice(1))));
    return src ? [{ label, src }] : [];
  });
}
