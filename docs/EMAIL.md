# Acceptance email

Nodemailer sends a Portuguese plain-text email to the order owner's account email when staff/admin set the order to `accepted`. It includes the order number, total and a placeholder explaining that the payment link will be available later. No payment URL is invented.

Apply `npm run db:run -- database/migrations/2026-11-17-004-order-acceptance-email.sql` before using this feature. Configure the API's SMTP environment values from `.env.example`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` and `SMTP_FROM` (for example `PaDiaria <pedidos@example.com>`). Use your provider's authorized sender and SMTP credentials. Port 465 normally uses `SMTP_SECURE=true`; port 587 uses `false` with STARTTLS. Username/password can both be omitted for a local unauthenticated mail server. Restart the API after configuration changes.

SMTP configuration is checked when sending so missing settings do not prevent unrelated routes starting. Acceptance is saved first. The status endpoint returns `emailSent: false` when sending or recording delivery fails; the dashboard warns staff and offers retry by repeating acceptance. `accepted_email_sent_at` prevents subsequent ordinary retries from sending again. SMTP acceptance means the server accepted the message, not that it reached the inbox.

Sending is synchronous with bounded SMTP timeouts. A per-process guard prevents concurrent updates to the same order. Exactly-once delivery across process crashes or multiple API instances is not guaranteed: SMTP and MySQL cannot commit atomically, so a crash after sending but before recording the timestamp can cause a duplicate on retry. No queue, automatic retry worker or tracking of inbox delivery is included.

No real SMTP message was sent during implementation. Configure a local mail catcher or your SMTP provider, accept an order, check the recipient and total, and confirm the dashboard reports failures accurately when SMTP is unavailable.

Reference: [Nodemailer SMTP transport](https://nodemailer.com/smtp).
