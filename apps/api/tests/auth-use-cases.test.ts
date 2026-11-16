import assert from 'node:assert/strict';
import { test } from 'node:test';
import { User } from '../src/domain/users/user.js';
import type { UserRepository } from '../src/domain/users/user-repository.js';
import type { PasswordHasher, TokenService } from '../src/application/auth/auth-ports.js';
import { RegisterUser } from '../src/application/auth/register-user.js';
import { LoginUser } from '../src/application/auth/login-user.js';
import { AuthorizeUser } from '../src/application/auth/authorize-user.js';

const persistedUser = new User({
  id: 7,
  name: 'Ana Silva',
  email: 'ana@example.com',
  passwordHash: 'stored-hash',
  role: 'customer',
});

function dependencies(user: User | null = persistedUser) {
  const calls = {
    created: [] as User[],
    hashed: [] as string[],
    compared: [] as Array<{ password: string; hash: string }>,
    signed: [] as number[],
  };

  const users: UserRepository = {
    async findById() { return user; },
    async findByEmail() { return user; },
    async create(newUser) {
      calls.created.push(newUser);
      return new User({
        id: 7,
        name: newUser.name,
        email: newUser.email,
        passwordHash: newUser.passwordHash,
        phone: newUser.phone,
        address: newUser.address,
        role: newUser.role,
      });
    },
  };

  const passwords: PasswordHasher = {
    async hash(password) {
      calls.hashed.push(password);
      return 'generated-hash';
    },
    async compare(password, hash) {
      calls.compared.push({ password, hash });
      return password === 'correct-password';
    },
  };

  const tokens: TokenService = {
    sign(userId) {
      calls.signed.push(userId);
      return `token-${userId}`;
    },
    verify() { return { userId: 7 }; },
  };

  return { users, passwords, tokens, calls };
}

test('registration hashes the password, forces customer role, saves the user, and signs its id', async () => {
  const deps = dependencies();
  const result = await new RegisterUser(deps.users, deps.passwords, deps.tokens).execute({
    name: 'Ana Silva',
    email: 'ANA@example.com',
    password: 'a secure phrase',
  });

  assert.deepEqual(deps.calls.hashed, ['a secure phrase']);
  assert.equal(deps.calls.created[0]?.passwordHash, 'generated-hash');
  assert.equal(deps.calls.created[0]?.role, 'customer');
  assert.deepEqual(deps.calls.signed, [7]);
  assert.equal(result.token, 'token-7');
  assert.equal(result.user.email, 'ana@example.com');
  assert.equal('passwordHash' in result.user, false);
});

test('registration enforces the 12-character minimum and bcrypt byte limit before hashing', async () => {
  const deps = dependencies();
  const register = new RegisterUser(deps.users, deps.passwords, deps.tokens);

  await assert.rejects(register.execute({ name: 'Ana', email: 'ana@example.com', password: 'short' }), /12 caracteres/);
  await assert.doesNotReject(register.execute({ name: 'Ana', email: 'ana@example.com', password: 'twelve chars' }));
  await assert.rejects(
    register.execute({ name: 'Ana', email: 'ana@example.com', password: '🔐'.repeat(19) }),
    /72 bytes/,
  );
  assert.equal(deps.calls.hashed.length, 0);
});

test('login verifies the stored hash and returns a safe user with a token', async () => {
  const deps = dependencies();
  const result = await new LoginUser(deps.users, deps.passwords, deps.tokens).execute({
    email: 'ana@example.com',
    password: 'correct-password',
  });

  assert.deepEqual(deps.calls.compared, [{ password: 'correct-password', hash: 'stored-hash' }]);
  assert.equal(result.token, 'token-7');
  assert.equal(result.user.id, 7);
  assert.equal('passwordHash' in result.user, false);
});

test('login returns the same error for unknown users and incorrect passwords', async () => {
  const missing = dependencies(null);
  await assert.rejects(
    new LoginUser(missing.users, missing.passwords, missing.tokens).execute({
      email: 'missing@example.com',
      password: 'correct-password',
    }),
    { message: 'E-mail ou palavra-passe inválidos.' },
  );
  assert.equal(missing.calls.compared.length, 1);

  const wrong = dependencies();
  await assert.rejects(
    new LoginUser(wrong.users, wrong.passwords, wrong.tokens).execute({
      email: 'ana@example.com',
      password: 'wrong-password',
    }),
    { message: 'E-mail ou palavra-passe inválidos.' },
  );
});

test('authorization verifies the token and checks the current persisted role', async () => {
  const staff = new User({ ...persistedUser, id: 8, passwordHash: 'stored-hash', role: 'staff' });
  const deps = dependencies(staff);
  deps.tokens.verify = () => ({ userId: 8 });
  const authorize = new AuthorizeUser(deps.users, deps.tokens);

  const user = await authorize.execute('valid-token', ['staff', 'admin']);
  assert.equal(user.role, 'staff');
  await assert.rejects(authorize.execute('valid-token', ['admin']), /permissão/);
});

test('authorization rejects a valid token when its user no longer exists', async () => {
  const deps = dependencies(null);
  await assert.rejects(
    new AuthorizeUser(deps.users, deps.tokens).execute('valid-token', ['customer']),
    /não autenticado/,
  );
});
