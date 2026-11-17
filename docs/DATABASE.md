# Database structure

The current acceptance-first order flow requires migration `2026-11-17-003-allow-unpaid-orders.sql`: `orders.payment_type` becomes nullable, allowing unpaid orders to be submitted as `pending`. Confirmation stores the backend-calculated price; staff acceptance changes the order status to `accepted`. Payment links and email are a later stage. This supersedes earlier notes requiring a payment method at insertion or deferring order creation until payment.

Source: the owner's bakery ER diagram supplied on 2026-11-15. The stock-unit extension is provided separately as a migration and is not part of the initial schema.

## Tables in the model

| Table            | Columns                                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `users`          | `id INT` (PK), `name VARCHAR(255)`, `email VARCHAR(255)` (unique), `password VARCHAR(255)`, `phone VARCHAR(20)`, `address TEXT`, `role ENUM`, timestamps                                                           |
| `flavours`       | `id INT` (PK), `name VARCHAR(255)`, `stock_quantity INT`, timestamps                                                                                                                                               |
| `frosting`       | `id INT` (PK), `name VARCHAR(255)`, `stock_quantity INT`, timestamps                                                                                                                                               |
| `fillings`       | `id INT` (PK), `name VARCHAR(255)`, `stock_quantity INT`, timestamps                                                                                                                                               |
| `orders`         | `id INT` (PK), `user_id INT` (FK), `flavour_id INT` (FK), `frosting_id INT` (FK), `weight DECIMAL(8,2)`, `payment_type VARCHAR(50)`, `format VARCHAR(50)`, `price DECIMAL(10,2)`, `status VARCHAR(50)`, timestamps |
| `order_fillings` | `order_id INT` (PK, FK), `filling_id INT` (PK, FK), timestamps                                                                                                                                                     |

All tables contain `created_at DATETIME` and `updated_at DATETIME`.

## Relationships

- A user can place zero or more orders; each order belongs to one user.
- A flavour can be selected for zero or more orders.
- Frosting can be selected for zero or more orders.
- Orders and fillings have a many-to-many relationship through `order_fillings`.
- The composite primary key `(order_id, filling_id)` prevents the same filling from being attached to the same order twice.

## Confirmed decisions

- `users.role` allows `customer`, `staff`, and `admin`.
- Every order requires a flavour; frosting is optional (`frosting_id` can be `NULL`).
- Stock quantities remain whole numbers. The unit extension adds a separately managed unit list linked from catalog items.
- Catalog pricing is a follow-up migration: flavours, fillings and frosting each have a fixed EUR add-on price; the singleton `cake_pricing` row stores the EUR base price per kg.
- A unit has a name and an abbreviation. Both are unique. Unit records referenced by catalog items cannot be deleted.

## SQL choices

The original ER model's initial definition is in `database/schema.sql`, targeting MySQL 8.4 with InnoDB and `utf8mb4`. The managed-unit change is intentionally kept out of that file and is available only as a separate SQL migration.

- Single-column primary keys use auto-incrementing integers; the join table uses the composite key in the model.
- Phone and address are optional. Other non-key fields are required. Orders therefore require weight, payment type, format, and price at insertion; this does not introduce draft-order behavior.
- New users default to `customer`; stock defaults to zero; order status defaults to `pending`.
- The schema and migrations create no unit values. Optional development SQL seeders can populate example units, catalog items and prices; staff/admin manage the operational unit list and prices. The application does not convert between units.
- Stock quantities and prices cannot be negative; weight must be positive. Catalog stock quantities remain whole numbers. Unit records are labels; no conversion or stock deduction is defined. The pricing workflow calculates an estimate as `weight in kg × base EUR/kg + fixed selected flavour, filling and optional frosting prices`, rounded to cents for display. Payment and order creation remain separate.
- `created_at` defaults to the insertion time. `updated_at` is maintained automatically on changes. These `DATETIME` values use the database session's time zone; a consistent time-zone policy is still needed before deployment.
- Foreign keys have supporting indexes and restrict deletion or primary-key changes while referenced. Nothing is deleted automatically, including join rows. Deletion workflows remain future work.
- Email is unique under the chosen case-insensitive collation. Unit names and abbreviations are unique; no uniqueness rule was added to catalog item names.
- Payment type, format, and status remain `VARCHAR(50)` as modeled. Allowed values and status transitions are not enforced here.

These choices fill in SQL details not specified in the diagram and can be revised before the schema is applied. Unit-specific choices apply only to the standalone migration.

## Applying and verifying

The schema is a one-time definition for an empty database. It contains no destructive reset statements and is not a migration runner. Configure `apps/api/.env`, then run from the repository root:

```bash
npm run db:run
# Or select a different trusted SQL file, relative to the repository root:
npm run db:run -- database/schema.sql
```

The command defaults to `database/schema.sql`. It loads the same `databaseConfig` as the application pool, selecting `DB_NAME` on `DB_HOST` with `DB_USER` and `DB_PASSWORD`. It requires Node.js and the installed dependencies, not the MySQL CLI. MySQL must be running and the database and account must already exist.

For an existing database, apply `database/migrations/2026-11-16-001-add-stock-units.sql` and then `database/migrations/2026-11-17-001-add-catalog-prices.sql` with `npm run db:run -- database/migrations/<filename>.sql`. The unit migration creates the units table and adds nullable unit references to catalog tables. Existing rows keep their quantities with `unit_id = NULL`; assign the correct units from the dashboard. The pricing migration gives existing catalog rows EUR 0.00 add-on prices and creates the base-rate row at EUR 0.00/kg. Set operational prices in the staff/admin panel. The initial `schema.sql` does not include these extensions.

Only the dedicated CLI connection enables multiple statements; the application pool does not. Run trusted project SQL files only. A file containing `USE` or explicitly qualified table names can override the configured target. SQL executes as written: there is no migration tracking or automatic rollback of DDL. If execution fails partway through, inspect the database before retrying. The command closes its connection and exits unsuccessfully on errors.

The schema has not been executed against MySQL in this session: no MySQL CLI was available and the Docker engine was not running. Review checked table definitions, foreign-key targets, matching key types, and the confirmed relationship choices. A live check should verify creation, duplicate email/filling rejection, invalid foreign-key rejection, numeric constraints, and orders with `NULL` frosting.

Constraint reference: [MySQL foreign keys](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html) and [MySQL CHECK constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html).

## Implementation notes

Keep the table and column names from the diagram, including singular `frosting`. The `password` column will store password hashes, never plaintext. Staff/admin manage units, catalog item prices and the base rate at `PUT /api/catalog/pricing`; customers can read unit lists and prices through the authenticated catalog API. The stock-unit and pricing extensions are standalone SQL migrations, not an automatic migration runner. Chat displays an estimate but does not persist a price, payment or order.

The initial schema remains aligned with the original ER model. Apply the standalone unit migration only where that extension is wanted; there is no migration tracking or automatic migration runner.

## Optional development seeds

Separate SQL files in `database/seeds` populate units, flavours, fillings, frosting, an example cake base price and optional demonstration users. Run them through `npm run db:run -- database/seeds/<filename>.sql` after applying both migrations. See [seed instructions](../database/seeds/README.md) for execution order, sample prices, credentials and rerun behavior. These files do not create orders.
