import assert from 'node:assert/strict';
import { test } from 'node:test';
import Groq from 'groq-sdk';
import { ChatProviderConnectionError, GroqChatInterpreter } from '../src/infrastructure/chat/groq-chat-interpreter.js';

test('Groq adapter sends server context and validates structured output', async () => {
  let content = JSON.stringify({ intent: 'question', message: 'Como posso ajudar?' });
  let finishReason = 'stop';
  const client = new Groq({
    apiKey: 'test-only',
    fetch: async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      assert.equal(body.response_format.type, 'json_object');
      const payload = JSON.parse(body.messages[1].content);
      assert.equal(payload.context.perguntaAtual, 'recheios');
      assert.equal(payload.context.escolhas.sabor, 'Chocolate');
      assert.deepEqual(payload.context.catalogo.sabores, ['Chocolate']);
      assert.equal(body.messages[1].content.includes('flavourId'), false);
      return new Response(JSON.stringify({ choices: [{ finish_reason: finishReason, message: { content } }] }), {
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  const interpreter = new GroqChatInterpreter(client, 'test-model');
  const send = (message = 'Quais são as opções?') => interpreter.interpret(message, {
    state: 'questioning', draft: { flavourId: 1 }, specification: 'fillingIds',
    catalog: { flavours: [{ id: 1, name: 'Chocolate' }], fillings: [], frosting: [] },
  });
  assert.equal((await send()).intent, 'question');
  for (const invalid of ['invalid json', 'null', '[]', '{}',
    '{"intent":"createOrder","message":"ok"}', '{"intent":"question","message":""}',
    '{"intent":"question","message":42}',
    JSON.stringify({ intent: 'question', message: 'a'.repeat(4001) })]) {
    content = invalid;
    await assert.rejects(send(), /inválida/);
  }
  for (const intent of ['start', 'answer', 'confirm', 'cancel']) {
    content = JSON.stringify({ intent, message: '  ' });
    assert.deepEqual(await send(), { intent, message: '' });
  }
  content = JSON.stringify({ intent: 'question', message: 'Qual é a sua dúvida sobre o frostingId?' });
  assert.equal((await send()).message, 'Qual é a sua dúvida sobre a cobertura?');

  content = JSON.stringify({ intent: 'catalog', category: 'flavours', message: 'Sim, temos pistácio!' });
  const catalogReply = await send('Têm bolo de pistácio?');
  assert.match(catalogReply.message, /Chocolate/);
  assert.doesNotMatch(catalogReply.message, /pistácio|Sim/);

  content = JSON.stringify({ intent: 'catalog', category: 'frosting', message: '' });
  assert.match((await send()).message, /nenhuma opção registada/);

  content = JSON.stringify({ intent: 'catalog', category: 'invalid', message: '' });
  await assert.rejects(send(), /inválida/);
  finishReason = 'length';
  await assert.rejects(send(), /Não foi possível/);
  finishReason = 'stop';
  content = '';
  await assert.rejects(send(), /Não foi possível/);
});

test('Groq connection failures return a short actionable error', async () => {
  const client = new Groq({
    apiKey: 'test-only',
    maxRetries: 0,
    fetch: async () => { throw Object.assign(new Error('DNS lookup failed'), { code: 'ENOTFOUND' }); },
  });
  const interpreter = new GroqChatInterpreter(client, 'test-model');

  await assert.rejects(
    interpreter.interpret('Olá', {
      state: 'answering', draft: {},
      catalog: { flavours: [], fillings: [], frosting: [] },
    }),
    ChatProviderConnectionError,
  );
});
