import { describe, expect, it } from "vitest";
import { smtpFailure, smtpSettings } from "@/server/smtp";

describe("Account SMTP settings", () => {
  const env = {
    NODE_ENV: "production",
    SMTP_URL: "smtps://support%40missionnoir.test:fixture%40%23%25@missionnoir.test:465",
    EMAIL_FROM: "Mission Noir",
  } as const;

  it("uses TLS on port 465 and repairs a display-name-only sender using the mailbox", () => {
    expect(smtpSettings(env)).toMatchObject({
      from: { name: "Mission Noir", address: "support@missionnoir.test" },
      transport: {
        host: "missionnoir.test", port: 465, secure: true, requireTLS: false,
        tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
        auth: { user: "support@missionnoir.test", pass: "fixture@#%" },
      },
    });
    expect(smtpSettings({ ...env, SMTP_URL: env.SMTP_URL.replace("smtps:", "smtp:") }).transport.secure).toBe(true);
  });

  it("keeps a valid explicit sender and requires STARTTLS on submission port 587", () => {
    expect(smtpSettings({
      ...env, SMTP_URL: "smtp://service:fixture@mail.example.test:587", EMAIL_FROM: "Mission Noir <support@example.test>",
    })).toMatchObject({
      from: { name: "Mission Noir", address: "support@example.test" },
      transport: { secure: false, requireTLS: true },
    });
  });

  it("reports invalid options and senders without exposing the URL", () => {
    for (const [overrides, code] of [
      [{ SMTP_URL: env.SMTP_URL + "?logger=true" }, "SMTP_URL_INVALID"],
      [{ SMTP_URL: "smtps://support%40missionnoir.test:bad%ZZ@missionnoir.test:465" }, "SMTP_AUTH_ENCODING_INVALID"],
      [{ SMTP_URL: "smtps://missionnoir.test:465" }, "SMTP_AUTH_MISSING"],
      [{ EMAIL_FROM: "Mission Noir <invalid>" }, "EMAIL_FROM_INVALID"],
    ] as const) {
      expect(() => smtpSettings({ ...env, ...overrides })).toThrow(code);
    }
  });

  it("only records recognized codes, commands and numeric SMTP replies", () => {
    const error = Object.assign(new Error("secret supplied by server"), {
      code: "EAUTH", command: "AUTH PLAIN", response: "535 credentials with secrets",
      responseCode: 535, originalCode: "secret",
    });
    expect(smtpFailure(error, "smtp")).toEqual({
      stage: "authentication", code: "EAUTH", command: "AUTH PLAIN", responseCode: 535,
    });
    expect(smtpFailure(Object.assign(new Error(), {
      code: "ESOCKET", originalCode: "ERR_TLS_CERT_ALTNAME_INVALID", command: "CONN",
    }), "smtp")).toMatchObject({ stage: "tls", code: "ESOCKET", command: "CONN" });
    expect(smtpFailure(Object.assign(new Error(), {
      code: "bad-value", command: "AUTH PLAIN secret", responseCode: "secret",
    }), "smtp")).toEqual({ stage: "smtp", code: "UNKNOWN" });
  });
});
