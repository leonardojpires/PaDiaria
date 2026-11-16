import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BcryptPasswordHasher } from '../src/infrastructure/auth/bcrypt-password-hasher.js';

test('bcrypt hashes and verifies passwords without storing plaintext', async () => {
  const passwords = new BcryptPasswordHasher();
  const hash = await passwords.hash('a secure phrase');

  assert.notEqual(hash, 'a secure phrase');
  assert.match(hash, /^\$2[aby]\$12\$/);
  assert.equal(await passwords.compare('a secure phrase', hash), true);
  assert.equal(await passwords.compare('wrong password', hash), false);
});
