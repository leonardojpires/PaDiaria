import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Pool } from 'mysql2/promise';
import { User } from '../src/domain/users/user.js';
import { MysqlUserRepository } from '../src/infrastructure/database/mysql-user-repository.js';

const storedUser = {
  id: 12,
  name: 'Ana Silva',
  email: 'ana@example.com',
  password: 'test-password-hash',
  phone: null,
  address: null,
  role: 'customer',
};

function fakeDatabase(result: unknown, error?: Error) {
  const calls: { sql: string; values: unknown[] }[] = [];
  const database = {
    async execute(sql: string, values: unknown[]) {
      calls.push({ sql, values });
      if (error) throw error;
      return [result, []];
    },
  } as unknown as Pick<Pool, 'execute'>;

  return { database, calls };
}

test('findById maps database fields into a User without exposing its hash in JSON', async () => {
  const { database, calls } = fakeDatabase([storedUser]);
  const user = await new MysqlUserRepository(database).findById(12);

  assert.ok(user instanceof User);
  assert.equal(user.id, 12);
  assert.equal(user.passwordHash, storedUser.password);
  assert.equal(user.role, 'customer');
  assert.equal(user.phone, null);
  assert.deepEqual(calls[0]?.values, [12]);
  assert.equal(JSON.stringify(user).includes(storedUser.password), false);
});

test('lookups return null when no user exists', async () => {
  const { database } = fakeDatabase([]);
  const repository = new MysqlUserRepository(database);
  assert.equal(await repository.findById(99), null);
  assert.equal(await repository.findByEmail('missing@example.com'), null);
});

test('email lookup normalizes input and binds it as a parameter', async () => {
  const { database, calls } = fakeDatabase([storedUser]);
  const repository = new MysqlUserRepository(database);
  const user = await repository.findByEmail(' Ana@Example.com ');
  assert.equal(user?.email, storedUser.email);
  assert.deepEqual(calls[0]?.values, ['ana@example.com']);

  const input = "' OR 1=1 --";
  await repository.findByEmail(input);
  assert.deepEqual(calls[1]?.values, [input.toLowerCase()]);
  assert.equal(calls[1]?.sql.includes(input), false);
});

test('create binds user data and returns the assigned id without mutating the original', async () => {
  const { database, calls } = fakeDatabase({ insertId: 12 });
  const user = new User({ name: "Ana O'Neil", email: 'ana@example.com', passwordHash: storedUser.password });
  const saved = await new MysqlUserRepository(database).create(user);

  assert.equal(saved.id, 12);
  assert.equal(user.id, null);
  assert.equal(saved.passwordHash, storedUser.password);
  assert.equal(saved.name, user.name);
  assert.deepEqual(calls[0]?.values, [user.name, user.email, user.passwordHash, null, null, 'customer']);
  assert.equal(calls[0]?.sql.includes(user.name), false);
});

test('create rejects users that already have an id before querying', async () => {
  const { database, calls } = fakeDatabase({ insertId: 13 });
  const user = new User({ id: 12, name: 'Ana', email: 'ana@example.com', passwordHash: storedUser.password });
  await assert.rejects(new MysqlUserRepository(database).create(user), /identificador/);
  assert.equal(calls.length, 0);
});

test('duplicate emails produce a safe error and other database errors are preserved', async () => {
  const user = new User({ name: 'Ana', email: 'ana@example.com', passwordHash: storedUser.password });
  const duplicate = Object.assign(new Error('Database details'), { code: 'ER_DUP_ENTRY' });
  const duplicateDb = fakeDatabase(null, duplicate);
  await assert.rejects(new MysqlUserRepository(duplicateDb.database).create(user), {
    message: 'Já existe um utilizador com este e-mail.',
  });

  const unavailable = new Error('Connection unavailable');
  const failedDb = fakeDatabase(null, unavailable);
  await assert.rejects(new MysqlUserRepository(failedDb.database).create(user), error => error === unavailable);
  await assert.rejects(new MysqlUserRepository(failedDb.database).findById(12), error => error === unavailable);
});
