# Database

Configure `MONGODB_URI` and `MONGODB_DB` for a dedicated MongoDB replica set or MongoDB Atlas deployment. Run `npm run db:seed` before serving traffic so collections and indexes exist before transactional operations begin.

| Data | Purpose and key indexes |
| --- | --- |
| `User`, `AgentProfile` | Unique normalized email and a unique profile per user. Profile stores codename, avatar, integer XP, gameplay preferences, and guided-tour preference. |
| `Account`, `Session`, `VerificationToken` | Account and Session schemas support future providers and database session storage. The credentials provider currently uses encrypted Auth.js JWT sessions. Verification/reset digests are unique and expire through a TTL index. |
| `Mission`, `MissionVersion`, `MissionStage` | Unique mission slug, unique revision per mission, and unique index per stage/version. Answers are stored with the stages and omitted from player responses. |
| `MissionEntitlement`, `MissionProgress`, `PuzzleAttempt` | Unique mission entitlement and progress per user/mission. The entitlement points to the purchased version. Premium replay has a separate cursor on the progress record. Attempts store the outcome rather than raw player answers. |
| `Wallet`, `WalletLedgerEntry` | Unique wallet by user. Ledger entries are append-only through the application, indexed by owner/date and unique idempotency key. |
| `CreditPackage`, `PaymentOrder`, `ProcessedPaymentEvent` | Legacy package records, frozen quotes, unique order references, owner/idempotency keys, linked provider payments per environment, and event digests. |
| `Achievement`, `UserAchievement` | Unique achievement per mission, with one award per agent and mission. |
| `SupportTicket`, `AuditLog`, `SiteSetting` | Support mailbox, chronological change records, and unique settings for branding, support, announcements, rank thresholds, and USD/EUR Points rates. |
| `AnalyticsEvent`, `RateBucket` | Aggregate activity and daily guest deduplication. Rate limit buckets expire automatically. |

Amounts use integer minor units. Points deltas and balances are integers. Points grants, mission purchases, refunds, and administrator adjustments update the balance and append a ledger entry in one transaction. Verified reversals debit the available Points and log any shortfall for manual review. See [Points system and compatibility](POINTS-SYSTEM.md) for legacy field names and handling of historical balances.

Entitlements pin a version so subsequent mission edits and archival preserve purchased access. Correct answers advance progress and final-stage completion awards XP and an achievement atomically. The database is isolated from any MysteryVault or LexiHive customer records.
