import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChatService, type ChatInterpreter } from '../src/application/chat/chat-service.js';
import { CatalogItem } from '../src/domain/catalog/catalog-item.js';
import type { CatalogItemRepository } from '../src/domain/catalog/catalog-item-repository.js';

function setup(interpret?: ChatInterpreter) {
  const items = [new CatalogItem({ id: 1, name: 'Chocolate' }), new CatalogItem({ id: 2, name: 'Baunilha' })];
  const repository: CatalogItemRepository<CatalogItem> = {
    async findAll() { return items; },
    async findById(id) { return items.find(item => item.id === id) ?? null; },
    async create() { throw new Error('Chat must not persist'); },
    async update() { throw new Error('Chat must not persist'); },
    async delete() { throw new Error('Chat must not persist'); },
  };
  const service = new ChatService(repository, repository, repository, interpret ?? (async message => ({
    intent: message === 'começar' ? 'start' : message === 'cancelar' ? 'cancel'
      : message === 'confirmo' ? 'confirm' : message.endsWith('?') ? 'question' : 'answer',
    message: 'Resposta informativa.',
  })));
  return { service, items, repository };
}

test('every chat message receives the current database catalog', async () => {
  const catalogs: string[][] = [];
  const { service, items } = setup(async (_message, context) => {
    catalogs.push(context.catalog.flavours.map(item => item.name));
    return { intent: 'question', message: 'Resposta.' };
  });

  await service.send(1, 'Têm pistácio?');
  items.splice(1, 1);
  await service.send(1, 'Que sabores existem?');
  assert.deepEqual(catalogs, [['Chocolate', 'Baunilha'], ['Chocolate']]);
});

test('collects one specification per turn and keeps Ready safe after confirmation', async () => {
  const { service } = setup();
  const first = await service.send(1, 'começar');
  assert.equal(first.specification, 'flavourId');
  assert.equal(first.input, 'checkbox');
  assert.equal(first.multiple, false);
  assert.equal((await service.send(1, '', [1])).specification, 'fillingIds');
  assert.equal((await service.send(1, '', [2])).specification, 'frostingId');
  const weightPrompt = await service.send(1, '', []);
  assert.equal(weightPrompt.input, 'text');
  assert.match(weightPrompt.message, /quilogramas \(kg\)/);
  await service.send(1, '1,25');
  const ready = await service.send(1, '', 'redondo');
  assert.equal(ready.state, 'ready');
  assert.deepEqual(ready.draft, { flavourId: 1, fillingIds: [2], frostingId: null, weight: 1.25, format: 'redondo' });
  assert.equal((await service.send(1, 'não confirmo')).state, 'ready');
  assert.match((await service.send(1, 'confirmo')).message, /nenhuma encomenda foi criada/);
  assert.equal((await service.send(1, 'outra mensagem')).specification, undefined);
});

test('questions preserve a pending draft and users remain isolated', async () => {
  const { service } = setup();
  assert.equal((await service.send(1, 'Como funciona uma encomenda?')).state, 'answering');
  await service.send(1, 'começar');
  const reply = await service.send(1, '', 1);
  reply.draft.flavourId = 2;
  const answer = await service.send(1, 'Quais são as opções?');
  assert.equal(answer.state, 'answering');
  assert.equal(answer.draft.flavourId, 1);
  assert.equal((await service.send(2, 'começar')).specification, 'flavourId');
  assert.equal((await service.send(1, '', [2])).specification, 'frostingId');
  assert.deepEqual((await service.send(1, 'cancelar')).draft, {});
  assert.equal((await service.send(1, 'começar')).specification, 'flavourId');
});

test('rejects invalid choices and weights without advancing', async () => {
  const { service } = setup();
  await service.send(1, 'começar');
  for (const value of [[], [1, 2], [99], [0], ['1']]) {
    await assert.rejects(service.send(1, '', value as number[]));
  }
  await service.send(1, '', [1]);
  await assert.rejects(service.send(1, '', []));
  await assert.rejects(service.send(1, '', [1, 1]));
  await service.send(1, '', [1, 2]);
  await assert.rejects(service.send(1, '', [1, 2]));
  await service.send(1, '', []);
  for (const weight of ['0', '-1', 'NaN', '1e2', '1.234', '1000000']) {
    await assert.rejects(service.send(1, '', weight));
  }
  assert.equal((await service.send(1, '', '2.50')).specification, 'format');
});

test('catalog failures do not consume an answer', async () => {
  const { service, repository } = setup();
  await service.send(1, 'começar');
  const original = repository.findAll;
  repository.findAll = async () => { throw new Error('offline'); };
  await assert.rejects(service.send(1, '', 1), /offline/);
  repository.findAll = original;
  assert.equal((await service.send(1, '', 2)).specification, 'fillingIds');
});

test('overlapping requests are rejected and provider failures release the user', async () => {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  const { service } = setup(async () => { await pending; throw new Error('offline'); });
  const first = service.send(1, 'começar');
  await assert.rejects(service.send(1, 'começar'), /Aguarde/);
  release();
  await assert.rejects(first, /offline/);
  await assert.rejects(service.send(1, 'começar'), /offline/);
});

test('Ready survives questions, rejects extra selections and can be cancelled', async () => {
  const { service } = setup();
  await assert.rejects(service.send(1, '', [1]), /pendente/);
  await service.send(1, 'começar');
  const fillings = await service.send(1, '', [1]);
  assert.equal(fillings.multiple, true);
  assert.equal(fillings.optional, false);
  const frosting = await service.send(1, '', [2]);
  assert.equal(frosting.multiple, false);
  assert.equal(frosting.optional, true);
  await service.send(1, '', [1]);
  await service.send(1, '', '1');
  const ready = await service.send(1, '', 'quadrado');
  ready.draft.fillingIds?.push(99);
  const answer = await service.send(1, 'Posso fazer uma pergunta?');
  assert.equal(answer.state, 'answering');
  assert.deepEqual(answer.draft.fillingIds, [2]);
  assert.equal((await service.send(1, 'confirmo')).state, 'ready');
  await assert.rejects(service.send(1, '', 'outro formato'), /pendente/);
  await service.send(1, 'cancelar');
  assert.deepEqual((await service.send(1, 'começar')).draft, {});
});

test('empty and long text answers preserve the pending question', async () => {
  const { service } = setup();
  await service.send(1, 'começar');
  await service.send(1, '', 1);
  await service.send(1, '', [2]);
  await service.send(1, '', []);
  await service.send(1, '', '2');
  await assert.rejects(service.send(1, '', ' '));
  await assert.rejects(service.send(1, '', 'a'.repeat(51)));
  const ready = await service.send(1, '', ' redondo ');
  assert.equal(ready.draft.format, 'redondo');
  assert.equal(ready.state, 'ready');
  assert.equal('paymentType' in ready.draft, false);
  await assert.rejects(service.send(1, '', ''));
});
