# Database structure

Source: the owner's bakery ER diagram supplied on 2026-11-15.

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

## SQL choices

The initial definition is in `database/schema.sql`, targeting MySQL 8.4 with InnoDB and `utf8mb4`.

- Single-column primary keys use auto-incrementing integers; the join table uses the composite key in the model.
- Phone and address are optional. Other non-key fields are required. Orders therefore require weight, payment type, format, and price at insertion; this does not introduce draft-order behavior.
- New users default to `customer`; stock defaults to zero; order status defaults to `pending`.
- Stock and price cannot be negative; weight must be positive. Stock units and weight units still need to be defined before implementing calculations.
- `created_at` defaults to the insertion time. `updated_at` is maintained automatically on changes. These `DATETIME` values use the database session's time zone; a consistent time-zone policy is still needed before deployment.
- Foreign keys have supporting indexes and restrict deletion or primary-key changes while referenced. Nothing is deleted automatically, including join rows. Deletion workflows remain future work.
- Email is unique under the chosen case-insensitive collation. No uniqueness rule was added to catalog names.
- Payment type, format, and status remain `VARCHAR(50)` as modeled. Allowed values and status transitions are not enforced here.

These choices fill in SQL details not specified in the diagram and can be revised before the schema is applied.

## Applying and verifying

The schema is a one-time definition for an empty database. It contains no destructive reset statements and is not a migration runner. Configure `apps/api/.env`, then run from the repository root:

```bash
npm run db:run
# Or select a different trusted SQL file, relative to the repository root:
npm run db:run -- database/schema.sql
```

The command defaults to `database/schema.sql`. It loads the same `databaseConfig` as the application pool, selecting `DB_NAME` on `DB_HOST` with `DB_USER` and `DB_PASSWORD`. It requires Node.js and the installed dependencies, not the MySQL CLI. MySQL must be running and the database and account must already exist.

Only the dedicated CLI connection enables multiple statements; the application pool does not. Run trusted project SQL files only. A file containing `USE` or explicitly qualified table names can override the configured target. SQL executes as written: there is no migration tracking or automatic rollback of DDL. If execution fails partway through, inspect the database before retrying. The command closes its connection and exits unsuccessfully on errors.

The schema has not been executed against MySQL in this session: no MySQL CLI was available and the Docker engine was not running. Review checked table definitions, foreign-key targets, matching key types, and the confirmed relationship choices. A live check should verify creation, duplicate email/filling rejection, invalid foreign-key rejection, numeric constraints, and orders with `NULL` frosting.

Constraint reference: [MySQL foreign keys](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html) and [MySQL CHECK constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html).

## Implementation notes

Keep the table and column names from the diagram, including singular `frosting`. The `password` column will store password hashes, never plaintext. Units for stock quantities and cake weight are not specified in the diagram; no stock deduction or pricing logic is implied by this structure.

This step covers database structure only. It does not introduce repositories, business rules, migrations, or seeds.
