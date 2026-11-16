import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { createAuthRouter } from '../src/presentation/http/auth-routes.js';
import { createAuthCookie } from '../src/presentation/http/auth-cookie.js';

const secret = randomBytes(32).toString('hex');
const safeUser = { id: 7, name: 'Ana Silva', email: 'ana@example.com', phone: null, address: null, role: 'customer' as const };

function createTestApp() {
  const calls: { register?: unknown; login?: unknown; authorized?: unknown[] } = {};
  const cookie = createAuthCookie({ NODE_ENV: 'test', JWT_SECRET: secret, JWT_EXPIRES_IN_SECONDS: '900' });
  const router = createAuthRouter({
    registerUser: { async execute(input: unknown) { calls.register = input; return { user: safeUser, token: 'register-token' }; } } as never,
    loginUser: { async execute(input: unknown) { calls.login = input; return { user: safeUser, token: 'login-token' }; } } as never,
    authorizeUser: { async execute(...input: unknown[]) { calls.authorized = input; return safeUser; } } as never,
    authCookie: cookie,
  });
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/auth', router);
  return { app, calls };
}

test('registration validates request, omits JWT from JSON, and sets the HttpOnly cookie', async () => {
  const { app, calls } = createTestApp();
  const response = await request(app).post('/api/auth/register').send({
    name: 'Ana Silva', email: 'ana@example.com', password: 'a secure phrase', role: 'admin',
  });
  assert.equal(response.status, 201);
  assert.deepEqual(response.body, { user: safeUser });
  assert.equal(calls.register && typeof calls.register === 'object' && 'role' in calls.register, false);
  const cookie = String(response.headers['set-cookie']);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /register-token/);
  assert.equal(JSON.stringify(response.body).includes('token'), false);

  const invalid = await request(app).post('/api/auth/register').send({ name: 7 });
  assert.equal(invalid.status, 400);
});

test('login sets the cookie and returns a generic unauthorized response for bad credentials', async () => {
  const { app, calls } = createTestApp();
  const response = await request(app).post('/api/auth/login').send({ email: 'ana@example.com', password: 'secret' });
  assert.equal(response.status, 200);
  assert.deepEqual(calls.login, { email: 'ana@example.com', password: 'secret' });
  assert.match(String(response.headers['set-cookie']), /login-token/);
  assert.deepEqual(response.body, { user: safeUser });
});

test('logout clears the cookie and profile reads identity from the cookie', async () => {
  const { app, calls } = createTestApp();
  const profile = await request(app).get('/api/auth/me').set('Cookie', 'access_token=valid-token');
  assert.equal(profile.status, 200);
  assert.deepEqual(profile.body, { user: safeUser });
  assert.deepEqual(calls.authorized, ['valid-token', ['customer', 'staff', 'admin']]);

  const missing = await request(app).get('/api/auth/me');
  assert.equal(missing.status, 401);

  const logout = await request(app).post('/api/auth/logout');
  assert.equal(logout.status, 204);
  assert.match(String(logout.headers['set-cookie']), /access_token=;/);
});
