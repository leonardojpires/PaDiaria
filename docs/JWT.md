# JWT setup

JWT support lives in infrastructure and is consumed through an application interface by registration, login, and authorization use cases. HTTP routes, middleware, and refresh tokens are not implemented yet.

## Files

- `src/infrastructure/config/jwt.ts`: reads and validates the secret and expiry using plain TypeScript.
- `src/infrastructure/auth/jwt-service.ts`: exposes `sign(userId)` and `verify(token)` through `createJwtService()`.

The service uses `jsonwebtoken` with HS256, issuer `padiaria-api`, and audience `padiaria-web`. Verification restricts the accepted algorithm, checks signature/expiry/issuer/audience, and validates the subject and required expiry claim. It returns only `{ userId }`. Invalid tokens produce a Portuguese error.

Tokens contain the persisted user's id in `sub` and standard `iat`, `exp`, `iss`, and `aud` claims. They contain no password hash, contact information, or role. Verification establishes a signed identity claim, not current account existence or permission to perform an action. Those checks belong to later authentication and authorization work.

## Cookie transport

JWTs must be delivered through the `access_token` HttpOnly cookie. They must not be returned in a JSON body or stored in browser localStorage/sessionStorage.

`src/presentation/http/auth-cookie.ts` provides `createAuthCookie()` with `set(response, token)` and `clear(response)` helpers. Cookies use `HttpOnly`, `SameSite=Lax`, `Path=/`, and no Domain attribute. `Secure` is enabled in production, where HTTPS is required; local development supports HTTP. Cookie lifetime uses the configured JWT expiry. Set the cookie immediately after signing a fresh token. Clearing preserves the same scope and options.

The helper is wired into the authentication routes. Express parses cookies to support the current-user route. Credentialed frontend requests and CSRF protection for state-changing endpoints remain to be addressed. HttpOnly prevents JavaScript from reading the cookie; it does not itself prevent CSRF. SameSite=Lax assumes a same-site frontend/API deployment.

Reference: [Express response cookies](https://expressjs.com/en/api/response.html).

## Configuration

Set these variables in the ignored `apps/api/.env`:

```dotenv
JWT_SECRET=
JWT_EXPIRES_IN_SECONDS=900
```

Generate a secret locally and paste the output into `JWT_SECRET`:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The secret must be randomly generated and kept private. The configuration checks a minimum length of 32 bytes but cannot measure randomness. There is no fallback secret. Expiry is a positive integer in seconds; the default is 900 seconds (15 minutes).

Configuration is checked when `createJwtService()` is called. The current API and SQL CLI do not instantiate it, so they can still run before a JWT secret is configured. Later application wiring must instantiate the service during startup. This step adds only the empty example setting and does not generate or store a real local secret.

## Verification

Run `npm run test -w @padiaria/api`. Tests cover token round trips, configurable expiry, configuration errors, invalid signatures, wrong algorithms, expired tokens, wrong issuer/audience, missing or invalid claims, and invalid user ids. Existing user-domain tests also run.

Reference: [jsonwebtoken documentation](https://github.com/auth0/node-jsonwebtoken).
