# Stripe test payments

## Current workflow: acceptance before payment

Acceptance email is now implemented through Nodemailer; configure SMTP and apply the email migration as described in `docs/EMAIL.md`. The payment link remains a placeholder. This updates the email placeholder mentioned below.

Customer confirmation now creates an unpaid pending order through `POST /api/orders`. Staff/admin accept it in the dashboard. Email and payment links are placeholders for a later implementation step. Apply `database/migrations/2026-11-17-003-allow-unpaid-orders.sql`; new orders have `payment_type = NULL`. The former `/api/payments` creation/status routes return 409 while the new payment-link workflow is pending. The webhook can still fulfill payments initiated under the previous flow. The Stripe instructions below describe that legacy flow, not the current customer confirmation path.

Apply `database/migrations/2026-11-17-002-add-payments.sql` after the catalog migrations. Configure `STRIPE_SECRET_KEY=sk_test_...` and `STRIPE_WEBHOOK_SECRET=whsec_...` in the API environment. Live keys and live events are rejected.

The authenticated `POST /api/payments` endpoint confirms the current Ready configuration for payment. It accepts no price or draft from the browser: it reads the signed-in user's saved draft and current catalog prices. It returns a PaymentIntent client secret, ID, EUR amount in cents and currency. Only card payments are enabled. A repeated identical configuration and price uses the same Stripe idempotency key; starting an identical second purchase is not yet supported.

The payment snapshot is persisted before returning the client secret. `POST /api/payments/webhook` verifies the signature using the raw request body. A successful test PaymentIntent must match the stored EUR amount. A transaction locks the payment, inserts the order and fillings, and records the order ID. Duplicate success events cannot create another order. Other event types are acknowledged without fulfillment; errors return 500 for Stripe retries. No order is created by browser confirmation.

For local delivery run `stripe listen --events payment_intent.succeeded --forward-to localhost:3000/api/payments/webhook` and copy its signing secret into the API environment. Restart the API after changing configuration. For a hosted test endpoint, register that URL in Stripe Workbench with snapshot `payment_intent.succeeded` events and use its own signing secret.

The modal uses Stripe Elements and displays the server-calculated total before submission. Configure `VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...` in `apps/web/.env`. Card fields are hosted by Stripe. After confirmation the UI polls the authenticated `GET /api/payments/:id` endpoint, which checks ownership and reports Stripe status and the order ID. If Stripe confirms success before the webhook arrives, this status check retrieves the PaymentIntent from Stripe and runs the same locked, idempotent order fulfillment. Closing the modal stops polling; reopening prepares/reuses the same payment. Use test card 4242 4242 4242 4242 with a future expiry and any three-digit CVC. Apply the migration and run the Stripe listener before testing.

References: [PaymentIntent creation](https://docs.stripe.com/api/payment_intents/create), [signature verification and webhook delivery](https://docs.stripe.com/webhooks).
