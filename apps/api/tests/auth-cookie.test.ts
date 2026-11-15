import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import express from 'express';
import request from 'supertest';
import { createAuthCookie } from '../src/presentation/http/auth-cookie.js';

function testApp(nodeEnv: string) {
  const cookie = createAuthCookie({
    NODE_ENV: nodeEnv,
    JWT_SECRET: randomBytes(32).toString('hex'),
    JWT_EXPIRES_IN_SECONDS: '900',
  });
  const app = express();

  app.post('/set', (_request, response) => {
    cookie.set(response, 'test-token');
    response.sendStatus(204);
  });

  app.post('/clear', (_request, response) => {
    cookie.clear(response);
    response.sendStatus(204);
  });

  return app;
}

test('production auth cookie is HttpOnly, Secure, host-only, and expires with the JWT', async () => {
  const response = await request(testApp('production')).post('/set');
  assert.equal(response.status, 204);
  const cookie = String(response.headers['set-cookie']);
  assert.match(cookie, /access_token=test-token/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\//);
  assert.match(cookie, /Max-Age=900/);
  assert.doesNotMatch(cookie, /Domain=/);
  assert.equal(response.text, '');
});

test('development auth cookie supports local HTTP while remaining HttpOnly', async () => {
  const response = await request(testApp('development')).post('/set');
  const cookie = String(response.headers['set-cookie']);
  assert.match(cookie, /HttpOnly/);
  assert.doesNotMatch(cookie, /Secure/);
});

test('clearing uses the same cookie scope and expires it immediately', async () => {
  const response = await request(testApp('production')).post('/clear');
  const cookie = String(response.headers['set-cookie']);
  assert.match(cookie, /access_token=;/);
  assert.match(cookie, /Expires=Thu, 01 Jan 1970 00:00:00 GMT/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\//);
  assert.doesNotMatch(cookie, /Max-Age=/);
});
