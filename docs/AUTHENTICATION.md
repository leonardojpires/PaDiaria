# Authentication application logic

Authentication use cases live in `apps/api/src/application/auth`. They depend on interfaces and receive implementations through constructor injection.

## Use cases

- `RegisterUser` validates the password, hashes it, creates a `customer`, saves it through `UserRepository`, and signs a JWT for the generated user id.
- `LoginUser` finds the user by email, compares the submitted password with the stored bcrypt hash, and signs a JWT when the credentials are valid. Unknown emails and wrong passwords return the same Portuguese error. A fixed dummy bcrypt hash keeps the password-comparison work present when an email is unknown.
- `AuthorizeUser` verifies the JWT, reloads the user from persistence, and checks the user's current role against an explicit list of allowed roles. This means a role change takes effect without waiting for an existing token to expire.

The application result contains a safe user DTO and the JWT. It never contains the password hash. A future presentation layer must put the JWT in the existing HttpOnly cookie and must not return it in JSON.

## Password policy

Registration requires at least 12 characters. It does not require uppercase letters, numbers, or symbols. Passwords are limited to 72 UTF-8 bytes because bcrypt ignores input beyond that boundary. Bcrypt uses cost 12 and generates a unique salt automatically.

These choices follow current [NIST password guidance](https://pages.nist.gov/800-63-4/sp800-63b.html), the [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), and the [bcrypt implementation documentation](https://github.com/kelektiv/node.bcrypt.js/).

## Layer boundaries

- Application defines `PasswordHasher` and `TokenService` interfaces.
- Infrastructure implements password hashing with bcrypt and JWT handling with `jsonwebtoken`.
- Domain defines the `User`, roles, and `UserRepository` contract without importing application or infrastructure.
- Presentation routes and cookie wiring are not part of this step.

Role authorization uses the three roles defined in the database model: `customer`, `staff`, and `admin`. There is no implicit hierarchy. Each protected action will explicitly state which roles it accepts.

## HTTP routes

The React client calls these routes with `credentials: 'include'`. The browser stores the HttpOnly cookie; client code never reads or stores the JWT.

The presentation layer exposes:

| Route | Behavior |
| --- | --- |
| `POST /api/auth/register` | Validates request shape, registers a customer, sets the HttpOnly cookie, and returns a safe user DTO (`201`). |
| `POST /api/auth/login` | Validates request shape, authenticates, sets the HttpOnly cookie, and returns a safe user DTO (`200`). Invalid credentials return the same `401` response. |
| `POST /api/auth/logout` | Clears the auth cookie (`204`). |
| `GET /api/auth/me` | Reads the token from the cookie, verifies the current user, and returns a safe user DTO. |

Bad request shapes return Portuguese `400` errors. Duplicate registration returns `409`; server failures return a generic `500`. Request bodies are limited to 20 KB. Routes do not accept a role during registration and never return the JWT in JSON.

## Remaining work

Role protected business routes can call `AuthorizeUser` with their allowed roles. CSRF protection and credentialed frontend requests need to be addressed when deploying or integrating the frontend. The current system requirement for lockout after five failed attempts needs persistence/state design before it can be implemented correctly. Live MySQL integration is also outstanding.
