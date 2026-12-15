# Hosted payment integration

## Flow

1. `POST /api/payments/create-order` requires a signed-in user with a verified email. It validates the amount and currency, calculates the Points from the current server rate, and compares that result with the displayed quote. It then freezes the amount and Points on an owned order and returns the signed hosted form.
2. The browser POSTs the form to TransactWorld Standard Checkout. The merchant working key and Inquiry authentication token stay on the server.
3. `POST /api/payments/transactworld/return/:reference` validates the full-status checksum. `POST /api/payments/forward/:reference` validates the short-status notification checksum. Both use form URL encoding.
4. The server matches the signed order reference and exact amount, checks the return currency when present, and binds the provider payment ID once. Each delivery type receives an idempotent event record.
5. The server authenticates to TransactWorld and makes PID Inquiry. Fulfillment requires the independent result to match the order reference, provider ID, amount, and currency, with full status `capturesuccess` and short status `Y`. This is required in both sandbox and live modes.
6. The application grants the frozen Points amount at most once. The order and its immutable ledger entry update atomically. The authenticated owner can check status at `GET /api/payments/status/:orderId` or retry Inquiry using POST to the same path.

Browser GET returns only redirect to the owner’s order status page. Successful, pending, failed, and reversal views read the stored order. The checkout-exited view is informational and leaves the provider state unchanged. Notifications containing a signed short `Y` still require Inquiry. If Inquiry is unavailable, the linked order can be retried by the owner, an administrator, or the scheduled reconciler.

## Live merchant configuration

1. Use [`.env.live.example`](.env.live.example) as the full production template. On a server you manage, copy it to the private `.env.local` in the project root for a new installation. On managed hosting, enter the same keys in the hosting dashboard's production environment settings. For an existing deployment, merge the payment keys into the current configuration. Set `MEMBER_ID`, `WORKING_KEY`, and `TO_TYPE` to the values from your live merchant profile. Set `TERMINAL_ID` if assigned. Leave `TW_AUTH_TOKEN` blank unless your provider issued a static Inquiry token.
2. Set `TW_ENVIRONMENT=live` and enter the full HTTPS checkout URL issued for your merchant profile in `HOSTED_CHECKOUT_URL`. Authentication and Inquiry use that URL’s host by default. Set `HOSTED_API_ORIGIN` only if your provider supplied a separate verification host. Orders record the verification host for reconciliation. Confirm that the provider supports this hosted protocol, USD/EUR, `PAYMENT_BRAND`, `TO_TYPE`, and PID Inquiry.
3. Set `NEXTAUTH_URL` and `PUBLIC_API_URL` to the public HTTPS site origin. By default the hosted return uses `/api/payments/transactworld/return/:reference`, and notification uses `/api/payments/forward/:reference`. Set `TRUSTED_CLIENT_IP_HEADER` to the single validated shopper IP header that your ingress overwrites.
4. Keep `TW_LIVE_APPROVED=false` and `PAYMENTS_ENABLED=false` until written approval and production verification are complete. Configure only approved currencies and networks. The admin Settings page shows gateway readiness and checkout availability.

Test the sandbox with Mission Noir’s merchant ID and working key, confirmed USD/EUR privileges, authenticated Inquiry access, and publicly reachable HTTPS return and notification routes. Check the four cases in the merchant dashboard and in Mission Noir: capture, decline, pending, and reversal. Real merchant credentials, provider acceptance of this domain/business model, and external callback delivery were not available during local verification.

Refunds are initiated through the approved merchant process. Mission Noir reconciles authenticated cumulative refund and chargeback amounts through Inquiry, records the adjusted status, and debits the corresponding Points up to the available balance and records any shortfall for manual review. Missing cumulative amounts require review. A payment with no provider ID requires merchant-dashboard investigation using its merchant transaction reference. The scheduled job processes the oldest checked eligible orders in batches of up to 100 across a 90-day window.

See [GoZapPay authentication](https://docs.gozappay.com/integration/transaction-AuthToken.php), [GoZapPay BackOffice Inquiry](https://docs.gozappay.com/integration/backoffice.php), and [TransactWorld Standard Checkout](https://docs.transactworld.com/integration/standard-checkout.php) for the hosted protocol.

## Card routing

Set `PAYMENT_MODE=CC` for card checkout, as in LexiHive. Select the brand code approved for your merchant account, such as `VISA` or `MC`. The app normalizes legacy `1` to `CC`, `VISAs` to `VISA`, and `Mastercard` to `MC`. Live purchases use `paymentType=DB`. The local checkout preview uses `paymentType=PA`.

If the same merchant terminal accepts Visa and Mastercard, set `PAYMENT_BRANDS=VISA,MC`. The Points Store lets verified customers select a network and sends the corresponding `paymentBrand` to hosted checkout. `PAYMENT_BRAND` sets the default network. An empty `PAYMENT_BRANDS` uses the existing single-brand flow.

If your provider assigned a terminal ID, set `TERMINAL_ID` in your private environment file. The app sends it as `terminalid` in the hosted form for both the local preview and purchases. [Standard Checkout API specification](https://docs.paymentplug.com/integration/standard-checkout-specifications.php)

## Local checkout preview

Put `HOSTED_CHECKOUT_URL`, `MEMBER_ID`, `WORKING_KEY`, `TO_TYPE`, `PAYMENT_MODE`, `PAYMENT_BRAND`, and any assigned `TERMINAL_ID` in `.env.development.local` beside `package.json`. Use the merchant credentials that match the checkout URL. Set `NEXTAUTH_URL=http://localhost:3000` for a dev server on port 3000. Keep `PAYMENTS_ENABLED=false` for the preview and restart `npm run dev` after edits.

During localhost development, sign in with a verified account, select an amount and currency, and click **Pay** under **Local checkout preview**. The preview sends a signed preauthorization form to `HOSTED_CHECKOUT_URL`. Stop at the card-entry screen when testing that the panel opens.

Existing installations can continue using `HOSTED_SANDBOX_CHECKOUT_URL`, `HOSTED_LIVE_CHECKOUT_URL`, their matching API origin settings, or `TW_GATEWAY_ORIGIN`. The new settings take precedence when present.

## Payment network marks

With live checkout enabled, the footer shows individual Visa and Mastercard marks for the configured networks with matching entries in `APPROVED_CARD_NETWORKS`. Pay stays disabled if any configured live network lacks approval.
