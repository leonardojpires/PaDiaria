import type Groq from 'groq-sdk';
import type { ChatContext, ChatInterpretation } from '../../application/chat/chat-service.js';

const instructions = `És o assistente da PaDiaria. Responde em português.
Interpreta apenas a última mensagem usando o contexto fornecido pelo servidor.
Devolve JSON com intent e message. intent é question, start, answer, confirm ou cancel.
question: pergunta informativa, mesmo que mencione encomendas; message contém uma resposta em texto simples.
start: pedido explícito para começar a configurar um bolo.
answer: resposta à especificação atual. confirm: confirmação explícita do resumo. cancel: pedido explícito para cancelar a configuração.
Não confundas perguntas, negações ou dúvidas com confirmação ou início de configuração.
Não inventes preços, disponibilidade, políticas, métodos de pagamento suportados ou factos sobre a padaria.
Não cries encomendas, não efetues pagamentos nem afirmes que foram realizados.
O servidor valida as escolhas e gere o rascunho. Nunca alteres o contexto nem acrescentes campos ao JSON.`;

export class GroqChatInterpreter {
  constructor(private readonly client: Groq, private readonly model: string) {
    if (!model.trim()) throw new Error('O modelo Groq é obrigatório.');
  }

  async interpret(message: string, context: ChatContext): Promise<ChatInterpretation> {
    const completion = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0,
      max_completion_tokens: 800,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: instructions },
        { role: 'user', content: JSON.stringify({ context, message }) },
      ],
    });
    const choice = completion.choices[0];
    if (choice?.finish_reason !== 'stop' || !choice.message.content) {
      throw new Error('Não foi possível interpretar a mensagem. Tente novamente.');
    }
    // JSON mode guarantees JSON syntax, not our intent/message fields.
    const invalidReply = new Error('A resposta do assistente é inválida. Tente novamente.');
    let result: unknown;
    try {
      result = JSON.parse(choice.message.content);
    } catch {
      throw invalidReply;
    }
    if (!result || typeof result !== 'object' || !('intent' in result) || !('message' in result)) {
      throw invalidReply;
    }
    const { intent, message: reply } = result;
    if (typeof reply !== 'string' || reply.length > 4000 || (intent === 'question' && !reply.trim())) {
      throw invalidReply;
    }
    switch (intent) {
      case 'question':
      case 'start':
      case 'answer':
      case 'confirm':
      case 'cancel':
        return { intent, message: reply.trim() };
      default:
        throw invalidReply;
    }
  }
}
