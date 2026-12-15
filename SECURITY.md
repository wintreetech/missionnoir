# Security

- Auth.js credentials use portable WebAssembly Argon2id with a random per-user salt. Existing scrypt hashes are upgraded on successful sign-in using a conditional write. Auth.js uses encrypted, HTTP-only session cookies. Account lookups check the current role, disabled status, and session version on protected requests.
- Email verification and password recovery use cryptographically random, expiring, single-use tokens. MongoDB stores token digests. Password resets rotate the server-side session version.
- Mutation handlers validate request origin and content type, bound payload size, validate input with Zod, and apply per-scope rate limits. TransactWorld callbacks are signed cross-origin forms and are independently reconciled.
- User input passes through whitelisted fields or fixed query keys. Administrative text search escapes regular expression metacharacters. React escapes user-provided text.
- Premium answers are selected on the server and excluded from normal page and API responses. Only administrators get editor access to answer data.
- No hosted checkout credentials, tokens, raw callback payloads, or card details are persisted or sent to the browser. The signed checkout form does contain the documented merchant ID and shopper IP fields. Avoid logging full checkout requests or provider responses at the ingress.
- Wallet changes are transaction-backed and use unique ledger keys. Verified provider IDs and callback event digests are uniquely indexed. Administrators can append audited adjustments from the wallet screen.
- Set a strong, unique `AUTH_SECRET` and a canonical HTTPS `NEXTAUTH_URL` for production. Configure `TRUSTED_CLIENT_IP_HEADER` only when a trusted ingress replaces it with a single verified client IP.
- Current implementation logs noteworthy account, mission administration, wallet adjustment, and payment transitions. Use database and infrastructure access controls to protect logs and wallet ledger collections.
