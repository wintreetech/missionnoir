import { isIP } from "node:net";
import { assert } from "@/server/errors";

const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];
const cardBrandCodes = new Map([["VISAS", "VISA"], ["MASTERCARD", "MC"]]);
export const cardNetworkLabels: Readonly<Record<string, string>> = { VISA: "Visa", MC: "Mastercard" };
const knownHosts = new Map([
  ["sandbox.transactworld.com", { name: "TransactWorld", environment: "sandbox" }],
  ["secure.transactworld.com", { name: "TransactWorld", environment: "live" }],
  ["sandbox.gozappay.com", { name: "GoZapPay", environment: "sandbox" }],
  ["secure.gozappay.com", { name: "GoZapPay", environment: "live" }],
]);

export type GatewayConfig = {
  environment: "sandbox" | "live"; checkoutUrl: string; apiOrigin: string; memberId: string; workingKey: string;
  terminalId?: string;
  authToken: string; toType: string; language: string; brand: string; mode: string;
  brands?: string[];
  redirectBase: string; notificationBase: string; currencies: string[];
};

export function gatewayConfig(): GatewayConfig {
  const environment = gatewayEnvironment();
  const api = (process.env.PUBLIC_API_URL || process.env.NEXTAUTH_URL || process.env.AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
  const brand = (process.env.PAYMENT_BRAND ?? (environment === "sandbox" ? "VISA" : "")).trim().toUpperCase();
  const brands = process.env.PAYMENT_BRANDS?.split(",").map(value => value.trim().toUpperCase()).filter(Boolean) ?? [];
  const configuredBrands = [...new Set(brands.map(value => cardBrandCodes.get(value) ?? value))];
  const defaultBrand = cardBrandCodes.get(brand) ?? brand;
  const mode = (process.env.PAYMENT_MODE || "CC").trim().toUpperCase();
  return {
    environment, ...gatewayUrls(environment),
    memberId: process.env.MEMBER_ID?.trim() || "", workingKey: process.env.WORKING_KEY || "",
    terminalId: process.env.TERMINAL_ID?.trim() || undefined,
    authToken: process.env.TW_AUTH_TOKEN?.trim() || "", toType: process.env.TO_TYPE || "Transactworld",
    language: process.env.LANGUAGE || "ENG", mode: mode === "1" ? "CC" : mode,
    brand: configuredBrands.length && !configuredBrands.includes(defaultBrand) ? configuredBrands[0] : defaultBrand,
    brands: configuredBrands.length ? configuredBrands : undefined,
    redirectBase: process.env.MERCHANT_REDIRECT_URL || `${api}/api/payments/transactworld/return/`,
    notificationBase: process.env.NOTIFICATION_URL || `${api}/api/payments/forward/`,
    currencies: (process.env.TW_SUPPORTED_CURRENCIES ?? (environment === "sandbox" ? "USD,EUR" : ""))
      .split(",").map(entry => entry.trim().toUpperCase()).filter(Boolean),
  };
}

function gatewayEnvironment(): GatewayConfig["environment"] {
  return process.env.TW_ENVIRONMENT === "live" ? "live" : "sandbox";
}

function providerUrl(value: string | undefined, environment: GatewayConfig["environment"]) {
  const url = URL.parse(value?.trim() || "");
  if (!url) return null;
  const host = url.hostname.replace(/\.$/, "");
  if (url.protocol !== "https:" || url.username || url.password || url.hash ||
    !host.includes(".") || host.endsWith(".localhost") || isIP(host)) return null;

  const provider = knownHosts.get(host);
  if (provider && provider.environment !== environment) return null;
  url.hostname = host;
  return url;
}

function gatewayUrls(environment: GatewayConfig["environment"]) {
  if (environment !== gatewayEnvironment()) return { checkoutUrl: "", apiOrigin: "" };
  const prefix = environment === "live" ? "HOSTED_LIVE_" : "HOSTED_SANDBOX_";
  const singleCheckout = process.env.HOSTED_CHECKOUT_URL;
  const configuredCheckout = singleCheckout ?? process.env[`${prefix}CHECKOUT_URL`];
  const configuredApi = (process.env.HOSTED_API_ORIGIN ?? process.env[`${prefix}API_ORIGIN`])?.trim();
  const legacy = providerUrl(process.env.TW_GATEWAY_ORIGIN, environment);
  const legacyOrigin = legacy && !legacy.search && ["", "/transaction/Checkout"].includes(legacy.pathname.replace(/\/$/, ""))
    ? legacy.origin : "";

  const checkout = providerUrl(configuredCheckout, environment);
  const api = providerUrl(configuredApi, environment);
  const checkoutUrl = configuredCheckout === undefined && legacyOrigin
    ? `${legacyOrigin}/transaction/Checkout` : checkout?.href || "";
  const inferredApiOrigin = singleCheckout === undefined && legacyOrigin ? legacyOrigin : checkout?.origin || "";
  const apiOrigin = configuredApi ? (api?.pathname === "/" && !api.search ? api.origin : "") : inferredApiOrigin;
  return { checkoutUrl, apiOrigin };
}

export function approvedGatewayOrigin(config: Pick<GatewayConfig, "environment" | "apiOrigin">) {
  return Boolean(config.apiOrigin) && config.apiOrigin === gatewayUrls(config.environment).apiOrigin;
}

export function approvedCheckoutUrl(config: Pick<GatewayConfig, "environment" | "checkoutUrl">) {
  return Boolean(config.checkoutUrl) && config.checkoutUrl === gatewayUrls(config.environment).checkoutUrl;
}

export function gatewayName(config: Pick<GatewayConfig, "checkoutUrl" | "apiOrigin">) {
  const host = URL.parse(config.checkoutUrl || config.apiOrigin)?.hostname || "";
  return knownHosts.get(host)?.name ?? "Hosted payment gateway";
}

export function localCheckoutPreviewUrl() {
  if (process.env.NODE_ENV !== "development") return undefined;
  const site = URL.parse(process.env.NEXTAUTH_URL || process.env.AUTH_URL || "http://localhost:3000");
  if (!site || !loopbackHosts.includes(site.hostname)) return undefined;

  const configured = process.env.HOSTED_CHECKOUT_URL?.trim();
  const checkout = URL.parse(configured || "");
  if (checkout?.protocol === "https:" && !checkout.username && !checkout.password) return configured;
}

export function callbackUrl(base: string, reference: string, config: GatewayConfig) {
  const url = new URL(base.endsWith("/") ? base : base + "/");
  assert(!url.username && !url.password && !url.search && !url.hash, 503, "Invalid gateway callback address.");
  const local = loopbackHosts.includes(url.hostname);
  const localAllowed = config.environment === "sandbox" && process.env.NODE_ENV !== "production" &&
    process.env.TW_ALLOW_LOCAL_CHECKOUT === "true" && local;
  const publicHttps = !local && url.protocol === "https:" && url.hostname.includes(".") &&
    !url.hostname.endsWith(".localhost") && !/^127\.|^0\./.test(url.hostname);
  assert(publicHttps || (localAllowed && ["http:", "https:"].includes(url.protocol)), 503, "Configure a public HTTPS payment callback address.");
  return url.href + encodeURIComponent(reference);
}

export function gatewayVerificationReady(config = gatewayConfig()) {
  return Boolean(config.memberId && config.workingKey) && approvedGatewayOrigin(config);
}

export function gatewayReady(config = gatewayConfig()) {
  if (!gatewayVerificationReady(config) || !approvedCheckoutUrl(config) ||
    !config.currencies.length || !config.currencies.every(currency => ["USD", "EUR"].includes(currency)) ||
    (config.mode !== "CC" || !(config.brands ?? [config.brand]).every(brand => Object.hasOwn(cardNetworkLabels, brand)))) return false;
  try {
    callbackUrl(config.redirectBase, "readiness", config);
    callbackUrl(config.notificationBase, "readiness", config);
    return true;
  } catch {
    return false;
  }
}

function approvedLiveCardBrands() {
  return new Set(process.env.APPROVED_CARD_NETWORKS?.toUpperCase().split(",").map(entry => {
    const label = entry.trim();
    return cardBrandCodes.get(label) ?? label;
  }));
}

export function checkoutAvailable(config = gatewayConfig()) {
  const approvedBrands = approvedLiveCardBrands();
  const approved = process.env.TW_LIVE_APPROVED ?? process.env.AGENTVAULT_TRANSACTWORLD_LIVE_APPROVED;
  return process.env.PAYMENTS_ENABLED === "true" && gatewayReady(config) &&
    (config.environment !== "live" || (approved === "true" && Boolean(process.env.TRUSTED_CLIENT_IP_HEADER?.trim()) &&
      (config.brands ?? [config.brand]).every(brand => approvedBrands.has(brand))));
}
