import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import { readJwtConfig } from '../src/infrastructure/config/jwt.js';
import { createJwtService } from '../src/infrastructure/auth/jwt-service.js';

const secret = randomBytes(32).toString('hex');
const service = createJwtService({ JWT_SECRET: secret });
const options = { issuer: 'padiaria-api', audience: 'padiaria-web' };

test('JWT round trip contains only identity and standard claims with a 15-minute expiry', () => {
  const token = service.sign(7);
  assert.deepEqual(service.verify(token), { userId: 7 });
  const payload = jwt.verify(token, secret);
  assert.ok(typeof payload !== 'string');
  assert.equal(payload.exp! - payload.iat!, 900);
  assert.deepEqual(Object.keys(payload).sort(), ['aud', 'exp', 'iat', 'iss', 'sub']);
});

test('JWT expiry is configurable in seconds', () => {
  const custom = createJwtService({ JWT_SECRET: secret, JWT_EXPIRES_IN_SECONDS: '60' });
  const payload = jwt.verify(custom.sign(1), secret);
  assert.ok(typeof payload !== 'string');
  assert.equal(payload.exp! - payload.iat!, 60);
});

test('missing or weak secrets and invalid expiry are rejected', () => {
  for (const value of ['', 'short', ' '.repeat(32)]) {
    assert.throws(() => readJwtConfig({ JWT_SECRET: value }));
  }
  for (const value of ['', '0', '-1', '1.5', 'abc', 'Infinity']) {
    assert.throws(() => readJwtConfig({ JWT_SECRET: secret, JWT_EXPIRES_IN_SECONDS: value }));
  }
});

test('JWT rejects invalid signatures, algorithms, expiration, issuer, audience, and claims', () => {
  const invalidTokens = [
    'not-a-token',
    jwt.sign({ sub: '1' }, randomBytes(32).toString('hex'), { ...options, expiresIn: 60 }),
    jwt.sign({ sub: '1' }, secret, { ...options, algorithm: 'HS384', expiresIn: 60 }),
    jwt.sign({ sub: '1' }, secret, { ...options, expiresIn: -1 }),
    jwt.sign({ sub: '1' }, secret, { ...options, issuer: 'other', expiresIn: 60 }),
    jwt.sign({ sub: '1' }, secret, { ...options, audience: 'other', expiresIn: 60 }),
    jwt.sign({}, secret, { ...options, expiresIn: 60 }),
    jwt.sign({ sub: '0' }, secret, { ...options, expiresIn: 60 }),
    jwt.sign({ sub: '2147483648' }, secret, { ...options, expiresIn: 60 }),
    jwt.sign({ sub: '1' }, secret, options),
  ];

  for (const token of invalidTokens) {
    assert.throws(() => service.verify(token), /Token inválido ou expirado/);
  }
});

test('JWT signing requires a persisted user id', () => {
  for (const id of [0, -1, 1.5, NaN, 2147483648]) {
    assert.throws(() => service.sign(id));
  }
});
