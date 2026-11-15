# PaDiaria

A bakery web application with a customer assistant and an administrative dashboard. User-facing content is in Portuguese; project discussions and developer documentation are in English.

## Current stage

Dependencies and tooling are installed. The frontend has a minimal Portuguese placeholder. The backend has minimal Express startup, validated environment configuration, and a liveness endpoint. Domain and application folders remain empty.

Next, the owner will provide the ER model and database specifications. Database structure comes before domain rules and application logic.

## Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS.
- Backend: Node.js, Express, TypeScript. Only startup and configuration are implemented.
- Database: MySQL with the MySQL2 driver, without an ORM. MySQL Server is a separate prerequisite; no connection or schema is configured.
- Tooling: npm workspaces, TypeScript, Prettier. Previously installed backend support and testing dependencies remain available for later stages.

Exact dependency resolutions are recorded in `package-lock.json`.

## Local setup and commands

Use Node.js 24 or newer and npm 11 or newer. Run `npm ci` from the repository root, then `npm run dev` and open `http://127.0.0.1:5173`.

| Command                            | Purpose                               |
| ---------------------------------- | ------------------------------------- |
| `npm run dev`                      | Start the frontend development server |
| `npm run dev:web`                  | Start the frontend development server |
| `npm run dev:api`                  | Start the API in watch mode           |
| `npm run build`                    | Build both applications               |
| `npm run typecheck`                | Typecheck both applications           |
| `npm run start -w @padiaria/api`   | Run the compiled API after building   |
| `npm run preview -w @padiaria/web` | Preview the built frontend            |
| `npm run format:check`             | Check repository formatting           |
| `npm run format`                   | Format repository files               |

Start the API in a separate terminal with `npm run dev:api`. Defaults are `HOST=127.0.0.1`, `PORT=3000`, and `NODE_ENV=development`. To override them, copy `apps/api/.env.example` to `apps/api/.env` and edit it. Run commands through npm workspaces so dotenv loads the file from `apps/api`.

`GET http://127.0.0.1:3000/api/health` returns `{"status":"ok"}`. This checks HTTP liveness only. There is no database connection or frontend API integration yet.

## Structure

```text
apps/
  web/                         Frontend scaffold
  api/
    package.json               Installed backend dependencies
    tsconfig.json              TypeScript configuration
    tsconfig.build.json        Build configuration
    src/
      domain/                  Empty generic layer
      application/             Empty generic layer
      infrastructure/config/   Environment loading and validation
      presentation/http/       Express app and liveness endpoint
      main.ts                  Server startup and error reporting
database/
  migrations/                  Reserved location; no SQL defined
  seeds/                       Reserved location; no data defined
docs/
  ARCHITECTURE.md               Agreed direction and current boundary
  WORK_LOG.md                   Historical work and verification record
```

`.gitkeep` files preserve empty directories. Generated files, dependencies, and local environment files are ignored by Git.

See [architecture](docs/ARCHITECTURE.md) for the current boundary and [the work log](docs/WORK_LOG.md) for change history, including removal of the earlier backend starter.
