# MySQL user repository

`apps/api/src/infrastructure/database/mysql-user-repository.ts` implements the domain's `UserRepository` interface using the existing MySQL pool.

| Method | Behavior |
| --- | --- |
| `findById(id)` | Finds one user by id, or returns `null`. |
| `findByEmail(email)` | Trims and lowercases the email, then finds one user or returns `null`. |
| `create(user)` | Inserts a new user and returns a new entity with the generated id. |

Every query uses `execute` with placeholders. Values are passed separately from SQL, including email and password hash. The repository maps the SQL `password` column to the entity's `passwordHash`. Timestamps are managed by MySQL and are not part of the current entity.

Creation requires an entity without an id. It stores the existing hash; it does not hash plaintext passwords or choose a role. The future registration use case must hash the password and select the customer role before calling the repository. The database unique-email constraint handles concurrent duplicate inserts; the repository translates a duplicate-key error into a Portuguese error without database details. Other database errors propagate for later application/HTTP handling and must not be sent directly to clients.

No preliminary existence query is used for creation, and no transaction is needed for its single INSERT. The original entity is not mutated. SQL is not executed until a method is called.

All implementation code lives inside `apps/api`. The root `/database` directory holds SQL assets, not application workflows or business-rule code. No schema changes, routes, login/registration workflows, or JWT issuance are included in this step.

## Verification

Run `npm run test -w @padiaria/api`. Six repository tests cover row mapping, missing users, email normalization, parameter binding, assigned ids, duplicate errors, and database failures. They inject a fake executor into the repository; they do not verify SQL against a live MySQL instance. API typechecking, build, and all 19 backend tests passed.

A later integration check should run against a disposable MySQL database with the schema applied, verifying insert/read behavior and actual duplicate-email rejection.
