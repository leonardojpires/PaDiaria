import assert from 'node:assert/strict';
import { test } from 'node:test';
import { User } from '../src/domain/users/user.js';
import type { UserProps, UserRole } from '../src/domain/users/user.js';

// A placeholder for a hash supplied by the future password service.
const props: UserProps = {
  name: ' Ana Silva ',
  email: ' Ana@Example.com ',
  passwordHash: 'test-hash',
};

test('new users default to customer and normalize profile data', () => {
  const user = new User(props);
  assert.equal(user.id, null);
  assert.equal(user.name, 'Ana Silva');
  assert.equal(user.email, 'ana@example.com');
  assert.equal(user.role, 'customer');
  assert.equal(user.phone, null);
  assert.equal(user.address, null);
});

test('existing users retain their id, role, and optional contact details', () => {
  const user = new User({ ...props, id: 3, role: 'staff', phone: ' +351 123456789 ', address: ' Rua A ' });
  assert.equal(user.id, 3);
  assert.equal(user.role, 'staff');
  assert.equal(user.phone, '+351 123456789');
  assert.equal(user.address, 'Rua A');
  assert.equal(new User({ ...props, role: 'admin' }).role, 'admin');
});

test('blank optional contact fields become null', () => {
  const user = new User({ ...props, phone: ' ', address: ' ' });
  assert.equal(user.phone, null);
  assert.equal(user.address, null);
});

test('invalid identities and profile data are rejected', () => {
  const invalid: Partial<UserProps>[] = [
    { id: 0 }, { id: -1 }, { id: 1.5 }, { id: 2147483648 },
    { name: ' ' }, { name: 'a'.repeat(256) },
    { email: 'invalid' }, { email: 'a@@example.com' }, { email: 'a b@example.com' },
    { email: 'a'.repeat(250) + '@example.com' },
    { phone: '1'.repeat(21) },
    { passwordHash: ' ' }, { passwordHash: 'a'.repeat(256) },
    { role: 'owner' as UserRole },
  ];

  for (const override of invalid) {
    assert.throws(() => new User({ ...props, ...override }));
  }
});

test('password hash is available explicitly but absent from JSON and object spread', () => {
  const user = new User(props);
  assert.equal(user.passwordHash, props.passwordHash);
  assert.equal(JSON.stringify(user).includes(props.passwordHash), false);
  assert.equal(Object.hasOwn({ ...user }, 'passwordHash'), false);
});
