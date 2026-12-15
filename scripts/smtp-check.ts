import { accountMailTransport, smtpFailure } from "../src/server/smtp";

async function main() {
  const { transporter } = accountMailTransport();
  await transporter.verify();
  console.info("[Mission Noir SMTP] Connection and configured authentication check passed.");
}

main().catch(error => {
  console.error("[Mission Noir SMTP]", JSON.stringify({ operation: "verify-connection", ...smtpFailure(error, "smtp") }));
  process.exitCode = 1;
});
