# Mission Noir — Secret Mission Club

Mission Noir is an original, browser-based spy puzzle game operated by HARDOVIK RECOIL LTD. The Operations Nexus lobby links to a seven-step website tour, an interactive campaign map, five-module Agent Initiation Protocol, and the three-stage Operation First Signal demo. Visitors can play both guest experiences without an account. Recruit accounts have a mission archive, experience and badges, and a Points Account for premium missions. Customers select a Points quantity and see its total cost in USD or EUR before checkout. Supported order totals run from 5 to 500 in the selected currency, in increments of 5. The default rate is 5 Points per dollar or euro. Administrators can set the two rates independently under Points pricing.

## Run locally

Requires Node.js 24.11 or newer in the 24.x series and a MongoDB replica set or Atlas connection that supports transactions.

1. Run `npm install`.
2. Copy `.env.example` to `.env.local`. Set `MONGODB_URI`, a dedicated `MONGODB_DB`, and `NEXTAUTH_URL` to the browser-facing origin.
3. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and set `AUTH_SECRET`.
4. Set `SUPPORT_EMAIL` only when a verified operator mailbox is available. Configure `SMTP_URL` and `EMAIL_FROM` for verification and password recovery. Use a test SMTP inbox for local verification links and resets. Run `npm run smtp:check` to check the connection. See [SMTP setup](SMTP-SETUP.md).
5. Optionally set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to create the first administrator. The seeder leaves existing accounts and missions intact. Remove the provisioning password from deployment configuration after setup.
6. Run `npm run db:seed` and then `npm run dev`. Open [http://localhost:3000](http://localhost:3000).

For Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`. With no database configured, the public catalog, tour, training, and demo can run from the built-in content.

## Hosted payments

Use [`.env.live.example`](.env.live.example) for the GoZapPay live merchant settings. For a new deployment, copy it to `.env.local` and fill in the app settings as well. For an existing installation, merge the merchant settings into `.env.local` and keep its database and authentication values. The `.env.local` file contains private values and should stay on the server. Leave the payment flags off until the sandbox checkout works on a public HTTPS URL and live approval is complete. See the [TransactWorld setup and verification guide](TRANSACTWORLD_INTEGRATION.md#live-merchant-configuration).

## Build a Namecheap release

From the project directory on a computer with Python 3.10 or newer and Docker running in Linux container mode:

```powershell
python .\Build-Mission-Noir.py --project . --output . --name Mission-Noir-Namecheap-Next
```

The builder creates a precompiled Linux x64 folder and ZIP. Choose a new release name for each build. Upload the ZIP, extract it in cPanel, and follow DEPLOY-PREBUILT.md inside the archive. See [Namecheap setup](NAMECHEAP-DEPLOY.md), [Points system](POINTS-SYSTEM.md), and [security and merchant review](SECURITY-COMPLIANCE.md).

## Checks

| Command | Coverage |
| --- | --- |
| `npm run lint` | ESLint and React hooks |
| `npm run typecheck` | Next.js route types and TypeScript |
| `npm test` | Mission and provider contract unit tests |
| `npm run test:e2e` | Playwright in an isolated Next.js server on port 3100 |
| `npm run build` | Production Next.js build |

Set `TEST_MONGODB_URI` to an isolated replica set connection to include MongoDB integration and authenticated Playwright coverage. The tests use temporary, uniquely named databases. Install Chromium with `npx playwright install chromium` or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to a compatible local Chromium. Provider tests use sanitized fixtures and intercept network requests.

## Project documentation

- [Architecture](ARCHITECTURE.md), [database](DATABASE.md), and [gameplay](GAMEPLAY.md)
- [TransactWorld integration](TRANSACTWORLD_INTEGRATION.md) and [security](SECURITY.md)
- [Compliance review](COMPLIANCE_REVIEW.md) and [deployment](DEPLOYMENT.md)
