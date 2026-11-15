# Architecture direction

The agreed stack is React, Tailwind CSS, and TypeScript for the frontend; Node.js, Express, and TypeScript for the backend; and MySQL without an ORM.

The project will use domain-driven design with layered architecture. Domain and application folders remain empty. Only backend bootstrapping and configuration are currently authorized.

- `src/infrastructure/config/env.ts`: loads dotenv configuration and checks host, port, and environment with plain TypeScript conditionals. Invalid settings stop startup without printing their values.
- `src/infrastructure/database/pool.ts`: exports a shared MySQL2 promise pool using environment settings. It opens connections on demand, limits connections to 10 and queued requests to 100, and uses `utf8mb4`. Database port and nonempty host, database name, and user are checked in `env.ts`.
- `src/presentation/http/app.ts`: creates Express, applies Helmet, exposes `/api/health`, and returns a Portuguese JSON response for unknown routes.
- `src/main.ts`: starts the HTTP server and reports startup errors. Custom shutdown handling is deferred until resource cleanup or deployment requirements call for it; the process currently uses default signal behavior.

The existing TypeScript configurations build Node ESM output into `dist`. No new dependencies are needed. Request-body parsing, business endpoints, database access, and additional abstractions will be added only when required.

## Development sequence

1. Receive the owner's ER model and database specifications.
2. Review and structure the database with the owner.
3. Introduce domain rules and application logic incrementally, as authorized.

Business specifications and database schema implementation remain deferred until the ER model is provided and reviewed. Connection configuration is authorized; no migrations, seeds, queries, or repositories are introduced. The health route remains independent of MySQL.

The frontend placeholder runs independently, with no API proxy or backend integration.
