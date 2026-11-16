# Authentication application logic

Authentication use cases live in `apps/api/src/application/auth`. They depend on interfaces and receive implementations through constructor injection.

## Use cases

- `RegisterUser` validates the password, hashes it, creates a `customer`, saves it through `UserRepository`, and signs a JWT for the generated user id.
- `LoginUser` finds the user by email, compares the submitted password with the stored bcrypt hash, and signs a JWT when the credentials are valid. Unknown emails and wrong passwords return the same Portuguese error. A fixed dummy bcrypt hash keeps the password-comparison work present when an email is unknown.
- `AuthorizeUser` verifies the JWT, reloads the user from persistence, and checks the user's current role against an explicit list of allowed roles. This means a role change takes effect without waiting for an existing token to expire.

The application result contains a safe user DTO and the JWT. It never contains the password hash. A future presentation layer must put the JWT in the existing HttpOnly cookie and must not return it in JSON.

## Password policy

Registration requires at least 15 characters. It does not require uppercase letters, numbers, or symbols. Passwords are limited to 72 UTF-8 bytes because bcrypt ignores input beyond that boundary. Bcrypt uses cost 12 and generates a unique salt automatically.

These choices follow current [NIST password guidance](https://pages.nist.gov/800-63-4/sp800-63b.html), the [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), and the [bcrypt implementation documentation](https://github.com/kelektiv/node.bcrypt.js/).

## Layer boundaries

- Application defines `PasswordHasher` and `TokenService` interfaces.
- Infrastructure implements password hashing with bcrypt and JWT handling with `jsonwebtoken`.
- Domain defines the `User`, roles, and `UserRepository` contract without importing application or infrastructure.
- Presentation routes and cookie wiring are not part of this step.

Role authorization uses the three roles defined in the database model: `customer`, `staff`, and `admin`. There is no implicit hierarchy. Each protected action will explicitly state which roles it accepts.

## Remaining integration

HTTP request validation, controllers/routes, cookie setting, cookie reading, CSRF handling, login throttling/account lockout, and live MySQL integration remain separate work. The current system requirement for lockout after five failed attempts needs persistence/state design before it can be implemented correctly.
