import assert from 'node:assert/strict';
import { test } from 'node:test';
import Groq from 'groq-sdk';
import { GroqChatInterpreter } from '../src/infrastructure/chat/groq-chat-interpreter.js';

test('Groq adapter sends server context and validates structured output', async () => {
  let content = JSON.stringify({ intent: 'question', message: 'Como posso ajudar?' });
  let finishReason = 'stop';
  const client = new Groq({
    apiKey: 'test-only',
    fetch: async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      assert.equal(body.response_format.type, 'json_object');
      assert.deepEqual(JSON.parse(body.messages[1].content), {
        context: { state: 'questioning', draft: { flavourId: 1 }, specification: 'fillingIds' },
        message: 'Quais são as opções?',
      });
      return new Response(JSON.stringify({ choices: [{ finish_reason: finishReason, message: { content } }] }), {
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  const interpreter = new GroqChatInterpreter(client, 'test-model');
  const send = () => interpreter.interpret('Quais são as opções?', {
    state: 'questioning', draft: { flavourId: 1 }, specification: 'fillingIds',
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
  finishReason = 'length';
  await assert.rejects(send(), /Não foi possível/);
  finishReason = 'stop';
  content = '';
  await assert.rejects(send(), /Não foi possível/);
});
