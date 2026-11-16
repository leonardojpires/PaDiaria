# User domain

The first authentication step consists of two files under `apps/api/src/domain/users`.

## User

`user.ts` defines the `User` entity, its input type, and the three roles: `customer`, `staff`, and `admin`.

- New users have no database id yet (`null`) and default to `customer`.
- Existing users can be reconstructed with their id and role.
- Names and contact fields are trimmed; email is trimmed and lowercased.
- Name, email, password hash, phone length, role, and existing ids are validated with plain TypeScript checks. Email validation is a basic format check, not proof that an address exists.
- Optional phone and address values become `null` when blank.
- Fields are readonly in TypeScript. Profile updates and role changes are not implemented yet.
- The password hash is stored in a private field with an explicit getter. Normal JSON serialization and object spreading do not include it. The future HTTP layer should still map users to explicit response objects.

The constructor expects an already-generated hash. It does not hash passwords or prove that the supplied string is a cryptographic hash. A future password service will generate and verify hashes; never pass plaintext into this entity. The database `password` column will map to `passwordHash` in the repository.

The optional role is for trusted application code and reconstructing stored users. The registration use case always chooses `customer` rather than accepting a client-supplied role. Role names alone do not grant permissions; the authorization use case compares the current persisted role with an explicit allowed-role list.

`created_at` and `updated_at` remain database-managed metadata. They are not included in the domain because no current behavior uses them.

## UserRepository

`user-repository.ts` defines a small interface for finding a user by id/email and creating a user. Missing lookups return `null`; creation returns a user with its assigned id. The [MySQL implementation](USER_REPOSITORY.md) lives in infrastructure and maps duplicate-email errors from the database constraint.

There are no Express, MySQL, JWT, bcrypt, or environment imports in the domain. Repository, JWT, and bcrypt implementations live in infrastructure; registration and login orchestration lives in application.

## Verification

Run `npm run test -w @padiaria/api`. Five tests cover normalization/defaults, existing users, optional contact data, invalid inputs, and password-hash exclusion from ordinary serialization. API typechecking and build also pass.
