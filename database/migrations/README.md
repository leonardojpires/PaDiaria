# SQL migrations

This folder contains standalone SQL changes for databases created from an earlier schema. Apply each migration explicitly with `npm run db:run -- database/migrations/<filename>.sql` after confirming the database matches that migration's stated starting point.

`2026-11-16-001-add-stock-units.sql` adds the staff-managed unit list and nullable unit references to the existing catalog tables. It is not included in `database/schema.sql` and there is no migration runner or migration tracking.
