# Project work log

## 2026-11-17 - Create reusable Codex scaffolding prompt guide

**Request:** Analyze the codebase's technical structure and patterns, excluding its business rules, then create prompts to guide Codex in scaffolding a different project with the same architecture and stack under incremental human review.

**Analysis:** Reviewed workspace manifests and TypeScript settings; architecture/database/domain documentation; API composition, domain, application, MySQL repository, HTTP controller/route, and startup examples; frontend entry/router/API/features; and representative unit/repository tests. The reference is an npm-workspace TypeScript monorepo with a React/Vite/Tailwind frontend and a Node/Express API, layered domain/application/infrastructure/presentation responsibilities, manual constructor/factory dependency injection, and parameterized MySQL2 SQL without an ORM. The guide explicitly distinguishes stable patterns from project-specific details and current imperfections.

**Changes:** Added `docs/CODEX_SCAFFOLDING_PROMPTS.md` with a comprehensive technical reference and copy/paste prompts for repository inspection/planning, initial scaffold, MySQL foundation, one vertical feature at a time, stage review, documentation closeout, and fast controlled continuation. It excludes bakery business rules and asks the new project's requirements/ER model to be supplied separately.

**Validation:** Read the referenced representative source/docs and checked the new guide's sections, paths, stage boundaries, stack, query guidance, dependency direction, and validation instructions. No tests/build were run because this is a documentation-only task. No Prettier was run.

## 2026-11-17 - Nodemailer acceptance email

Installed Nodemailer and its TypeScript types. Added an application email contract, reusable lazy SMTP transport, Portuguese acceptance message, and recipient lookup from the order owner's stored account. Staff acceptance saves status first, sends the message, then records `accepted_email_sent_at` through a new migration. SMTP failures return an explicit result so the dashboard updates the saved status but shows an error toast and offers retry. Repeat acceptance skips email when a sent timestamp exists. Payment links remain a placeholder. Added SMTP environment examples and `docs/EMAIL.md`, including delivery/retry limitations. No external email was sent and the migration was not applied. Validation: both workspace typechecks and production builds passed; diff whitespace check passed.

## 2026-11-17 - Submit unpaid orders for staff acceptance

The owner replaced the previous payment-first flow. Customer confirmation now posts to the authenticated orders endpoint, reads the complete draft from shared API chat memory, validates current catalog selections, calculates the price on the server, and creates an unpaid `pending` order. Payment method is null; apply migration `2026-11-17-003-allow-unpaid-orders.sql`. Confirmation retries in the same active conversation reuse its recorded order ID; this receipt is in API memory and clears with cancellation/restart, like drafts. Concurrent confirmation/chat requests are guarded. A later identical purchase should start a new configuration.

The chat displays the submitted order number and awaiting-acceptance message. The dashboard reads these orders through its existing API, offers an explicit Accept action, and displays a payment-link/email placeholder after acceptance. The old payment creation/status entry point is disabled pending the new payment-link stage; the webhook remains available for already initiated legacy payments. No email is sent. Updated the project agreement to match the owner's new instruction. Validation: workspace typechecks and production builds passed. SQL was not applied; live database/browser checks were not performed.

## 2026-11-17 - Connect dashboard orders to API

Replaced demonstration orders with staff/admin API data. Added repository/service operations to list dashboard orders with customer, flavour, weight, format, price, status and creation date, and to update only the order status. Added protected dashboard listing and status routes, Portuguese loading/error states, refresh control and existing success/error toasts. Status changes update the UI only after persistence succeeds. Allowed statuses match the existing panel options; no transition restrictions were introduced. Customer order routes remain scoped to their own user. Typecheck and production build passed; live database/UI verification was not performed.

## 2026-11-17 - Recover order fulfillment while checking payment status

When Stripe returned a successful payment but the order ID was still pending, the frontend waited on webhook delivery. The authenticated status endpoint now retrieves the PaymentIntent from Stripe and, if it succeeded, runs the same transaction used by the webhook. The transaction locks the payment row, verifies test mode/currency/amount, and only creates one order. The frontend now surfaces status endpoint errors in its error toast. Typecheck passed; live Stripe/database validation remains outstanding.

## 2026-11-17 - Clarify payment result in modal

Removed test-card instructions and test wording from the payment modal. The authenticated payment status endpoint now includes the current Stripe PaymentIntent status; the modal distinguishes payment failure, approved payment awaiting webhook fulfillment, and confirmed order. The success toast and confirmation appear only after the order ID is available. Validation: typecheck passed; no live payment test was run.

## 2026-11-17 - Add payment operation toasts

Used the shared Toast component in the payment modal. Preparation and Stripe confirmation failures now show error toasts; success appears only after the authenticated status check reports the order created by the verified webhook. Typecheck and production build passed.

## 2026-11-17 - Connect Stripe Elements and verified order confirmation

Installed the official Stripe React and browser SDK packages. Replaced placeholder card inputs with the Payment Element, server-calculated total, test-card instructions, loading/error handling, and card confirmation. Added an authenticated payment status route that checks payment ownership. The frontend waits for its order ID rather than treating browser payment success as order creation. Existing webhook signature verification, amount checks, transaction and duplicate protection perform fulfillment. Added the frontend publishable-key example and updated payment setup documentation. Both workspace typechecks passed. Live Stripe/browser/database testing was not performed; configuration and migration are required.

## 2026-11-17 - Stripe payment creation and verified fulfillment

Added authenticated payment creation from the server's Ready chat draft and current database prices, card-only EUR test PaymentIntents, and a durable payment snapshot migration. Registered the raw-body webhook before JSON parsing, verified Stripe signatures, rejected live events, checked paid amount/currency, and fulfilled orders transactionally with a payment row lock and duplicate protection. Only test secret keys are accepted. Added webhook environment configuration and setup instructions in `docs/PAYMENTS.md`.

Validation: both workspace typechecks passed. No live Stripe request or database migration was run. The frontend modal remains a placeholder pending Elements integration. Identical draft/price submissions reuse the Stripe idempotency key; a separate identical repeat purchase workflow remains unsupported.

## 2026-11-17 - Simplify payment module layout

Reorganized `payment-module.ts` with grouped imports, named router handlers, clear blank-line separation, and descriptive intermediate names. Reused catalog repository instances and expanded the payment and webhook flows for readability. Kept server-side price calculation, Stripe test-mode signature checks, transaction handling, and duplicate fulfillment protection. Validation: both workspace typechecks passed; `git diff --check` was clean.

## 2026-11-16 - Add managed stock units to catalog items

**Request:** Replace vague stock quantities with a unit field and add a dashboard panel for staff/admin to manage stock units.

**Decisions:** Units are separate managed records (`name`, `abbreviation`) referenced from catalog items by `unitId`. Names and abbreviations are unique. Stock remains whole-number `INT`; no unit conversion or fractional stock is added. Customers may read units; staff/admin manage them. The catalog `unit_id` is nullable in the database to preserve existing stock values without guessing their unit. New catalog create/update requests require a valid unit.

**Backend and database changes:** Added `units` to the initial schema, unique constraints on unit name/abbreviation, and nullable restrictive `unit_id` foreign keys on flavours, frosting, and fillings. Added `database/migrations/2026-11-16-add-catalog-units.sql` for an existing database; existing rows retain their quantities and remain unassigned until staff selects the correct unit. Added the `Unit` domain entity/repository, MySQL repository, `UnitService`, catalog item unit validation, `/api/catalog/units` CRUD endpoints, request validation, response DTOs, duplicate/reference error mapping, and role access (all authenticated roles read; staff/admin write). Catalog DTOs now include `unitId`, and catalog creation/update validates the referenced unit. No seed units were added.

**Frontend changes:** Added a dashboard Units panel with local form state backed by the units API for list/create/edit/delete, confirmation before deletion, and success/error toasts. Catalog item forms require a unit selection and send `unitId`; item rows show stock with the chosen abbreviation. Existing stock rows with no unit can be edited and assigned one. Orders remain demo-only.

**Validation:** API and web typechecks and production builds passed. SQL/schema/docs were reviewed for matching table/column names and nullability. MySQL migration execution and live API integration were not run. No tests were run and no Prettier was used.

**Next step:** Apply the SQL migration once if the existing database uses the previous schema, then create unit records in the dashboard and assign units to existing catalog items.
## 2026-11-16 - Add dashboard success and error toasts

**Request:** Add success and error toast notifications to dashboard actions.

**Changes:** Added a shared accessible `Toast` component with success/error variants, an icon, dismiss button, and timed dismissal (5 seconds for success, 8 seconds for errors). Replaced inline mutation notices for catalog create/update/delete and demo order-status changes with fixed-position toasts so notifications do not alter panel layout. Catalog loading failures remain inline beside the catalog retry action.

**Validation:** Frontend typecheck, production build, and `git diff --check` passed. No browser rendering was inspected. No Prettier was used.

**Follow-up:** Moved dashboard toasts to the bottom-right corner and retained the mobile safe-area inset. Frontend typecheck and `git diff --check` passed.
## 2026-11-16 - Center confirmation dialogs

**Request:** Center the catalog deletion modal.

**Changes:** Set the native confirmation dialog to fixed positioning with zero insets and automatic margins so it centers against the viewport. Added a viewport-relative maximum height and scrolling for small screens.

**Validation:** Frontend typecheck, production build, and `git diff --check` passed. Browser rendering was not inspected.
## 2026-11-16 - Stabilize dashboard panel layout

**Request:** Fix layout position inconsistencies when switching dashboard panels.

**Changes:** Gave top-level panel headings a shared minimum height and dashboard content a consistent minimum height across sections. Scoped success/error notices to the panel that produced them and clear them when navigating between panels, preventing a catalog or order message from appearing above a different panel and shifting its content.

**Validation:** Frontend typecheck, production build, and `git diff --check` passed. Browser rendering was not inspected.
## 2026-11-16 - Connect dashboard catalog to the API

**Request:** Add dashboard API functionality, confirmation modals, and ensure frontend requests/responses match the backend contract.

**Changes:** Added `catalog-api.ts` for the existing `/api/catalog/{fillings,flavours,frosting}` endpoints. It sends cookie credentials and exact camelCase request fields (`name`, `stockQuantity`) and reads backend response envelopes (`{ items }`, `{ item }`); delete handles the backend's `204` response and backend error messages are shown to the user. Replaced catalog demo values with loading/error/empty states and API-backed list, create, full update, and delete. Added accessible native confirmation dialogs before catalog deletion and before local order-status changes. The delete dialog warns that referenced items cannot be deleted; the server's `409` response is displayed. The orders backend has no endpoints, and the owner confirmed orders should remain demo-only for now; order status changes are explicitly labeled local and make no API calls. No backend changes were needed.

**Validation:** `npm run typecheck -w @padiaria/web` and `npm run build -w @padiaria/web` passed. Checked the frontend request/response types against catalog controller contracts. Browser/API integration was not run. No tests were run and no Prettier was used.

**Limitations:** Live catalog behavior depends on the API and database being available. Order information and status changes remain hardcoded/local until the order API is implemented.
## 2026-11-16 - Staff and admin dashboard MVP

**Request:** Build the staff/admin dashboard and MVP panels with hardcoded values, consistent styling, mobile-first layout, and no API fetching.

**Changes:** Added a `/painel` route restricted in the frontend to signed-in staff/admin roles; customers return to their account page and signed-out visitors are sent to login. Added a dashboard link to the shared navbar for staff/admin. The dashboard includes an overview with sample metrics and recent orders, order management with filters and all five modeled statuses, and a catalog panel for flavours, frosting, and fillings. Catalog entries can be added, edited, and removed in local component state; order statuses can be changed locally. No fetch/API calls were added. Added responsive small-screen navigation/panels, accessible labels and state announcements, and styles using the existing purple and warm-neutral palette.

**Validation:** `npm run typecheck -w @padiaria/web` and `npm run build -w @padiaria/web` passed. Browser rendering was not inspected. No tests were run and no Prettier was used.

**Limitations:** Dashboard data is illustrative and resets when the page reloads. Local status and catalog edits do not persist and do not notify customers or the bakery.
## 2026-11-16 - Organize API composition by feature

**Request:** Organize the growing import/dependency setup in `app.ts` for maintainability.

**Changes:** Kept `app.ts` focused on Express middleware, health handling, and mounting feature routers. Added `auth-module.ts` to assemble auth use cases, JWT/cookie services, and the user repository; it returns the router plus shared authorization/cookie dependencies. Added `catalog-module.ts` to assemble catalog entities, application services, and MySQL repositories before creating the catalog router. Auth and catalog setup are grouped by feature, and the same shared auth dependencies are reused. This improves separation and readability; import grouping itself does not change runtime performance.

**Validation:** API typecheck, production build, and `git diff --check` for the changed composition files passed. No tests were run and no Prettier was used.

**Follow-up:** Standardized both feature factories to return an object with a `router` property. `app.ts` now creates the feature modules and mounts each module router consistently; it contains Express setup and composition only.
## 2026-11-16 - Separate HTTP routes from controllers

**Request:** Separate route definitions from controller logic before continuing presentation-layer work.

**Changes:** Extracted catalog request parsing, validation, application-service calls, response mapping, and error-to-status handling into `catalog-controller.ts`; `catalog-routes.ts` now maps methods and paths to controller handlers and attaches authorization middleware. Applied the same separation to authentication: request validation and use-case/cookie response handling moved into `auth-controller.ts`, while `auth-routes.ts` now contains only route mappings. Moved reusable role authorization middleware into `auth-middleware.ts`. Existing endpoint paths, response shapes, and access rules are unchanged: authenticated customers/staff/admin may read catalog items; only staff/admin may mutate them.

**Validation:** API typecheck and production build passed. `git diff --check` on the changed presentation files passed. No tests were run and no Prettier was used.

**Next step:** Continue with the next requested backend feature, keeping the same route/controller split.
## 2026-11-16 - Catalog HTTP presentation layer

**Request:** Add presentation-layer routes and request validation for filling, flavour, and frosting CRUD, following the established layered architecture and access decision.

**Changes:** Mounted catalog routes under `/api/catalog`: `/fillings`, `/flavours`, and `/frosting`, each supporting `GET /`, `GET /:id`, `POST /`, `PUT /:id`, and `DELETE /:id`. Request validation checks positive signed-INT path IDs, required names (1–255 trimmed characters), optional non-negative integer stock on create, and required stock on full update. Responses expose only id, name, and `stockQuantity`. All catalog endpoints require a valid HttpOnly-cookie JWT. Read endpoints allow `customer`, `staff`, or `admin`; create, update, and delete allow only `staff` or `admin`. Missing/invalid sessions return 401 and disallowed roles return 403. Missing items return 404, malformed requests 400, database-restricted deletion 409, and unexpected failures 500. Wired each route to its typed application service and MySQL repository in `createApp`. Added a typed application not-found error so HTTP mapping does not rely on matching error text. No frontend changes were made.

**Decision:** Staff and admin manage catalog items; customers, staff, and admins can read them. This supports customer-facing catalog access for the assistant/storefront while restricting mutations.

**Validation:** `npm run typecheck -w @padiaria/api` and `npm run build -w @padiaria/api` passed. `git diff --check` on changed source files passed. No tests were run and no Prettier was used.

**Next step:** Review the endpoints and access policy. Then API tests can be added when requested, followed by frontend admin integration as a separate step.

**Access policy clarification:** The owner confirmed customers can read catalog items. Updated GET endpoints to allow authenticated customers, staff, and admins; POST, PUT, and DELETE remain limited to staff and admins.

**Validation after policy update:** API typecheck and build passed; `git diff --check` on the route file passed.
## 2026-11-16 - Catalog CRUD application logic

**Request:** Add application logic for the filling, frosting, and flavour CRUD while preserving backend-first and layered development.

**Changes:** Added `CatalogItemService<T>` as the shared application workflow over the domain repository interface. It provides list, get-by-id, create, update, and delete operations and constructs the correct domain type through an injected constructor. Domain constructors remain responsible for name and stock validation. Get, update, and delete report a missing catalog item; create defaults stock to zero through the domain entity. Updates replace the supplied name and stock quantity. No HTTP, MySQL, or role-checking logic was added here.

**Authorization decision:** The owner confirmed that both `staff` and `admin` can manage catalog items. Enforce these roles when implementing the HTTP presentation routes, using the existing authorization use case.

**Validation:** `npm run typecheck -w @padiaria/api` and `git diff --check` for the application file passed. No tests were run and no Prettier was used.

**Next step:** Implement the HTTP routes/controllers and compose the three catalog services with their MySQL repositories, applying the `staff` and `admin` role restriction.
## 2026-11-16 - MySQL catalog repositories

**Request:** Implement the catalog infrastructure layer and repository logic for fillings, frosting, and flavours, following the existing database rules.

**Changes:** Added one shared MySQL catalog repository implementation and small typed adapters for each catalog table. The adapters use fixed table names (`fillings`, `flavours`, `frosting`); the shared implementation maps `stock_quantity` to the domain's `stockQuantity`, orders list results by ID, and supports lookup, create, update, and delete using the configured MySQL pool. Pool execution can be injected for later isolation. Inserts return entities with the database-generated id. Updates reload the stored entity and report when the requested id does not exist. Deleting an absent id is a no-op; MySQL foreign-key errors for referenced items are allowed to propagate. No duplicate-name handling was added because the schema has no name uniqueness constraint.

**Validation:** `npm run typecheck -w @padiaria/api` passed. `git diff --check` on the infrastructure files passed. No tests were run and no Prettier was used.

**Next step:** Implement catalog CRUD application use cases and decide how application errors should be translated for HTTP responses.
## 2026-11-16 - Catalog domain for fillings, frosting, and flavours

**Request:** Begin backend-first admin CRUD for fillings, frosting, and flavours by creating the domain layer only, using `docs/DATABASE.md` as the business/data reference.

**Changes:** Added a shared `CatalogItem` domain entity with the modeled name and stock quantity, optional database id, and default stock of zero. It trims and validates names to 1–255 characters, validates positive signed MySQL `INT` ids, and enforces non-negative signed `INT` stock. Added distinct `Filling`, `Frosting`, and `Flavour` domain types. Added a generic CRUD repository contract and specific repository type aliases as domain-owned interfaces; no SQL or infrastructure dependency was introduced. No timestamps, unique-name rule, stock consumption policy, or soft-delete behavior was added because the database model does not define those as domain rules. Database foreign keys continue to restrict deletion of catalog items already referenced by orders.

**Validation:** `npm run typecheck -w @padiaria/api` passed. `git diff --check` for the new domain files passed. No tests were added or run. No Prettier was used.

**Next step:** After review, implement the application use cases for catalog CRUD in `apps/api` using these entities and repository contracts.
## 2026-11-16 - Reflect authentication state in the navbar

**Request:** The navbar continued to show sign-in and account-creation actions after login and signup.

**Changes:** Updated `AppShell` to consume `useAuth` and conditionally render account and sign-out actions for an authenticated user, otherwise showing sign-in and registration. Navbar sign-out calls the shared context action, closes the mobile menu, and navigates home. Kept the application shell mounted while the initial `/me` request is pending so the navbar can update as soon as the shared state resolves. Added logout error feedback on the account screen.

**Validation:** Frontend typecheck and production build passed. No live API/browser test was run.
## 2026-11-16 - Shared authentication context and password minimum adjustment

**Request:** Reduce the password minimum, keep users signed in after signup, and use React context to coordinate authentication UI state.

**Changes:** Reduced the backend password policy and frontend registration/reset form minimum from 15 to 12 characters; the 72-byte bcrypt input limit remains unchanged. Added `AuthProvider` and `useAuth` to own initial session lookup, current user, login, registration, and logout. Wrapped the router in the provider and updated auth pages to use context actions. Successful registration now sets the returned user in shared state immediately; the API response also sets the existing HttpOnly cookie, so refreshes can restore the session through `/me`. Updated authentication documentation to the 12-character minimum.

**Validation:** Frontend and API typechecks passed; frontend production build passed. API tests could not run because the sandbox blocks Node test-runner worker creation with `spawn EPERM`, including with concurrency set to one. No Prettier was run.

**Outstanding items:** None for the requested scope.
## 2026-11-16 - Landing page and authentication frontend completion

**Request:** Complete the frontend scope with a simple landing page, consistent colors, mobile-first responsive and accessible layout, navigation, and authentication screens. Recovery and email verification were requested as UI-only because the backend has no corresponding endpoints.

**Changes:** Replaced the stale router import of the deleted `App.tsx` with real page routes and restored session lookup through `/api/auth/me`. Added a Portuguese landing page with a CSS cake illustration and a three-step explanation, responsive collapsible navigation, shared footer, and not-found page. Login and registration use the existing API adapter with cookie credentials; the UI never reads the HttpOnly token. Added account/logout screen. Added password recovery, password reset, and email verification screens that clearly say they are not connected; reset password only checks matching values in the browser and does not submit or change an account. Updated page title, description, document language, visible UI copy, focus handling, skip link, form labels, status/error announcements, and reduced-motion behavior. Used the Vite purple accent with warm neutral surfaces and responsive CSS breakpoints.

**Validation:** Frontend TypeScript check and production build passed. No browser rendering or live API integration has been verified. No Prettier was run.

**Outstanding items:** Recovery, reset, and email verification need backend endpoints and product rules before they can become functional. Landing-page order CTA currently directs customers to create an account because an order workflow is not implemented yet.
## 2026-11-16 â€” Portuguese authentication frontend and API client

**Request:** Build the frontend with the Vite starter palette, a natural visual style, mobile-first responsiveness, and an API gateway/client.

**Changes:** Replaced the placeholder with a Portuguese PaDiaria welcome and authentication screen for registration/login, plus a signed-in state and logout. Added responsive form layout, accessible labels/status/error messages, reduced-motion handling, and the Vite purple accent on a light neutral background. Added a typed auth API client for register/login/logout/current-user requests using `credentials: 'include'`; the JWT remains browser-managed in an HttpOnly cookie. Added the Vite `/api` proxy to port 3000.

**Validation:** Frontend TypeScript check and production build passed. A live browser/API integration check was not performed because it requires configured JWT and MySQL settings and the schema to be applied. No Prettier was used.

## 2026-11-16 â€” Authentication presentation layer

**Request:** Implement the HTTP presentation layer and routes for the existing authentication use cases.

**Changes:** Added register, login, logout, and current-user routes under `/api/auth`. Added request-shape checks, safe user responses, generic login errors, duplicate-email status mapping, and generic server errors. Registration ignores any client-supplied role. Tokens are set and cleared with the existing HttpOnly cookie helper, never returned in JSON. Composed the MySQL repository and authentication services in `createApp`, with repository injection available for tests. Added cookie parsing and a 20 KB JSON body limit. Installed `cookie-parser` and its type declarations.

**Validation:** Typecheck and API build passed. All 29 backend tests passed, including new route tests for registration shape/role omission, safe cookie delivery, login, logout, and current-user lookup. The sandbox initially denied Node's test worker creation; rerunning with approved test process access passed. No Prettier was used.

**Remaining:** Role-protected business routes can call the existing authorization use case. The existing five-failed-attempt lockout requirement still needs a persistence design. CSRF protection and browser credentialed requests should be addressed before frontend integration/deployment. Live MySQL route integration was not run.

## 2026-11-16 â€” Authentication application logic

**Request:** Implement registration, login, bcrypt password hashing, and role authorization while preserving layered architecture and keeping the design simple.

**Research and decisions:** Current NIST guidance requires at least 15 characters for a password used as a single authentication factor and advises against composition rules. OWASP recommends bcrypt cost 10 or higher and documents bcrypt's 72-byte input limit. The implementation therefore uses a 15-character minimum, a 72 UTF-8 byte maximum, no character-class rules, and bcrypt cost 12. Login uses a generic credentials error and performs a bcrypt comparison with a fixed dummy hash when the email is unknown to reduce user-enumeration timing differences.

**Changes:** Added application DTOs, password/token interfaces, password policy, and `RegisterUser`, `LoginUser`, and `AuthorizeUser` use cases. Added a bcrypt infrastructure adapter. Registration always creates a customer; login returns only a safe user DTO and token; authorization verifies the token, reloads the user, and checks the current stored role against an explicit allowed-role list. Installed `bcrypt` and its TypeScript declarations. No routes, controllers, cookie wiring, schema changes, or application code outside `apps/api` were added.

**Validation:** API typechecking and build passed. All 26 backend tests passed, including registration, login, generic failure behavior, role authorization, password-policy boundaries, and real bcrypt hashing/comparison. The initial sandboxed test run could not spawn Node test workers (`EPERM`); the same test command passed with approved worker-process access. `npm audit --omit=dev` reported zero known runtime vulnerabilities. No Prettier command was used.

**Remaining:** Presentation integration must put tokens into the existing HttpOnly cookie rather than JSON. Request validation, CSRF handling, login throttling, the specified five-attempt account lockout, and live MySQL integration remain separate steps.

## 2026-11-15 â€” MySQL user repository

**Request:** Implement user persistence in infrastructure, keeping all application and business-rule code inside `apps/api`, outside the root `/database` directory.

**Changes:** Added `MysqlUserRepository` implementing `create`, `findById`, and `findByEmail`. It uses the existing pool by default, prepared statements with bound values, explicit column selection, and a small row-to-entity mapper. Creation stores the provided hash, returns a new entity with the insert id, rejects already-persisted entities, and translates duplicate-email database errors. Other database failures propagate. Added repository documentation and saved the directory-boundary rule in `AGENTS.md`.

**Scope:** No schema, seed, migration, password hashing, role assignment, authentication workflow, or HTTP route changes. The repository is ready for future application wiring; no live data was inserted.

**Validation:** API typecheck and build passed. All 19 backend tests passed, including six new repository tests using an injected fake SQL executor. These cover mapping, absent records, normalized email lookup, safe parameter binding, generated ids without mutation, duplicate-email handling, and failure propagation. Live MySQL integration remains unverified. No Prettier or new dependencies were used.

## 2026-11-15 â€” HttpOnly JWT cookies

**Request:** Store JWTs in HttpOnly cookies.

**Changes:** Added a presentation-layer helper to set and clear the `access_token` cookie. Options are HttpOnly, SameSite=Lax, host-only, Path=/, and Secure in production. Cookie lifetime matches the configured JWT duration. Clearing uses the same scope without a positive lifetime. Saved the cookie requirement in `AGENTS.md` and documented transport behavior in `docs/JWT.md`.

**Scope:** No application flows, production routes, cookie-reading middleware, or browser storage logic were added. Cookie helpers will be wired into authentication later; tokens must not be returned in JSON. Same-site deployment is assumed. CSRF protection and credentialed frontend requests remain part of that integration step.

**Validation:** All 13 backend tests passed, including three HTTP tests of cookie headers, local HTTP behavior, and clearing. API typechecking and build passed. No Prettier was used.

## 2026-11-15 â€” JWT infrastructure setup

**Request:** Install and configure JWT without creating application logic. Keep implementation simple and do not use Prettier.

**Changes:** Installed `jsonwebtoken` and its TypeScript declarations. Added a plain TypeScript JWT configuration reader and a small signing/verifying service under infrastructure. Added empty secret and 900-second expiry settings to `.env.example`, plus setup instructions in `docs/JWT.md`. Updated the working agreement to record the scope now authorized.

**Decisions:** Use HS256 with a required random secret, a 15-minute default expiry, and fixed issuer/audience for PaDiaria. Tokens contain only the user id and standard JWT claims. Verification validates signatures, expiry, issuer, audience, and required claim shapes; authorization is not implemented. Secret validation occurs when the service is constructed. No real secret was generated or saved. Existing API/SQL startup remains independent of JWT until application wiring is authorized.

**Validation:** All 10 backend tests passed (five user-domain and five JWT tests). API typechecking and build passed. npm reported zero known vulnerabilities during installation. Consulted the library's official documentation linked in `docs/JWT.md`. No Prettier commands were run. No routes, middleware, application logic, hashing, refresh flows, or database changes were added.

## 2026-11-15 â€” User domain

**Request:** Start authentication work with the user domain only, keeping implementation simple. JWT will be used in a later step. Do not use Prettier.

**Changes:** Added a `User` entity with typed roles, basic validation, normalization, optional contact fields, and private password-hash storage. Added a `UserRepository` interface with find-by-id, find-by-email, and create operations. No database implementation, application workflow, JWT integration, or hashing dependency was introduced. Added domain documentation and saved the no-Prettier preference in `AGENTS.md`.

**Decisions:** New users default to customer; ids remain null until persistence. Database-managed timestamps stay outside the entity until needed. The entity accepts existing password hashes without selecting a hashing algorithm. Registration must later set roles explicitly rather than accept them from user input.

**Validation:** All five domain tests passed, covering normal and invalid inputs and password-hash serialization behavior. API typechecking and build passed. No Prettier command was run.

## 2026-11-15 â€” Connect SQL files to database configuration

**Request:** Link SQL execution to the configured database instead of requiring manual target selection.

**Changes:** Extracted shared connection settings into `infrastructure/config/database.ts` and reused them in the existing pool and a small `scripts/run-sql.ts` command. Added root/workspace `db:run` scripts. The command reads `database/schema.sql` by default or a supplied file path relative to the repository root, connects using the API environment settings, executes the file, and closes the connection. Multiple statements are enabled only on this dedicated CLI connection. Added scripts to API typechecking and updated usage documentation.

**Validation:** API typechecking and build passed. Invoked the root command with a nonexistent file to confirm argument forwarding, repository-relative path resolution, and a nonzero exit before any database connection. Did not apply SQL or modify a database; successful execution against MySQL remains unverified.

**Limits:** This command requires an existing database and MySQL account. It is not a migration runner. DDL can be partially applied on failure, and trusted SQL containing `USE` or qualified names can override the default database selection.

## 2026-11-15 â€” Structure the database from the ER model

**Request:** Begin database structuring using the owner's six-table ER diagram.

**Clarifications:** The owner confirmed roles `customer`, `staff`, and `admin`. Flavour is required for an order; frosting is optional.

**Changes:** Added `database/schema.sql` with `users`, `flavours`, `frosting`, `fillings`, `orders`, and `order_fillings`. Preserved diagram names and data types, added primary and foreign keys, email uniqueness, the composite join key, supporting foreign-key indexes, automatic timestamps, and checks for nonnegative stock/price and positive weight. Used MySQL 8.4, InnoDB, and `utf8mb4` as the SQL target. Recorded implementation choices in `docs/DATABASE.md`, including optional phone/address, required order details, default values, and restrictive deletion behavior. Updated current project guidance and documentation.

**Scope:** A standalone schema definition for an empty selected database. No database was created or modified, and no migrations, seeds, repositories, or business workflows were added. Existing system requirements were preserved.

**Validation:** Reviewed all six table definitions against the diagram and confirmed answers, including matching foreign-key types, creation order, and nullable frosting. Consulted official MySQL foreign-key and CHECK documentation linked in `docs/DATABASE.md`. No MySQL CLI was found, and the Docker engine was unavailable, so SQL execution and constraint integration tests remain pending. Application tests were not rerun because no application code changed.

## 2026-11-15 â€” Run both development servers with watch mode

**Request:** Automatically refresh both servers during development.

**Changes:** Root `npm run dev` now uses the installed concurrently package to run the API and frontend together, stopping the other process when one exits. The backend uses tsx's `watch` command with explicit includes for all backend TypeScript files and `.env`, including files not yet imported. Vite continues to handle React updates through its existing hot module replacement support. Separate development commands remain available. No dependencies were added.

**Validation:** Confirmed the installed tsx CLI supports `watch --include`. The default ports were occupied by existing servers, so verified both commands on temporary ports 3199 and 5199 without stopping existing processes. The API health request and frontend HTTP request succeeded. Touching the backend entry file triggered a logged tsx restart and successful startup. Browser-side hot module replacement was not visually tested. Stopped the temporary servers afterward. An initial temporary launch used an incorrect internal concurrently path; rerunning through its installed command shim succeeded.

## 2026-11-15 â€” Database connection configuration

**Request:** Add database configuration without migrations or seeds, keeping the code simple.

**Changes:** Added MySQL host, port, database name, user, and password settings to `env.ts` and `.env.example`. Plain TypeScript checks reject empty host/name/user and invalid port numbers. Added `infrastructure/database/pool.ts`, exporting a shared MySQL2 promise pool with 10 connections, a queue limit of 100, and `utf8mb4`. Reused the installed MySQL2 dependency. Updated the README, architecture notes, and working agreement to reflect the authorized scope.

**Behavior:** The pool opens connections on demand. No startup query, database creation, repository, migration, or seed was introduced. The existing health endpoint still checks HTTP liveness only. Local credentials belong in the ignored `apps/api/.env`; example database and user names do not provision anything.

**Validation:** Backend typechecking and build passed. A temporary check confirmed seven invalid database configuration cases are rejected and that the pool can be created and closed without opening a connection. A real MySQL connection was not verified because no configured instance was supplied.

## 2026-11-15 â€” Keep code simple

**Request:** Use simple working code while preserving scalability and maintainability.

**Changes:** Saved the rule in `AGENTS.md`, emphasizing clear responsibilities, readable code, necessary validation, and abstractions justified by current requirements. Applied it to the preceding discussion of `main.ts`: removed the shutdown flag, timeout, and signal handlers. Kept server startup and startup error reporting. Updated current architecture and setup documentation.

**Tradeoff:** The process now uses default termination behavior. Graceful shutdown will be introduced when resource cleanup or deployment requirements justify it.

**Validation:** Backend typechecking and build passed. Formatted the changed files. No new dependencies or tests were added for this small removal.

## 2026-11-15 â€” Remove Zod

**Request:** Remove Zod to keep configuration easy to understand.

**Changes:** Replaced the Zod schema with plain TypeScript variables and `if` checks. Kept the existing defaults and validation for runtime mode, nonempty host, and integer port range. Removed the dependency through npm, updating the package manifest and lockfile. Updated architecture documentation and saved the preference in `AGENTS.md`. Earlier log entries retain their historical references to Zod.

**Validation:** Both workspace typechecks and the API build passed. A temporary configuration check verified defaults, valid overrides, and rejection of seven invalid cases (nonnumeric, zero, oversized, fractional, or empty port; blank host; invalid runtime mode). npm reported zero known vulnerabilities.

> Current stage: minimal backend startup and configuration are authorized and implemented. Database implementation and business logic still await the owner's ER model. Earlier entries describe historical work.

## 2026-11-15 â€” Minimal backend bootstrapping

**Request:** Begin bootstrapping and configuration, keeping the implementation simple and communication direct.

**Changes:** Added three files: environment loading/validation, the Express application, and the server entry point. Added an environment example containing only host, port, and runtime mode. Reused the installed Express, Helmet, dotenv, Zod, tsx, and TypeScript packages. Restored backend development/build/start/typecheck scripts; root build and typecheck now cover both workspaces. Root `dev` still starts the frontend, while `dev:api` starts the backend separately.

**Behavior:** The API exposes a liveness endpoint and a Portuguese 404 response. Invalid configuration prevents startup. Startup errors are reported; termination signals close the HTTP listener with a bounded shutdown wait. No database configuration, business routes, domain rules, or use cases were added.

**Documentation:** Updated the working agreement to record explicit authorization for bootstrapping, plus the preference for concise chat updates. Updated the README and architecture document with current files and commands.

**Validation:** Both workspaces passed typechecking and production builds. A temporary smoke check started the compiled API on port 3199 and verified health JSON, Portuguese 404 JSON, and removal of the framework header. A separate startup with an invalid port exited unsuccessfully with a configuration error. The temporary server was stopped afterward. Shutdown signal handling was not independently verified on Windows. No permanent test files or new dependencies were introduced.

**Verification adjustment:** The first smoke-check assertion was affected by PowerShell's pipe encoding of the Portuguese expected text. Repeated the check using a Unicode escape in the assertion; all checks passed. The API response itself was correct.

## 2026-11-15 â€” Reduce backend to empty structure

**Request:** Remove premature specifications and all initial backend TypeScript files. Wait for the owner's ER model and structure the database before implementing business rules or application logic.

**Changes:** Removed all five backend `.ts` files (four source files and one test file), generated backend JavaScript and source maps, the environment example, proposed domain module folders, application subfolders, and layer-specific specifications. Retained installed dependencies, TypeScript configuration, and four empty generic layer directories. Updated architecture, database placeholder documentation, and the README to reflect the reduced scope. Preserved the owner's existing `docs/System/REQUIREMENTS.md`.

**Command changes:** Removed backend development, build, start, typecheck, and test commands. Root development, build, and typecheck commands now target only the frontend. Removed the Vite API proxy because no backend server exists at this stage.

**Persistent guidance:** Added the ER-model-first sequence to `AGENTS.md`. Backend source and domain scaffolding must wait until the database stage is complete and implementation is authorized.

**Validation:** Frontend typechecking and production build passed. Inspected the backend tree to verify that no `.ts` files or compiled backend output remain. No backend tests apply because its implementation and tests were removed. A bulk recursive cleanup command was blocked by the execution policy; explicit file patches and nonrecursive deletion of empty folders completed the cleanup instead.

**Next step:** Receive the owner's ER model and database specifications. No business logic will be introduced ahead of that work.

## 2026-11-15 â€” Establish working agreement

**Request:** Preserve the owner's requirement to develop the project gradually, follow best practices, retain human supervision, and document each meaningful step in detail.

**Inspection:** The workspace was empty. No existing repository guidance was found in the workspace or its parent directories.

**Changes:** Added root `AGENTS.md` as persistent repository guidance and created this log for durable records of future work.

**Decision:** Project kickoff, technology selection, and implementation remain for subsequent user-directed work. No application scaffolding or dependencies were introduced.

**Validation:** Read back the created documentation to check that it captures incremental development, supervision, best practices, and detailed documentation. No runtime tests apply to this documentation-only task.

**Next step:** Begin project kickoff with the owner to establish purpose, users, requirements, and initial scope.

## 2026-11-15 â€” Record project language rule

**Request:** Prompts will be in English, but Portuguese is the project's main language and all content presented in the UI must be in Portuguese.

**Changes:** Added a language section to `AGENTS.md`, covering visible UI copy and accessibility text. Project discussions remain in English.

**Validation:** Checked the documentation update against the request. No application UI exists yet, so no runtime tests apply.

**Outstanding items:** The regional variant of Portuguese has not yet been specified; this can be established when defining UI copy during kickoff.

## 2026-11-15 â€” Scaffold PaDiaria

**Request:** Install the initial dependencies and establish the folder structure for a React/Tailwind/TypeScript frontend, a Node.js/Express/TypeScript backend, and MySQL without an ORM, using domain-driven design and layered architecture.

### 1. Inspect the environment and setup guidance

- Read the repository working agreement and checked the existing files and Git status. The repository contained the agreement and work log, with no application implementation.
- Verified Node.js 26.13.0 and npm 11.6.0 were available. The MySQL CLI was not found on PATH; this does not prove that no server is installed elsewhere.
- Consulted the official Vite, Tailwind, Express, and MySQL2 documentation linked from the root README. Applied the Sites skill's local-only path to the requested repository scaffold.

### 2. Establish the workspace and dependencies

- Created private npm workspaces for `apps/web` and `apps/api`, with a shared lockfile and root commands to develop, build, typecheck, test, and format.
- Installed React 19.3.1, Vite 8.3.8, Tailwind 4.3.5, Express 5.3.0, MySQL2 3.24.6, and TypeScript 7.0.2, plus their supporting tools and type definitions. Exact resolutions are recorded in `package-lock.json`.
- Added Zod for environment configuration, Helmet for HTTP headers, dotenv for local environment files, tsx for backend development, Supertest for HTTP tests, concurrently for the two development servers, and Prettier for consistent formatting.
- Added strict shared TypeScript settings, EditorConfig, formatting configuration, and Git exclusions for generated output, dependencies, and credentials.

### 3. Scaffold the frontend

- Connected React and Tailwind through Vite and created a minimal Portuguese placeholder page with `lang="pt"`.
- Reserved feature folders for the customer assistant and administration dashboard, plus shared API adapters and components.
- Configured local port 5173 and a development proxy forwarding `/api` requests to the backend on port 3000.

### 4. Scaffold the backend and persistence boundary

- Established domain, application, infrastructure, and presentation layers, with `main.ts` as the composition root.
- Reserved provisional `orders` and `knowledge-base` domain folders. No domain entities or order status transitions were invented; these require domain discovery with the bakery.
- Added validated environment settings, a MySQL2 promise pool factory, server startup, and graceful shutdown handling.
- Added `/api/health` for HTTP liveness, Portuguese JSON error responses, bounded request bodies, and security headers.
- Created SQL migration and development seed locations with guidance. No schema was created, no database connection was verified, and no MySQL Server installation was performed.

### 5. Document and verify

- Added `README.md` with setup steps, commands, prerequisites, repository layout, and reference links.
- Added `docs/ARCHITECTURE.md` with layer responsibilities, dependency direction, provisional domain boundaries, and deferred decisions.
- `npm run typecheck`: passed for both workspaces, including API tests.
- `npm run build`: passed for both workspaces; generated API JavaScript and frontend assets.
- `npm test`: all four HTTP smoke tests passed (liveness/header behavior, unknown routes, malformed JSON, and oversized JSON).
- `npm audit`: reported zero known vulnerabilities at verification time.
- `npm run format`: applied consistent source and document formatting.
- `npm run dev`: both development servers started successfully. HTTP requests confirmed the frontend returned 200 with a Portuguese document language, the API health endpoint returned its expected JSON, and the same endpoint worked through the Vite proxy. Stopped the development servers after the smoke check.
- Browser rendering was not visually inspected. Verification covered builds, HTTP behavior, and development proxy wiring.

**Scope and remaining decisions:** The scaffold is ready for incremental implementation. AI and email providers, authentication, database schema, real order workflows, routing/state libraries, and production deployment are deferred to their respective tasks. The AI will collect and interpret requirements; bakery staff retain business authority. Next, establish the domain vocabulary, order lifecycle, and first use case before implementing persistence or customer workflows.
## 2026-11-16 - Keep stock-unit changes in standalone migration

**Request:** Keep new units SQL out of `database/schema.sql`; provide it as a migration for the existing database.

**Changes:** Restored `database/schema.sql` to the original ER model, removing the `units` table and catalog `unit_id` columns and constraints from the initial schema. Kept the unit table and nullable catalog references in `database/migrations/2026-11-16-add-catalog-units.sql`. Updated `docs/DATABASE.md` to distinguish the initial schema from the optional standalone migration and explain how to apply it to an existing database. The backend and dashboard unit implementation is unchanged.

**Validation:** Reviewed the schema and documentation diff and ran `git diff --check`. The SQL migration was not executed against MySQL.

## 2026-11-16 - Name the stock-unit SQL migration

**Request:** Create a standalone migration for the stock-unit extension instead of adding it to the initial schema.

**Changes:** Named the migration `database/migrations/2026-11-16-001-add-stock-units.sql`, updated the apply instructions in `docs/DATABASE.md`, and replaced the outdated migrations README with instructions for manually applying SQL files. The migration remains separate from `database/schema.sql` and has not been executed.

**Validation:** Verified migration references and ran `git diff --check`.

## 2026-11-16 - Add Order domain entity

**Request:** Implement the Order domain based on `docs/DATABASE.md`.

**Changes:** Added `apps/api/src/domain/orders/order.ts` with an `Order` entity and props type. It represents the user, required flavour, optional frosting, filling IDs, decimal weight/price, payment type, format, and status (defaulting to `pending`). It validates positive signed-INT references, unique filling IDs, DECIMAL precision/scale and documented nonnegative/positive constraints, and VARCHAR(50) lengths. Payment type, format, and status remain free-form because the database documentation does not define allowed values. No repositories, application logic, persistence, or HTTP behavior were added.

**Validation:** API TypeScript typecheck and `git diff --check` passed. No tests were run.

## 2026-11-16 - Add Order repository and MySQL persistence

**Request:** Implement the Order infrastructure and repository after the Order domain step.

**Changes:** Added the `OrderRepository` interface and `MysqlOrderRepository`. The repository maps MySQL rows and `order_fillings` into the Order domain, supports lookup by ID and customer, and persists create/update order data. Create/update use a transaction so changes to the order and its filling links are atomic. Delete issues a direct order delete and leaves foreign-key behavior to the schema; it does not silently remove join rows. The repository accepts a pool-like dependency for consistency with other MySQL repositories.

**Validation:** API typecheck and `git diff --check` passed. The initial typecheck caught a readonly/mutable filling ID mismatch in entity reconstruction; it was fixed by copying the IDs. No tests or live database checks were run.

## 2026-11-16 - Add Order application service

**Request:** Implement application logic for the Order domain.

**Changes:** Added `OrderService` with list-by-user, get, create, update, and delete operations. The service creates and validates domain entities, checks existence before update/delete, and maps missing records to `OrderNotFoundError`. It delegates persistence to `OrderRepository`. It adds no role checks, status transitions, price calculation, stock deduction, or notifications because those rules are not defined in `docs/DATABASE.md`; these concerns can be specified before HTTP/chatbot integration.

**Validation:** API typecheck and `git diff --check` passed. No tests were run.

## 2026-11-16 - Record chatbot and payment ownership rules

**Request:** Update repository instructions for the chatbot and order/payment responsibilities.

**Changes:** Added an `AGENTS.md` section stating Groq guides the conversation and gathers order details but does not create or persist orders; the chatbot asks the customer to confirm; Stripe handles payment; and the backend creates the order only after verifying payment success from a trusted Stripe result. No code behavior was changed.

**Validation:** Reviewed the instruction changes and ran `git diff --check`.

## 2026-11-16 - Add Order HTTP presentation and routes

**Request:** Implement the Order presentation layer and routes, leaving Groq work for a later step.

**Changes:** Added an Order controller, router, and module; mounted `/api/orders`. Added authenticated `GET /api/orders` and `GET /api/orders/:id` routes. The auth middleware now exposes its already-authorized user in `response.locals`, allowing the controller to return only that user's orders and conceal another user's order as not found. No create/update/delete HTTP route was added: the project instructions require order creation only after trusted Stripe payment verification, and Stripe payment handling is not implemented in this step. No Groq code was touched.

**Validation:** API TypeScript typecheck and `git diff --check` passed. No tests or live API/database checks were run.

## 2026-11-16 - Complete chatbot message logic

**Scope:** Reviewed AGENTS.md, REQUIREMENTS.md, DATABASE.md and the unfinished ChatService. Implemented the backend message service and a Groq interpreter adapter. No routes, frontend, Stripe flow, order writes, pricing, stock deductions or email confirmation workflow were added.

**Behavior and contract:**
- Keep one session per authenticated user ID in a shared ChatService instance. The future HTTP composition must reuse that instance and obtain the ID from authentication, never from the request body. Memory is process-local, lost on restart, and has no expiry or cross-process synchronization.
- Call send(userId, message, selection?). Only the latest message or answer is needed; the server owns the draft and pending specification. Empty message is allowed with an explicit selection. Checkbox answers are numeric IDs or arrays: exactly one flavour, at least one unique filling, at most one frosting. An empty array skips frosting only. Text selections handle weight, format and payment type; plain messages interpreted as answers also work for those text fields.
- Answering returns plain Portuguese text. Informational questions during configuration preserve the pending question and draft. Questioning returns one specification, input kind, checkbox cardinality/optionality and catalog options. Ready returns the accumulated typed draft and requests confirmation; repeated confirmation remains Ready and explicitly reports that no payment or order was created. Cancellation clears the draft at any stage; cancel and start again to replace a completed draft.
- Replaced keyword order detection with a structured interpreter dependency. GroqChatInterpreter uses the installed SDK, a caller-supplied client/model, JSON output and runtime response validation. Wire its bound interpret method into ChatService at composition time. No credentials, model default or live provider setup was introduced. Groq receives only the latest message and server draft/state, not user identity or frontend-supplied history. It has no persistence capability.
- Validate IDs against catalog repositories, reject duplicates and excessive single selections, and validate positive DECIMAL(8,2)-compatible weight in kilograms (comma or period accepted). Format/payment type remain free text up to 50 characters, as documented. Catalog items are not filtered by stock: no stock-to-order availability rule has been specified.
- Guard missing specification indexes to fix strict TypeScript errors. Return copied drafts; commit state only after validation/provider/catalog calls succeed. Reject overlapping requests for the same user so asynchronous answers cannot corrupt the pending step; other users remain independent.

**Business questions:** The owner confirmed that at least one filling is required and cake weight is expressed in kilograms (kg). Implemented both rules, including the Portuguese weight prompt and rejection of empty filling selections. Changing individual fields after Ready and authoritative bakery knowledge for general answers remain unspecified. Groq is instructed not to invent bakery facts; a real knowledge source is not implemented.

**Validation:** Both workspaces pass npm run typecheck. Six new tests pass, covering complete draft collection, Ready behavior, questions during configuration, user isolation, copied drafts, invalid choices/weight, catalog rollback, concurrent requests, provider failure recovery, and Groq response validation with a mocked HTTP transport. The full API run reports 34 passing and one unrelated failing registration test: it performs a valid registration and then incorrectly expects zero hash calls (auth-use-cases.test.ts:92). Left authentication code/tests unchanged. Initial tests were blocked by sandbox spawn EPERM; reran with execution permission. A subsequent name-filter attempt was not applied by the npm script and reran the full suite with the same result. No live Groq or database request was made. No Prettier was run.

## 2026-11-16 - Simplify chatbot code without changing features

**Request:** Simplify ChatService and GroqChatInterpreter while preserving all existing behavior.

**Changes:** ChatReply now extends the shared ChatContext instead of repeating its fields. Added a shared selection type and a single typed ID check for users and catalog choices. Split answer handling into validation (returning a typed draft update) and acceptance (applying that update and advancing one step). Early returns separate catalog and text validation, reducing nesting and removing the unchecked number-array cast. Groq response validation now uses a named type guard with separate intent/message checks, removing the intent cast and sharing one invalid-response error path. Kept the SDK request and prompt unchanged. This refactor prioritizes readable responsibilities over minimizing line count.

**Preserved behavior:** All three states, pending questions during informational answers, per-user memory, cancellation, confirmation without order/payment side effects, checkbox cardinality, required fillings, optional frosting, kilograms and decimal validation, text limits, catalog existence checks, copied drafts, commit-on-success behavior, and overlapping-request protection. Public constructor and send/interpret call contracts remain compatible. No dependencies or features were added or removed.

**Validation:** npm run typecheck passed for both workspaces. All six existing chat-service and Groq-adapter regression tests passed using node --import tsx --test with the two test files. No live Groq call was needed because the SDK integration is unchanged. The previously documented unrelated registration-test failure was not revisited. No Prettier was run.

## 2026-11-16 - Rewrite chatbot flow for readability using official examples

**Request:** Revisit the design after the owner found the previous refactor difficult to understand. Read official documentation and public repositories, then rewrite the logic without adding complexity or removing features.

**Sources actually reviewed:**
- Groq text generation documentation: https://console.groq.com/docs/text-chat
- Groq structured outputs documentation: https://console.groq.com/docs/structured-outputs
- Official public TypeScript SDK repository, including its Usage and error-handling examples: https://github.com/groq/groq-typescript
- Official public cookbook index and its conversational chatbot implementation: https://github.com/groq/groq-api-cookbook/blob/main/tutorials/01-quickstart/groq-quickstart-conversational-chatbot/main.py

These sources demonstrate a direct completion request with system/user messages and reading the returned message. JSON object mode does not guarantee the application's field types or allowed intent values, so the adapter retains explicit checks. The cookbook is a general Python console chatbot; its historical model name, full chat-history loop and settings were not copied into this application. The cake rules and server-owned draft flow are project-specific code, not code supplied by Groq. No framework, schema library, tool-calling mechanism or extra dependency was introduced.

**Rewrite and reading guide:**
1. Read ChatService.send from top to bottom. It checks input, loads the user's draft, interprets a chat message (or accepts a submitted selection), handles cancellation/questions/confirmation, saves a valid answer, and returns the next question.
2. Memory now stores just one draft per user who has begun cake configuration. There is no Session object, stored state or step counter. No draft means Answering; an incomplete draft means Questioning; a complete draft means Ready. The first undefined field in the ordered specification list determines the next question. A null frosting is an answered question, meaning no frosting.
3. saveAnswer validates and assigns the relevant field directly. It does not return a partial update for Object.assign. nextQuestion builds the response, and catalog selects the appropriate repository. Removed the separate process, accept, ready and validateAnswer call chain, along with the custom ID type guard. Catalog options use an ordinary loop.
4. GroqChatInterpreter.interpret reads as a single sequence: call the SDK, require a completed response, parse JSON, check the fields, and return an allowed intent. Removed the custom response type guard and used a switch over the five supported intents. The request parameters and Portuguese instructions retain their existing behavior.

**Preserved guarantees:** Public call signatures and reply fields, catalog selection rules, at least one filling, optional frosting, weight in kilograms, free-form format/payment type, question interruptions, cancellation, Ready confirmation, and per-user isolation remain. Draft copies and the per-user busy guard remain because they prevent failed/overlapping requests and response mutation from changing saved answers. Drafts are committed only after building the next reply succeeds. No payment or order creation occurs. Asking a question while configuring returns Answering for that reply without discarding the pending draft.

**Validation:** Both workspaces pass npm run typecheck. All eight focused chatbot/adapter tests pass. Added regression coverage for Ready after informational questions, cancellation from Ready, rejecting selections outside Questioning, nested draft isolation, checkbox metadata, text limits/trimming, invalid JSON field types/intents, empty responses and truncated completions. The first typecheck exposed a union-narrowing issue in catalog validation; rejecting string selections before building the numeric ID list fixed it without a cast. Reviewed the rewrite against temporary copies of both previous files. git diff --check passed. No Prettier, live Groq request, database write or unrelated authentication change was performed. The previously recorded full-suite registration-test failure remains outside this task.

## 2026-11-16 - Make ChatService easier to read

**Request:** Make a focused readability pass with spacing, clearer names, separate validations and a few important comments, preserving application behavior.

**Changes:** Added blank lines between logical blocks and expanded compact branches with braces. Renamed busy to processingUsers, field to specification, ids to selectedIds, catalog to getCatalogRepository, and ambiguous response/text variables to assistantMessage, interpretation, confirmationMessage, answerText and weightInKg. Trim incoming messages once. Split message type/length/presence validation, catalog ID validity/duplicates/selection counts/existence checks, and weight syntax/range checks into explicit blocks. Text specifications now return after assignment instead of nesting the weight logic. Added short comments explaining concurrent-request protection, retaining drafts during questions, saving only after successful processing, and kilogram input syntax. No new abstraction or dependency was introduced. Kept copying and the concurrent-request guard because they protect existing behavior. GroqChatInterpreter and tests were unchanged.

**Validation:** Both workspaces passed npm run typecheck. All eight existing focused chat-service/Groq-adapter tests passed, covering the flow, validation, question interruptions, user isolation, cancellation, confirmation, failure rollback and concurrent requests. git diff --check passed. No Prettier or live external requests were used. The previously documented unrelated registration-test failure was not revisited.

## 2026-11-16 - Connect the cake assistant frontend and HTTP API

**Request:** Build the frontend and connect the existing chatbot logic, following the agreed behavior and readable-code preferences. Used the Sites skill's local-only workflow for the existing React/Express repository; no deployment or framework change.

**Backend:** Added chat-module and chat-routes, mounted under /api/chat. The module creates one shared ChatService with the existing MySQL catalog repositories and Groq interpreter. POST /messages accepts only the latest message/selection; middleware supplies the signed-in user ID. GET / restores the current draft/question without Groq. Added ChatInputError to distinguish expected validation errors (400) from unavailable dependencies (503); provider/database details stay private. Responses disable caching. GROQ_API_KEY and GROQ_MODEL are server-only optional settings documented in .env.example; missing settings make messages unavailable without breaking other routes. Configured a bounded SDK request timeout and disabled SDK retries. Added only the small current() read operation to the service; payment/order behavior is unchanged.

**Frontend:** Added the protected /assistente route, chat API client, readable Conversation/ChatQuestion components and responsive styles matching the existing site. Added navigation/account links and made signed-in landing CTAs open the assistant. Includes plain-text messages, checkbox selection with the agreed cardinality, required fillings, optional frosting, text answers for kg/format/payment type, draft summary using catalog names, confirmation, cancellation, empty-catalog feedback, loading/error states and retry/reload controls. Inputs use labels, fieldsets/legends, keyboard-accessible native controls and Portuguese status/error messages. React renders assistant output as text. Cookie credentials are used; no JWT access or browser token storage was introduced. The browser sends no history/draft/user identity. Informational answers preserve the active question through a subsequent server read; loading the page restores the draft. Transcript display is local component state only. Added docs/CHAT.md and linked it from README.

**Validation:** npm run typecheck and npm run build passed for both workspaces. All 11 focused chat-service, Groq-adapter and HTTP tests passed. New HTTP tests use real Express/Supertest with test dependencies to verify missing-cookie rejection, rejecting client identity/history and malformed selections, per-user isolation, draft continuity through a complete cake flow, read-after-question recovery, cancellation, no-store responses and safe provider errors. Full createApp smoke check returned health 200 and unauthenticated chat 401 without database/Groq calls. Local Vite served /assistente and its React module with HTTP 200; stopped the owned preview afterwards. git diff --check passed. No Prettier was run.

**Limits and follow-up:** Browser automation was unavailable; visual/mobile and keyboard walkthroughs are documented for manual verification. No live Groq or MySQL integration was exercised, no secret was read or written, and no order/payment operation was added. Configure GROQ_API_KEY/GROQ_MODEL and the existing database to use the live assistant. Memory remains per API process and clears on restart; transcript history is not persisted. The previously recorded unrelated registration-test failure was not changed or rerun.

## 2026-11-16 - Add separate SQL development seeders

**Request:** Create different database seeders; the owner clarified that these must be SQL files directly. Confirmed the interrupted TypeScript seeder attempt was no longer present before proceeding. No TypeScript runner or new package command was added.

**Changes:** Added database/seeds/01-units.sql, 02-flavours.sql, 03-fillings.sql, 04-frosting.sql and 05-users.sql. Each uses one INSERT ... SELECT with NOT EXISTS to skip existing data on sequential reruns. The catalog examples contain five flavours, four fillings and three frostings, each with sample stock of 20 kg. Unit references are resolved from the existing Quilograma/kg record; no IDs are hard-coded. Units are skipped on existing name/abbreviation matches; conflicting unit pairs require manual resolution and cannot silently relabel catalog stock. Existing user emails are skipped without changing roles or passwords. Optional demo accounts cover customer/staff/admin and store a bcrypt cost-12 hash for the documented development-only password. No order records, deletes, truncations or automatic execution were introduced.

**Documentation:** Replaced the seed placeholder README with prerequisites, individual db:run commands, demo accounts, sample-data meaning and rerun limitations. Updated DATABASE.md to distinguish optional development seeds from the schema/migration, which still create no seed values. Catalog seeding requires the stock-unit migration; users-only seeding requires just the users table. Each file is an atomic InnoDB insert statement, but separate file executions are not one transaction. Concurrent catalog seeding is unsupported because catalog names have no unique constraint.

**Validation:** Checked all five files contain one INSERT and NOT EXISTS and no destructive statements; verified the SQL bcrypt hash matches the documented demo password using the installed bcrypt package. Reviewed table/column names and foreign-key lookup against schema and migration. git diff --check passed. SQL was not executed against MySQL and no database was populated in this task. No Prettier was run.

## 2026-11-17 - Ground chat answers in catalog and remove payment choice

**Request:** Fix raw frostingId output and unsupported flavour availability claims; remove payment selection from chat as the owner specified that choice belongs in the payment area.

**Changes:** Removed paymentType from the chat draft and question sequence; format now completes the draft. The interpreter receives a fresh, Portuguese-labelled snapshot of flavour/filling/frosting names on every text message. Catalog intent replies are assembled from that snapshot; generated availability prose is ignored, and absent names are described as not in the catalog. The prompt treats catalog as the only item source and avoids equating catalog presence with stock. Added a fallback replacing leaked internal field names. Updated UI, tests and CHAT.md.

**Validation:** Typecheck and production builds pass. Focused tests now cover current catalog snapshots, database-derived catalog replies, missing items and field-name cleanup; latest test execution could not run due the environment's approval usage limit. No live Groq request was possible.

## 2026-11-17 - Report Groq network failure clearly

**Request:** Resolve the assistant connection error caused by ENOTFOUND api.groq.com.

**Finding:** This DNS error means the API runtime cannot resolve Groq's hostname. It is a network/DNS issue; invalid credentials would return an HTTP authentication response instead. Catalog/text selections already skip Groq in ChatService; starting the conversation and plain-language chat messages require the provider.

**Changes:** Catch the SDK's APIConnectionError and return a short Portuguese message asking the user to check internet connectivity. Removed console.log(error), which printed the full SDK stack and nested cause, and log only the error type. Added regression tests for the connection error mapping and HTTP response. No bypass or fabricated assistant intent was added.

**Validation:** npm run typecheck passed. Production build and git diff --check passed. Tests were not run because the same approval usage limit blocked their execution. Live DNS and Groq access remain unverified from the user's machine.

## 2026-11-17 - Add cake review modal before payment

**Request:** Add a payment-related confirmation modal to the chat and connect the Ready confirmation button.

**Changes:** The Ready button opens the existing accessible native-dialog ConfirmationModal with the selected flavour, fillings, frosting, kg weight and format. Updated its description to accept React content so the cake summary can be a labelled list. The modal tells the customer that payment method is chosen later and that this confirmation neither charges nor creates an order. Its confirm action adds a clear local assistant acknowledgement and closes the modal; it does not call the chat API or simulate payment/order state. Cancel and Escape close it.

**Validation:** Both workspace typechecks and production builds pass. No payment API, order persistence or automated UI test was added.

## 2026-11-17 - Add payment details modal placeholder

**Request:** Replace the previous review dialog with a payment modal using familiar Stripe-style checkout inputs, without implementing Stripe.

**Changes:** Added a dedicated PaymentModal and connected the Ready button to open it. It displays the cake summary, offers card and Multibanco choices, and shows disabled card-number, expiry and security-code fields. It explains that payment is unavailable; the continue button is disabled. No card data is collected or sent, and no payment/order API is called. The fields are a UI placeholder pending Stripe Elements/Checkout integration.

**Validation:** Both workspace typechecks and production builds passed. No payment request or order write was performed.

## 2026-11-17 - Begin catalog pricing workflow

The owner approved proceeding with the recommended formula: total = weight in kg × base price per kg + fixed selected flavour, filling and optional frosting add-on prices. The requested survey feature is not available among this session's tools; no survey was sent.

Added `database/migrations/2026-11-17-001-add-catalog-prices.sql` with nonnegative EUR prices for catalog items and one base price-per-kg row. Updated development catalog seed SQL with sample fixed add-on prices. This is only the database groundwork. API domain/repository/controller, staff/admin price editing, customer draft price display, and payment/order integration are not yet implemented. The existing SQL runner must apply the stock-unit migration before catalog seeders; the new pricing migration must also be applied before the modified catalog seed files, otherwise their price column is missing. No SQL was run against a database.

## 2026-11-17 - Complete cake pricing workflow

**Request:** Finish pricing across the backend layers and frontend, including catalog prices, price-per-kg management, migration and SQL seeders.

**Changes:** Added validated EUR `price` values to the catalog domain model and MySQL catalog repository reads/writes. Catalog API responses include prices; create/update requests validate nonnegative amounts with at most two decimal places. Added a small price-per-kg repository, application service, and authenticated API: customers/staff/admin can read the base rate; staff/admin can change it. The dashboard now edits each flavour, filling and frosting add-on price and the base rate per kg.

The customer chat uses the loaded catalog prices to show an interim subtotal and a rounded estimate using `weight in kg × base price per kg + selected fixed add-ons`. The estimate is repeated in the confirmation modal and is explicitly informational. No price is persisted with the draft, no Stripe work or order creation was added, and any future payment endpoint must calculate from database prices again. Added a base-rate development seeder and documented the migration/seeder order, sample prices, and rerun behavior. Updated `docs/CHAT.md` and `docs/DATABASE.md` to match the implementation.

**Validation:** `npm run typecheck` and `npm run build` passed for both workspaces, and `git diff --check` reported no whitespace errors. The SQL migration/seeds were not run because no live database target was confirmed. Automated tests were not added or run.

## 2026-11-17 - Show catalog prices beside chat choices

**Request:** Display each specification's price next to its name on the frontend.

**Changes:** Chat option responses now include each database-backed catalog price. The checkbox UI shows the fixed add-on price beside every flavour, filling and frosting name; the weight prompt and summary show the base price per kg. The selected specification names in the summary and confirmation modal also include their prices.

**Validation:** `npm run typecheck`, `npm run build`, and `git diff --check` passed. No database migration or tests were run.
## 2026-11-17 - Diagnose order acceptance email failure

**Request:** Resolve the SMTP delivery failure shown after accepting an order.

**Finding:** The local API `.env` has blank `SMTP_HOST`, `SMTP_USER` and `SMTP_FROM`, so Nodemailer cannot build a valid outgoing email. The checked-in `.env.example` also contained credential-looking values and an invalid host; those have been replaced with safe placeholders and the Gmail SMTP hostname. Do not copy the previous sample password into any environment; revoke it if it was a real app password.

**Changes:** Order email failures now log the error message and safe SMTP diagnostic fields (`code`, `command`, `responseCode`) with the order ID. This helps distinguish configuration, DNS, connection and SMTP rejection errors without logging SMTP credentials. No SMTP values were added to `.env`.

**Validation:** API TypeScript typecheck and `git diff --check` passed. No message was sent because the local SMTP host, account and sender are not configured.

**Follow-up:** The local SMTP values now pass format checks, while the runtime still reported the generic configuration error. Improved the validation message to identify only the invalid/missing setting names, which should expose stale or overridden runtime values without logging secrets.

## Order payment link
Added authenticated accepted-order payment preparation using the stored order total, a frontend payment route reusing Stripe Elements, and APP_URL-based email links. Verified Stripe success marks the existing order as card paid without creating another order. Test keys remain required. Live SMTP/Stripe delivery was not exercised.

## Fix missing acceptance email payment link
The previous edit calculated paymentUrl but left the placeholder sentence in the email body. Replaced that sentence with the actual order payment URL. Existing delivered emails cannot change; the correction applies to newly sent emails. API typecheck passed. No email was sent during validation.

## Preserve the session on payment links
Aligned the email URL default and local localhost APP_URL with Vite?s 127.0.0.1 hostname. Cookies are scoped to the hostname, so localhost links cannot reuse a 127.0.0.1 login. The payment page now waits for authentication loading and only asks signed-out users to log in. Existing email links retain their original hostname.

## Fix payment preparation conflict
Removed payment_type=card as a payment preparation blocker: the method is not proof of payment. Accepted status is still required, and Stripe idempotency preserves the same payment intent. The frontend now displays the API failure reason. Both workspace typechecks passed. Live Stripe was not exercised.
## Route Stripe payments to the payment module

**Finding:** `app.ts` mounted a catch-all 409 response at `/api/payments` instead of the Stripe payment router. Therefore every payment request returned 409 before order status or Stripe was checked.

**Change:** Mounted `payments.router` at `/api/payments`; the verified webhook route remains mounted separately.

**Validation:** API typecheck and `git diff --check` pass. Restart the API before trying payment again.

## Payment page ownership and paid status
Removed the stray page heading. The payment page checks whether the signed-in user can retrieve the order and shows the shared 404 page when the order is unavailable, including for another user's order. Verified Stripe fulfillment now sets the existing order payment type and status to in_progress within its transaction. Typechecks pass.

## Fix payment UI text encoding
Replaced mojibake Portuguese copy in the payment modal with UTF-8 text and removed empty separators when the order page shows no cake specification details. UTF-8 saved explicitly; workspace typechecks passed.

## Dashboard paid orders overview
Dashboard order data now includes a paid flag derived from the payment method saved only after verified Stripe success. The overview lists paid orders with customer, cake, and price, linking each row to its order details. Typechecks and diff whitespace checks pass.

## Show recent payments as dashboard notifications
Updated the overview to present paid orders as payment received notifications, including customer, order, cake and amount. The section is capped at the five most recent paid orders and links each notification to its order. Web typecheck and diff check pass.

## Admin-only order deletion
Added an admin-role-only DELETE /api/orders/:id route, with order ID validation and 204/404 responses. Added a destructive confirmation dialog and delete action to the dashboard order details; successful deletion updates the visible list and uses the existing toast styling. Staff and customers cannot call the endpoint. Workspace typechecks and diff check pass.

## Hide order deletion from staff
Passed the authenticated role to the dashboard and render the delete action only for admins. API remains admin-only. Web typecheck and diff check pass.

## Admin-only users panel
Added GET /api/admin/users with server-side admin-only authorization and a response limited to name, email, and account creation date. Added an admin-only dashboard panel and navigation item; staff do not receive the nav entry and cannot access the endpoint. Typechecks and diff check pass.

## Admin user removal and wider user list
Expanded the user rows with a wider name column. The admin users API reports whether each user has orders; the UI disables removal for those users and explains why. Added admin-only deletion with a typed ELIMINAR confirmation word and database FK protection. Workspace typechecks and git diff --check pass.

## Keep user list table consistent
Changed user entries to a consistent three-column table for name, email, and creation date. Clicking a row expands its actions; only then is the delete option or the cannot-delete explanation shown. Typecheck and diff check pass.

## Match user table to dashboard panel styling
Styled the table header and expandable user rows with the same borders, rounded corners, spacing, backgrounds, and hover treatment used by dashboard order cards. Typecheck and git diff --check pass.

## Match order row styling in users table
Updated user entries to match the supplied order row design: ID column, stacked name/email summary, right-aligned creation timestamp, compact height, matching borders, and hover state. Removed the separate table header to mirror the order list. Web typecheck and diff check pass.

## Match delete button to order action row
Changed the expanded user delete action to a full-width, bordered row button matching the order deletion control. Web typecheck and diff check pass.

## Expand customer profile and order details
Added a dedicated account page with full name, email, and authenticated customer order history. Each order displays its number, status, EUR total, flavour, fillings, optional frosting, weight, and format, with a payment link for accepted orders. Reuses existing ownership-protected order API and catalog labels, includes loading/error/empty states, and uses responsive dashboard-style cards. Both workspace typechecks and git diff --check pass. No browser verification was performed.

## Group profile orders into sections
Split the account order history into paid, pending, and rejected sections with counts and empty states. Rejected orders take precedence; remaining orders use the persisted card payment marker to distinguish paid from unpaid orders. Existing details and accepted-order payment links are retained. Workspace typechecks passed.

## Correct profile order sections and encoding
Paid orders are now determined by the post-payment statuses (in_progress/completed), since an accepted order is unpaid even though it has a payment link. Pending groups pending and accepted orders; rejected remains separate. Corrected the garbled empty-section text. Account page validated as UTF-8; both workspace typechecks pass.

## How it works, reports, and navbar updates
Added a dedicated Portuguese how-it-works page and route with four order/payment steps. Added a dashboard reports tab with hardcoded sample metrics clearly marked as illustrative and future-only. Navbar profile link now uses a bordered box style, and the how-it-works link points to the new page. Both workspace typechecks pass.

## Profile navbar menu
Turned the boxed profile item into a toggle menu with account and logout actions. Added accessible menu state and dropdown styling. Web typecheck and diff check pass.

## Polish profile dropdown styling
Removed the literal newline escape that appeared beside the profile control and refined the profile dropdown to use the site's existing paper, purple, border, and spacing styles. Web typecheck passes.

## Customer order details page
Added /encomendas/:orderId with the current user's order data, status, total, cake specifications, and accepted-order payment link. Existing ownership-protected API returns 404 for other users' orders; the page shows the shared not-found fallback. Profile cards and verified-payment success now link to the details page. Both workspace typechecks pass; no live browser validation was performed.

## Compact profile order actions
Replaced full-width payment and details links in profile order previews with compact card and eye SVG icons, native Portuguese tooltips, and accessible labels. No customer deletion action exists or was added. Web typecheck passed.

## Restore payment text button
Restored the profile order payment action as a regular primary Pagar encomenda button. The details action remains an icon. Web typecheck passed.

## Compact left-aligned profile payment button
Reduced the profile payment button to 34px height and aligned it to the left of the action row while keeping the details icon on the right. Web typecheck passed.

## Vertically center profile order actions
Corrected the order action row to use flex item alignment, vertically centering its payment button and details icon. Web typecheck and diff check pass.

## Keep profile order actions grouped at the left
The auto right margin on the payment button separated it from the details icon. Removed that margin and aligned the action group to the left, keeping both controls vertically centered together. Web typecheck passes.

## Center profile order action controls
Updated the profile order action row to center both controls horizontally and vertically within the row, per clarification. Web typecheck passes.

## Position profile order actions vertically within card
Restored payment action to the left and details icon to the right. Both controls are positioned at the vertical midpoint of their order card, not centered horizontally. Web typecheck passes.

## Restore profile order action row
Restored the original bottom action row with payment button on the left and details icon on the right. Web typecheck passes.

## Keep order details action at row end
Aligned the profile action row to the left and gave the details icon an automatic left margin, so it stays at the far right whether or not a payment button is shown. Web typecheck passes.

## Align every profile details icon to the right
Applied an automatic left margin to the details icon within the action row, so orders without a payment button also place it at the right edge. Removed malformed leftover CSS escape text from previous alignment edits. Web typecheck passed.

## Handle Stripe form loading errors
Added Payment Element load error reporting without logging client secrets and prevents rendering a reused already-successful or canceled PaymentIntent. A 400 session response alone does not establish the Stripe cause; its response body or newly logged message is needed. Both typechecks passed.

## Fix terminal Stripe intent initialization
The order payment creation endpoint now retrieves the live PaymentIntent after idempotent creation, rather than relying on the replayed initial status. Existing terminal-state checks prevent returning its client secret to Elements and verified successes reconcile the existing order. Preparation errors now display the API message. Both typechecks passed; no live payment was sent.

## Declare web build tool dependencies
Vercel's web-root build could not find tsc because TypeScript was only declared at the repository root. Declared TypeScript and Node types in the web workspace and lockfile so installing the web workspace includes its build/typecheck tools. Local web typecheck passes. npm install could not reach the registry in this environment, so the existing locked versions were referenced directly.

## Configure frontend API host
Added VITE_API_URL for the deployed API base path. When unset, frontend requests remain same-origin at /api and Vite proxies them to localhost:3000 for local development. Routed auth, catalog, chat, orders, admin, and payment requests through one URL helper.

## Enable TLS for hosted MySQL
Added optional DB_SSL=true support to the shared MySQL connection configuration so the SQL runner and API can connect to providers requiring TLS. Local development defaults to false. API typecheck passed. Set DB_SSL=true for the hosted Enzonic database before rerunning migrations.

## Allow deployed frontend to call API
Added credentialed CORS for the exact origin configured by APP_URL, including OPTIONS preflight support. Production auth cookies now use SameSite=None with Secure so cross-site Vercel-to-Render requests can include the HttpOnly session cookie. Set Render APP_URL to the deployed Vercel origin (scheme and host, no /api path), then redeploy the API. API typecheck passes.

## Configure multiple frontend origins for CORS
API now accepts exact origins from APP_URL and optional comma-separated CORS_ORIGINS, supporting a stable frontend domain and explicit Vercel preview domains. CORS still returns credentials only to allowlisted origins. Set the origins in Render and redeploy the API. Typecheck passes.

## Fix Vercel refreshes on client routes

Added `apps/web/vercel.json` with a rewrite from frontend paths to `/index.html`. The React Router then resolves routes such as `/conta` and `/encomendas/:orderId` after Vercel serves the SPA entry point, avoiding the platform's 404 on direct navigation or refresh. This assumes the Vercel project root is `apps/web`, consistent with the web-workspace build setup. Configuration inspected locally; Vercel deployment behavior still needs confirmation after a redeploy.
