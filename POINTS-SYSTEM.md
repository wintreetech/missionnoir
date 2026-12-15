# Mission Noir Points system

Points unlock eligible digital missions and experiences within Mission Noir. They do not expire automatically. Players cannot withdraw, transfer, sell, exchange, or use them outside Mission Noir. Points earn no interest. No cash, cryptocurrency, gift-card, or other prize payout is available. Completing missions can grant separate XP and badges, which have no redemption or payment function.

The Points Store displays the exact fiat amount, currency, number of Points, purchase policy, refund terms, and support before purchase. The server verifies the displayed quote and stores the amount in integer minor units, currency, and exact grant against one reference. A verified hosted capture adds the grant once. Unlocking a mission deducts Points once and records the entitlement in the same database transaction. Administrators can make reasoned, audited Points adjustments. There is no player API for transferring, selling, or redeeming Points.

A refund is a reversal of a fiat transaction under the refund policy and applicable law. Operators initiate it through their approved merchant process. Verified cumulative refunds and chargebacks update the existing order and ledger. The corresponding Points are removed up to the available balance. An order-level shortfall and an audit event record any Points unavailable for reversal. Replaying a verified result cannot collect the shortfall from later purchases. The application does not automatically cancel past unlocks. Operators review shortfalls, disputes, and any legally required remedy individually.

Balances are pooled. Points History and the ledger preserve timestamps, grants, adjustments, and deductions. Support uses those records and the merchant records to review which purchases are unused and to resolve suspension, closure, or refund requests. The application has no automated purchase-lot allocation, refund initiation, or cash-out feature.

## Compatibility with the existing database

Use the existing `cipher_quay` database. Existing user IDs, balances, order references, amounts, currencies, gateway IDs, mission versions, entitlements, and historical checkout and ledger records are retained. Legacy internal identifiers such as `credits`, `quotedCredits`, `creditRates`, `Wallet`, `WalletLedgerEntry`, and `/hq/wallet` are preserved to avoid a data rewrite. The old `/credits` URL redirects to `/points`. The public interface translates known legacy order labels as they are displayed.

New orders record an optional purchase policy version. New reversals may populate an optional `unrecoveredCredits` field. The stored `reversedCredits` tracks the cumulative assessed Points. The ledger records the actual debit. A historical negative stored balance remains visible to administrators for review. The customer sees no spendable Points, and the app prevents new purchases on that account until the balance has been reviewed. Use the existing audited adjustment process after reconciling the records.

Run the read-only seed check before any catalog or administrator provisioning. Catalog seeding adds missing starter entries and preserves current publication status. Existing administrator credentials are preserved. Authentication verifies the existing Argon2id format and upgrades legacy scrypt hashes on successful sign-in. No one-time password or database migration is required.
