# Architecture direction

The agreed stack is React, Tailwind CSS, and TypeScript for the frontend; Node.js, Express, and TypeScript for the backend; and MySQL without an ORM.

The project uses domain-driven design with layered architecture. The domain contains a user entity and repository contract. The application layer contains registration, login, and role-authorization use cases. Infrastructure provides MySQL persistence, bcrypt hashing, and JWT signing and verification. Presentation validates HTTP input, calls use cases, and sets/clears the HttpOnly auth cookie.

Authentication details and dependency boundaries are documented in [authentication](AUTHENTICATION.md).

JWT configuration and the token service are documented in [JWT setup](JWT.md). The service is not wired into any application workflow or HTTP endpoint yet.

- `src/domain/users/user.ts`: user data, roles, normalization, and basic validation.
- `src/domain/users/user-repository.ts`: persistence contract with no MySQL dependency. See [user domain](USER_DOMAIN.md) for details.
- `src/infrastructure/database/mysql-user-repository.ts`: implements user creation and lookups using parameterized SQL. See [user persistence](USER_REPOSITORY.md).
- `src/presentation/http/auth-routes.ts`: register, login, logout, and current-user HTTP routes.
- `src/presentation/http/auth-cookie.ts`: sets and clears the HttpOnly JWT cookie.
- `src/presentation/http/app.ts`: composes the concrete services and mounts the routes.

- `src/infrastructure/config/env.ts`: loads dotenv configuration and checks host, port, and environment with plain TypeScript conditionals. Invalid settings stop startup without printing their values.
- `src/infrastructure/config/database.ts`: shared connection settings used by the application pool and the SQL CLI.
- `scripts/run-sql.ts`: executes a trusted SQL file against that configured database, then closes its dedicated connection. Defaults to `database/schema.sql`; invoked with `npm run db:run` from the root.
- `src/infrastructure/database/pool.ts`: exports a shared MySQL2 promise pool using environment settings. It opens connections on demand, limits connections to 10 and queued requests to 100, and uses `utf8mb4`. Database port and nonempty host, database name, and user are checked in `env.ts`.
- `src/presentation/http/app.ts`: creates Express, applies Helmet, exposes `/api/health`, and returns a Portuguese JSON response for unknown routes.
- `src/main.ts`: starts the HTTP server and reports startup errors. Custom shutdown handling is deferred until resource cleanup or deployment requirements call for it; the process currently uses default signal behavior.

The existing TypeScript configurations build Node ESM output into `dist`. The Express app enforces a 20 KB JSON body limit and parses cookies. Protected business routes, CSRF defenses, login lockout, and live database checks remain future work.

## Development sequence

1. Receive the owner's ER model and database specifications (received).
2. Review and structure the database with the owner (initial SQL prepared; MySQL execution pending).
3. Introduce domain rules and application logic incrementally, as authorized.

The initial schema is defined in `database/schema.sql` from the supplied ER model. [Database documentation](DATABASE.md) records confirmed roles, optional frosting, and other SQL choices. The root `/database` directory contains SQL assets; all application and business-rule code stays in `apps/api`. User persistence is implemented in API infrastructure. No migrations, seeds, or authentication workflows are introduced. The health route remains independent of MySQL.

The frontend placeholder runs independently, with no API proxy or backend integration.
