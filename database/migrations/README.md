# SQL migrations

`2026-11-17-004-order-acceptance-email.sql` adds the acceptance email sent timestamp. Apply before enabling acceptance emails; see `docs/EMAIL.md` for SMTP configuration.

`2026-11-17-003-allow-unpaid-orders.sql` allows an unset payment method for orders submitted before acceptance. Apply before using the new confirmation flow.

`2026-11-17-002-add-payments.sql` adds durable payment snapshots and the unique fulfilled order link. Apply after both catalog migrations before enabling Stripe payment endpoints.

This folder contains standalone SQL changes for databases created from an earlier schema. Apply each migration explicitly with `npm run db:run -- database/migrations/<filename>.sql` after confirming the database matches that migration's stated starting point.

`2026-11-16-001-add-stock-units.sql` adds the staff-managed unit list and nullable unit references to the existing catalog tables. It is not included in `database/schema.sql` and there is no migration runner or migration tracking.

`2026-11-17-001-add-catalog-prices.sql` adds fixed prices to flavours, fillings and frosting, then creates the singleton base cake price per kg. Apply it after the stock-unit migration and before the catalog seed files. Existing catalog rows receive EUR 0.00 until staff/admin update them in the dashboard.
