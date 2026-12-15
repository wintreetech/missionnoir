# Release verification

## Points Store and account URL update

- All 44 Vitest tests passed with the isolated MongoDB replica set. ESLint and the production TypeScript build passed.
- All 13 browser tests passed, covering USD and EUR quotes, keyboard controls, preset selection, mobile layout, a currency change with different Points rates, and the Points adjustment flow.
- The standalone package started on Linux x64 with Node.js 24.23.0 and glibc 2.28. The packaged store displayed a Points quantity and payment total. The old store, account and admin routes redirected, preserved query parameters, and the hosted return routed to the Points payment page.
- Testing used an isolated environment and a fixture payment reference. No live purchase was submitted.

## Outgoing email and admin Points update

| Check | Result |
| --- | --- |
| ESLint and TypeScript | Passed. |
| Unit and MongoDB integration | 44 passed, including SMTP settings, sender fallback, recipient rejection, log sanitization, signup verification, resend, password reset, and account email rate limits. |
| Playwright in Chrome | 13 passed. The admin flow starts in Settings, searches by player email, adds Points, and confirms the ledger entry and resulting mission unlock. |
| Prebuilt Linux runtime | Node.js 24.23.0 with glibc 2.28. The packaged SMTP command negotiated TLS and authenticated with the isolated test server. Incorrect credentials and an untrusted certificate produced sanitized diagnostics. The command sent no messages. |
| Packaged account email | Signup, resend, one-time verification, password reset, replay rejection, and generic responses passed against the isolated TLS mail server and MongoDB replica set. A deliberate recipient rejection produced the SMTP code, command, stage, and numeric result without logging the recipient, server text, or account tokens. |

The previous display-name-only sender configuration produced an empty envelope sender. The update uses the authenticated email address when the sender setting contains only a display name. Production SMTP authentication and delivery still need to be checked from Namecheap with its configured credentials. See [SMTP setup](SMTP-SETUP.md).

## Previous Points release baseline

Tested 14 December 2026 using isolated MongoDB replica sets and synthetic merchant settings.

| Check | Result |
| --- | --- |
| ESLint and TypeScript | Passed. |
| Unit and MongoDB integration | 40 passed. Covered existing Argon2id and both legacy scrypt formats, account and SMTP token workflows, rate limits, quote validation, declines, signature checks, repeated notifications, single fulfillment, refunds, chargebacks, balance deductions, and mission unlocking. |
| Playwright in Chrome | 13 passed. Covered signup and login, admin authorization, audited balance adjustment and case completion, USD and EUR slider, mobile navigation, cookie preference persistence, and the bottom-right chat launcher using a simulated Tawk.to script. |
| Production build and runtime | Linux x64 standalone build and startup using Node.js 24.23.0 on glibc 2.28. The archive includes application assets and both maintenance commands and contains no native add-on or shared-library files. |
| Production fixture smoke test | Exercised database preflight, catalog seeding, preservation of an existing admin, registration, successful and rejected sign-in, existing native Argon2id and legacy scrypt compatibility, mission catalog, legal pages, and the signed hosted-checkout form with synthetic settings. A separate run with both production flags disabled confirmed that checkout and card marks were off. |
| Production dependency audit | Zero known advisories from `npm audit --omit=dev` against the lockfile. The package bundles Nodemailer 10.6.7. |

Two browser checks initially exposed a mobile homepage menu issue and an ambiguous test selector for Points Account. Both passed after correcting the menu behavior and making the locator exact. The disabled-checkout smoke test passed after correcting a timer name in its fixture script.

Payments use synthetic fixture data in these checks. The live Namecheap account, production database, merchant account and SMTP credentials were left untouched. Live provider callbacks, real mailbox delivery, and the operator's Tawk.to service availability need verification on the deployed domain. See SECURITY-COMPLIANCE.md for the approval requirements.
