import nodemailer from "nodemailer";
import { z } from "zod";

const emailAddress = z.email();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

class MailConfigurationError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export function smtpSettings(env = process.env) {
  const value = env.SMTP_URL?.trim();
  if (!value) throw new MailConfigurationError("SMTP_URL_MISSING");
  const url = URL.parse(value);
  if (!url || !["smtp:", "smtps:"].includes(url.protocol) || !url.hostname ||
      (url.pathname && url.pathname !== "/") || url.search || url.hash) {
    throw new MailConfigurationError("SMTP_URL_INVALID");
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  const local = localHosts.has(host);
  const port = url.port ? Number(url.port) : url.protocol === "smtps:" ? 465 : 587;
  if (port < 1) throw new MailConfigurationError("SMTP_URL_INVALID");
  const secure = url.protocol === "smtps:" || port === 465;
  let user: string;
  let pass: string;
  try {
    user = decodeURIComponent(url.username);
    pass = decodeURIComponent(url.password);
  } catch {
    throw new MailConfigurationError("SMTP_AUTH_ENCODING_INVALID");
  }
  if ((!local || user || pass) && (!user || !pass)) {
    throw new MailConfigurationError("SMTP_AUTH_MISSING");
  }

  const sender = env.EMAIL_FROM?.trim() || "Mission Noir";
  const namedAddress = /^([^<>\r\n]*)<([^<>\r\n]+)>$/.exec(sender);
  const address = namedAddress ? namedAddress[2].trim() : emailAddress.safeParse(sender).success ? sender : user;
  const name = namedAddress ? namedAddress[1].trim() : address === sender ? "" : sender;
  if (!emailAddress.safeParse(address).success || /[\r\n<>]/.test(name) ||
      (!namedAddress && name && /[@,;]/.test(name))) {
    throw new MailConfigurationError("EMAIL_FROM_INVALID");
  }

  return {
    from: { name, address },
    transport: {
      host, port, secure, requireTLS: !secure && (!local || Boolean(user)),
      auth: user ? { user, pass } : undefined,
      tls: { minVersion: "TLSv1.2" as const, rejectUnauthorized: true },
      dnsTimeout: 5000, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
      disableFileAccess: true, disableUrlAccess: true,
    },
  };
}

export function accountMailTransport() {
  const { from, transport } = smtpSettings();
  return { from, transporter: nodemailer.createTransport(transport) };
}

const smtpCodes = new Set([
  "EAUTH", "ECONNECTION", "ECONNREFUSED", "ECONNRESET", "EDNS", "EENVELOPE", "EHOSTUNREACH", "EMESSAGE",
  "ENETUNREACH", "ENOTFOUND", "EAI_AGAIN", "EPROTOCOL", "ESOCKET", "ETIMEDOUT", "ETLS",
  "ERR_TLS_CERT_ALTNAME_INVALID", "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
]);
const commandStages: Readonly<Record<string, string>> = {
  CONN: "connect", CONNECT: "connect", GREETING: "greeting", EHLO: "greeting", HELO: "greeting", STARTTLS: "tls",
  AUTH: "authentication", "AUTH LOGIN": "authentication", "AUTH PLAIN": "authentication",
  "AUTH CRAM-MD5": "authentication", "AUTH XOAUTH2": "authentication",
  "MAIL FROM": "sender", "RCPT TO": "recipient", DATA: "message", "DATA END": "message",
};
const timeoutStages: Readonly<Record<string, string>> = {
  CONNECT_TIMEOUT: "connect", GREETING_TIMEOUT: "greeting", SOCKET_TIMEOUT: "session", DNS_TIMEOUT: "dns",
};

export function smtpFailure(error: unknown, phase: "configuration" | "prepare-message" | "smtp") {
  if (error instanceof MailConfigurationError) {
    return { stage: "configuration", code: error.code };
  }
  const details = (error instanceof Error ? error : {}) as {
    code?: unknown; originalCode?: unknown; command?: unknown; responseCode?: unknown; timeoutType?: unknown;
  };
  const code = typeof details.code === "string" && smtpCodes.has(details.code) ? details.code : "UNKNOWN";
  const originalCode = typeof details.originalCode === "string" && smtpCodes.has(details.originalCode) ? details.originalCode : undefined;
  const reportedCommand = typeof details.command === "string" ? details.command.toUpperCase() : "";
  const command = Object.hasOwn(commandStages, reportedCommand) ? reportedCommand : undefined;
  const timeout = typeof details.timeoutType === "string" && Object.hasOwn(timeoutStages, details.timeoutType)
    ? details.timeoutType : undefined;
  const { responseCode: reply } = details;
  const responseCode = typeof reply === "number" && Number.isInteger(reply) && reply >= 100 && reply <= 599 ? reply : undefined;
  const connectionCode = originalCode ?? code;
  const stage = code === "EAUTH" ? "authentication"
    : ["EDNS", "ENOTFOUND", "EAI_AGAIN"].includes(connectionCode) ? "dns"
    : code === "ETLS" || /(?:TLS|CERT)/.test(connectionCode) ? "tls"
    : timeout ? timeoutStages[timeout]
    : command ? commandStages[command]
    : phase;
  return { stage, code, originalCode, command, responseCode, timeout };
}
