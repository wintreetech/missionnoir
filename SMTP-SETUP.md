# Mission Noir SMTP setup

## Namecheap settings

Set these values in the Node.js app's environment or in its private `.env.local` beside `server.js`.

```dotenv
SMTP_URL=smtps://support%40missionnoir.com:YOUR_URL_ENCODED_MAILBOX_PASSWORD@missionnoir.com:465
EMAIL_FROM="Mission Noir <support@missionnoir.com>"
NEXTAUTH_URL=https://missionnoir.com
```

Replace the placeholder with the URL-encoded cPanel mailbox password. In cPanel's Environment variables fields, enter the value of `EMAIL_FROM` without quotation marks. `SUPPORT_EMAIL` controls the public support contact. Save and restart the Node.js app to load the updated settings. [Namecheap mail configuration](https://www.namecheap.com/support/knowledgebase/article.aspx/9142/2186/general-configuration-for-mail-clients-and-mobile-devices/) ? [Namecheap Node.js app settings](https://www.namecheap.com/support/knowledgebase/article/10047/2182/how-to-work-with-the-setup-nodejs-app-plugin/)

Port 465 uses implicit TLS with certificate verification. The username and password come from `SMTP_URL`. A sender configured with a display name only uses the authenticated mailbox address. The previous mail code produced an empty SMTP envelope sender when given only the name. That configuration defect was reproduced locally. The generic logs from the previous deployment cannot identify any additional live failure after the sender field was changed.

## Check the connection

In cPanel Terminal, run the Node.js environment activation command shown under **Setup Node.js App**. Run this command from the extracted application folder:

```sh
node --env-file-if-exists=.env.local runtime/maintenance/smtp-check.cjs
```

The check calls Nodemailer's `transporter.verify()` to test connection and configured authentication. It does not send a message. If your host's app-panel variables are only available to the web process, supply the same values to the check with a private `.env.local` or use the hidden prompt below from Bash. Paste the full encoded SMTP URL at the prompt.

```bash
read -r -s -p 'SMTP URL (hidden): ' mission_noir_smtp
printf '\n'
SMTP_URL="$mission_noir_smtp" EMAIL_FROM='Mission Noir <support@missionnoir.com>' node runtime/maintenance/smtp-check.cjs
unset mission_noir_smtp
```

A failed check prints a safe JSON line in the terminal. Signup and resend failures print the same fields in the app's `stderr.log`. The logger uses allowlisted SMTP codes and commands, a connection stage, and a numeric server reply when available. It omits SMTP response text, message addresses and bodies, credentials, and verification and reset tokens. [Nodemailer SMTP verification](https://nodemailer.com/smtp) ? [Nodemailer errors](https://nodemailer.com/errors)

| Diagnostic | Where to look |
| --- | --- |
| `configuration` | Check that the values are available to the app. A malformed or improperly encoded URL is reported separately from missing credentials. |
| `dns`, `connect`, `greeting`, or `tls` | Check the SMTP hostname, outbound reachability from the hosting account, and the certificate. |
| `authentication` | SMTP reached the login step. The numeric reply distinguishes temporary and permanent rejection. |
| `sender`, `recipient`, or `message` | The server reached message submission. Check `EMAIL_FROM`, the recipient, and the hosting mail logs. |
| `prepare-message` | The application could not prepare the account message or store its one-time verification or reset token. |

After the connection check passes, use **Account settings ? Email ? Send verification link** on an unverified account and check the recipient in **cPanel ? Email ? Track Delivery**. To test password recovery, use an account you control and request a reset. The web form gives a generic response regardless of account eligibility or mail delivery. [cPanel Track Delivery](https://docs.cpanel.net/cpanel/email/track-delivery/)

For local development, configure a test SMTP inbox with `SMTP_URL` and `EMAIL_FROM`. Verification links and reset tokens are excluded from logs in every environment.
