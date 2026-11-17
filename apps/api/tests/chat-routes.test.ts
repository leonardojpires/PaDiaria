import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { ChatService } from '../src/application/chat/chat-service.js';
import { CatalogItem } from '../src/domain/catalog/catalog-item.js';
import type { CatalogItemRepository } from '../src/domain/catalog/catalog-item-repository.js';
import type { AuthorizeUser } from '../src/application/auth/authorize-user.js';
import { createChatRouter } from '../src/presentation/http/chat-routes.js';
import { createAuthCookie } from '../src/presentation/http/auth-cookie.js';

function setup() {
  const item = new CatalogItem({ id: 1, name: 'Chocolate' });
  const repository: CatalogItemRepository<CatalogItem> = {
    async findAll() { return [item]; },
    async findById(id) { return id === 1 ? item : null; },
    async create() { throw new Error('No writes allowed'); },
    async update() { throw new Error('No writes allowed'); },
    async delete() { throw new Error('No writes allowed'); },
  };
  const service = new ChatService(repository, repository, repository, async message => {
    if (message === 'fail') throw new Error('secret provider details');
    return { intent: message === 'start' ? 'start' : message === 'cancel' ? 'cancel' : 'question', message: 'Resposta.' };
  });
  const authorizeUser = {
    async execute(token: string) { return { id: token === 'second-user' ? 2 : 1 }; },
  } as unknown as AuthorizeUser;
  const cookie = createAuthCookie({ NODE_ENV: 'test', JWT_SECRET: 'a'.repeat(64), JWT_EXPIRES_IN_SECONDS: '900' });
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/chat', createChatRouter(service, authorizeUser, cookie));
  return app;
}

test('chat requires a cookie and rejects client identity/history', async () => {
  const app = setup();
  assert.equal((await request(app).get('/api/chat')).status, 401);
  assert.equal((await request(app).post('/api/chat/messages').send({ message: 'start' })).status, 401);

  for (const body of [{ message: 'start', userId: 2 }, { message: 'start', history: [] }, { selection: {} }, { selection: ['1'] }, { message: 3 }]) {
    const response = await request(app).post('/api/chat/messages').set('Cookie', 'access_token=first-user').send(body);
    assert.equal(response.status, 400);
  }
});

test('HTTP chat keeps a draft across requests and reloads, isolated by authenticated user', async () => {
  const app = setup();
  const post = (body: object) => request(app).post('/api/chat/messages').set('Cookie', 'access_token=first-user').send(body);
  const get = () => request(app).get('/api/chat').set('Cookie', 'access_token=first-user');

  assert.equal((await post({ message: 'start' })).body.specification, 'flavourId');
  assert.equal((await post({ selection: [1] })).body.specification, 'fillingIds');
  assert.equal((await post({ selection: [] })).status, 400);
  assert.equal((await post({ message: 'question?' })).body.state, 'answering');
  const resumed = await get();
  assert.equal(resumed.body.specification, 'fillingIds');
  assert.equal(resumed.body.draft.flavourId, 1);
  assert.equal(resumed.headers['cache-control'], 'no-store');
  const second = await request(app).get('/api/chat').set('Cookie', 'access_token=second-user');
  assert.deepEqual(second.body.draft, {});

  await post({ selection: [1] });
  await post({ selection: [] });
  await post({ selection: '1,5' });
  const ready = await post({ selection: 'redondo' });
  assert.equal(ready.body.state, 'ready');
  assert.equal('paymentType' in ready.body.draft, false);
  assert.equal((await get()).body.draft.weight, 1.5);
  await post({ message: 'cancel' });
  assert.deepEqual((await get()).body.draft, {});
});

test('provider failures return a safe retryable response', async () => {
  const app = setup();
  const response = await request(app).post('/api/chat/messages').set('Cookie', 'access_token=first-user').send({ message: 'fail' });
  assert.equal(response.status, 503);
  assert.equal(JSON.stringify(response.body).includes('secret'), false);
});

test('provider connection failures tell the user to check connectivity', async () => {
  const repository: CatalogItemRepository<CatalogItem> = {
    async findAll() { return []; }, async findById() { return null; },
    async create() { throw new Error(); }, async update() { throw new Error(); }, async delete() {},
  };
  const service = new ChatService(repository, repository, repository, async () => {
    const { ChatProviderConnectionError } = await import('../src/infrastructure/chat/groq-chat-interpreter.js');
    throw new ChatProviderConnectionError('Não foi possível ligar ao serviço do assistente. Verifique a ligação à internet e tente novamente.');
  });
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  const authorizeUser = { async execute() { return { id: 1 }; } } as unknown as AuthorizeUser;
  const cookie = createAuthCookie({ NODE_ENV: 'test', JWT_SECRET: 'a'.repeat(64), JWT_EXPIRES_IN_SECONDS: '900' });
  app.use('/api/chat', createChatRouter(service, authorizeUser, cookie));
  const response = await request(app).post('/api/chat/messages').set('Cookie', 'access_token=test').send({ message: 'Olá' });
  assert.equal(response.status, 503);
  assert.match(response.body.message, /Verifique a ligação à internet/);
});
