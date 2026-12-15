# Deploy Mission Noir on Namecheap

This package is for a hosting plan with **cPanel → Setup Node.js App**. The site uses Node.js for accounts, payments and MongoDB. If Namecheap only handles your domain registration, use a Node.js host and point the domain to that host.

## Deploy the prebuilt release

Use the prebuilt ZIP and follow DEPLOY-PREBUILT.md. Set the application root to the extracted folder and the startup file to `server.js`. The ZIP includes its runtime dependencies.

## App settings

| Setting | What to enter |
|---|---|
| `NEXTAUTH_URL`, `PUBLIC_API_URL` | `https://missionnoir.com`, or your actual HTTPS site origin if different. Omit URL paths. |
| `MONGODB_URI`, `MONGODB_DB` | A production Atlas or replica-set connection and the database name. Allow the Namecheap server’s outbound address in Atlas. Use `cipher_quay` for the existing Mission Noir deployment. |
| `AUTH_SECRET` | A stable private key. For a fresh deployment, generate it with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| `SMTP_URL`, `EMAIL_FROM`, `SUPPORT_EMAIL` | Your SMTP connection, verified sender address, and public support mailbox. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first administrator credentials for `npm run db:seed`. |
| `TRUSTED_CLIENT_IP_HEADER` | The name of a header that your hosting proxy overwrites with exactly one shopper IP. Ask Namecheap which header its proxy guarantees for your app. A client-supplied value or comma-separated chain is unsuitable. |

For the Namecheap mailbox `support@missionnoir.com`, use `SMTP_URL=smtps://support%40missionnoir.com:YOUR_ENCODED_PASSWORD@missionnoir.com:465`. Replace the placeholder with the URL-encoded mailbox password. Set `EMAIL_FROM="Mission Noir <support@missionnoir.com>"` and `SUPPORT_EMAIL=support@missionnoir.com`. For the SMTP connection check and delivery diagnostics, see [SMTP setup](SMTP-SETUP.md). [Namecheap mail configuration](https://www.namecheap.com/support/knowledgebase/article.aspx/9142/2186/general-configuration-for-mail-clients-and-mobile-devices/) · [Nodemailer SMTP](https://nodemailer.com/smtp.html)

## Live merchant settings

| Setting | What to enter |
|---|---|
| `TW_ENVIRONMENT` | `live` |
| `HOSTED_CHECKOUT_URL` | The complete HTTPS form endpoint that your provider issued. Edit this setting when the provider changes it. |
| `MEMBER_ID`, `WORKING_KEY`, `TO_TYPE` | Your live merchant ID, signing key, and partner ID. |
| `TERMINAL_ID` | The terminal ID issued by your provider, if applicable. |
| `PAYMENT_MODE`, `LANGUAGE` | `CC` for cards and `ENG` for English. |
| `TW_SUPPORTED_CURRENCIES` | `USD,EUR` when both currencies are enabled on your account. |
| `PAYMENT_BRANDS` | `VISA,MC` when both networks are enabled on the configured terminal. Otherwise leave blank and use `PAYMENT_BRAND` alone. |
| `PAYMENT_BRAND` | The default or only brand, `VISA` or `MC`. |
| `APPROVED_CARD_NETWORKS` | `VISA,MASTERCARD` for both networks after confirming merchant acceptance. Include each network you configure for checkout. The footer shows marks only when live checkout is enabled. |
| `HOSTED_API_ORIGIN` | The HTTPS origin for authentication and Inquiry if your provider uses a separate host. When blank, the app uses the checkout URL’s origin. |
| `TW_AUTH_TOKEN` | Leave blank for automatic Inquiry authentication. Fill in only if the provider issued a static Inquiry token. |
| `MERCHANT_REDIRECT_URL`, `NOTIFICATION_URL` | Leave blank to use the public app’s payment routes. The app appends the order reference to the return and notification paths. |
| `TW_LIVE_APPROVED`, `PAYMENTS_ENABLED` | Start with `false`. Set both to `true` and restart once the merchant profile, supported networks, payment callbacks, and server-side Inquiry are verified for this domain. |

In **Admin ? Settings**, check gateway readiness and checkout availability. The scheduled reconciliation command is in DEPLOY-PREBUILT.md. See [Hosted payment integration](TRANSACTWORLD_INTEGRATION.md) for callback and Inquiry details.

## If only Operation First Signal appears

The free demo is built into the app. The six premium missions are loaded from the configured MongoDB database. Use the same `MONGODB_URI` and `MONGODB_DB` as the running site. In the prebuilt release, use the commands in `DEPLOY-PREBUILT.md` to check that database and seed the catalog. The catalog-only command keeps existing accounts and Points balances in place. Previously drafted or archived missions keep their publication status.
