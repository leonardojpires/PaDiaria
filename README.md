# PaDiaria

A bakery web application with a customer assistant and an administrative dashboard. User-facing content is in Portuguese; project discussions and developer documentation are in English.

## Current stage

Dependencies and tooling are installed. The frontend provides a Portuguese customer welcome and authentication screen. The backend has Express startup, validated configuration, a liveness endpoint, a user domain, and authentication application logic. See [user domain](docs/USER_DOMAIN.md) and [authentication](docs/AUTHENTICATION.md).

The supplied ER model is translated into `database/schema.sql`. See [database structure](docs/DATABASE.md) for confirmed decisions and SQL details. Registration, login, password hashing, role authorization, and their HTTP routes are implemented. Configure JWT and MySQL in `apps/api/.env`, apply the schema, then run `npm run dev` for frontend and API development.

## Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS.
- Backend: Node.js, Express, TypeScript. Only startup and configuration are implemented.
- Database: MySQL with the MySQL2 driver and a configured connection pool, without an ORM. The initial schema targets MySQL 8.4; MySQL Server is a separate prerequisite.
- Tooling: npm workspaces, TypeScript, Prettier. Previously installed backend support and testing dependencies remain available for later stages.

Exact dependency resolutions are recorded in `package-lock.json`.

## Local setup and commands

Use Node.js 24 or newer and npm 11 or newer. Run `npm ci` from the repository root, then `npm run dev` and open `http://127.0.0.1:5173`.

| Command                            | Purpose                                   |
| ---------------------------------- | ----------------------------------------- |
| `npm run dev`                      | Start both servers with automatic refresh |
| `npm run dev:web`                  | Start the frontend development server     |
| `npm run dev:api`                  | Start the API in watch mode               |
| `npm run build`                    | Build both applications                   |
| `npm run typecheck`                | Typecheck both applications               |
| `npm run start -w @padiaria/api`   | Run the compiled API after building       |
| `npm run preview -w @padiaria/web` | Preview the built frontend                |
| `npm run format:check`             | Check repository formatting               |
| `npm run format`                   | Format repository files                   |

`npm run dev` starts both servers in one terminal. The API uses `tsx watch` to restart when backend TypeScript files or `apps/api/.env` change. Vite handles frontend updates through hot module replacement. Stop both with Ctrl+C. You can still run either server separately using `dev:api` or `dev:web`.

API defaults are `HOST=127.0.0.1`, `PORT=3000`, and `NODE_ENV=development`. To override them, copy `apps/api/.env.example` to `apps/api/.env` and edit it. Run commands through npm workspaces so dotenv loads the file from `apps/api`.

`GET http://127.0.0.1:3000/api/health` returns `{"status":"ok"}`. This checks HTTP liveness only, not database connectivity. The frontend uses the Vite `/api` proxy for authenticated requests.

The cake assistant is available at `/assistente` after sign-in. Set `GROQ_API_KEY` and `GROQ_MODEL` in `apps/api/.env` to enable chat messages. See [chat setup and behavior](docs/CHAT.md). Confirmation does not create an order or process a payment.

## Database configuration

Run `npm run db:run` from the repository root to apply `database/schema.sql` using the settings in `apps/api/.env`. For another trusted SQL file, use `npm run db:run -- path/to/file.sql` (path relative to the repository root). MySQL and the selected database must already exist; the initial schema expects an empty database. No MySQL CLI installation is needed.

Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` in `apps/api/.env` using your MySQL instance's values. The example uses localhost, port 3306, and `padiaria` for the database and user names. These are configurable placeholders; the application does not create the database or user. The password defaults to empty for local setup; supply the actual account password when configuring your instance.

`apps/api/src/infrastructure/database/pool.ts` exports a shared promise-based MySQL pool with up to 10 connections and 100 queued requests. Connections open only when a query or connection is requested. The HTTP server does not query MySQL at startup. Future infrastructure repositories can import this pool and use parameterized `execute` calls. Scripts that use it should close it with `await pool.end()` when finished.

The initial six-table schema is in `database/schema.sql`; apply it only to an empty, selected database. No migrations or seeds are included. Live database verification remains outstanding.

## Structure

```text
apps/
  web/                         Frontend scaffold
  api/
    package.json               Installed backend dependencies
    tsconfig.json              TypeScript configuration
    tsconfig.build.json        Build configuration
    src/
      domain/users/            User entity, roles, and repository contract
      application/             Empty generic layer
      infrastructure/config/   Environment loading and validation
      infrastructure/database/ MySQL pool and user repository
      presentation/http/       Express app and liveness endpoint
      main.ts                  Server startup and error reporting
database/
  schema.sql                   Initial six-table schema
  migrations/                  Reserved location; no SQL defined
  seeds/                       Reserved location; no data defined
docs/
  ARCHITECTURE.md               Agreed direction and current boundary
  WORK_LOG.md                   Historical work and verification record
```

`.gitkeep` files preserve empty directories. Generated files, dependencies, and local environment files are ignored by Git.

See [architecture](docs/ARCHITECTURE.md) for the current boundary and [the work log](docs/WORK_LOG.md) for change history, including removal of the earlier backend starter.
