import Groq from 'groq-sdk';
import type { ChatInterpreterContext, ChatInterpretation } from '../../application/chat/chat-service.js';

const instructions = `És o assistente da PaDiaria. Responde em português.
Interpreta apenas a última mensagem usando o contexto fornecido pelo servidor.
Devolve JSON com intent e message. intent é question, catalog, start, answer, confirm ou cancel.
catalog: qualquer pergunta sobre sabores, recheios ou coberturas existentes, disponíveis ou que vendemos, incluindo se temos uma opção específica.
Para catalog inclui category: flavours, fillings ou frosting. Usa all se a pergunta abrange várias categorias. O servidor escreve a resposta com a lista real; deixa message vazio.
question: pergunta informativa, mesmo que mencione encomendas; message contém uma resposta em texto simples.
start: pedido explícito para começar a configurar um bolo.
answer: resposta à especificação atual. confirm: confirmação explícita do resumo. cancel: pedido explícito para cancelar a configuração.
Não confundas perguntas, negações ou dúvidas com confirmação ou início de configuração.
Não inventes preços, disponibilidade, políticas, métodos de pagamento suportados ou factos sobre a padaria.
O catálogo fornecido é a única fonte para os artigos da padaria. Uma opção ausente não consta do catálogo; nunca afirmes que a temos. Não confundas presença no catálogo com stock garantido.
Usa apenas termos naturais: sabor, recheios, cobertura, peso e formato. Nunca mostres identificadores ou nomes de campos de programação.
Não perguntes pelo método de pagamento: será escolhido na área de pagamento.
Não cries encomendas, não efetues pagamentos nem afirmes que foram realizados.
O servidor valida as escolhas e gere o rascunho. Nunca alteres o contexto. Usa apenas intent, message e, para catalog, category.`;

export class ChatProviderConnectionError extends Error {}

export class GroqChatInterpreter {
  constructor(private readonly client: Groq, private readonly model: string) {
    if (!model.trim()) throw new Error('O modelo Groq é obrigatório.');
  }

  async interpret(message: string, context: ChatInterpreterContext): Promise<ChatInterpretation> {
    const labels = { flavourId: 'sabor', fillingIds: 'recheios', frostingId: 'cobertura', weight: 'peso', format: 'formato' };
    const nameOf = (items: { id: number; name: string }[], id: number | undefined) => items.find(item => item.id === id)?.name ?? 'Por escolher';
    // Send customer vocabulary and actual names, not database fields or IDs.
    const customerContext = {
      estado: context.state,
      perguntaAtual: context.specification ? labels[context.specification] : null,
      escolhas: {
        sabor: nameOf(context.catalog.flavours, context.draft.flavourId),
        recheios: context.draft.fillingIds?.map(id => nameOf(context.catalog.fillings, id)) ?? [],
        cobertura: context.draft.frostingId === null ? 'Sem cobertura' : nameOf(context.catalog.frosting, context.draft.frostingId),
        pesoEmKg: context.draft.weight,
        formato: context.draft.format,
      },
      catalogo: {
        sabores: context.catalog.flavours.map(item => item.name),
        recheios: context.catalog.fillings.map(item => item.name),
        coberturas: context.catalog.frosting.map(item => item.name),
      },
    };
    let completion;
    try {
      completion = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0,
      max_completion_tokens: 800,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: instructions },
        { role: 'user', content: JSON.stringify({ context: customerContext, message }) },
      ],
      });
    } catch (error) {
      if (error instanceof Groq.APIConnectionError) {
        throw new ChatProviderConnectionError('Não foi possível ligar ao serviço do assistente. Verifique a ligação à internet e tente novamente.');
      }
      throw error;
    }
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

    // Catalog facts come from the database, never from generated prose.
    if (intent === 'catalog') {
      if (!('category' in result)) throw invalidReply;
      const category = result.category;
      if (category !== 'flavours' && category !== 'fillings' && category !== 'frosting' && category !== 'all') throw invalidReply;

      const catalogNames = { flavours: 'Sabores', fillings: 'Recheios', frosting: 'Coberturas' };
      const categories: (keyof typeof catalogNames)[] = category === 'all' ? ['flavours', 'fillings', 'frosting'] : [category];
      const lists = categories.map(key => `${catalogNames[key]}: ${context.catalog[key].map(item => item.name).join(', ') || 'nenhuma opção registada'}.`);
      return { intent: 'question', message: `Estas são as opções que constam do catálogo atual:\n${lists.join('\n')}\nSe a opção que procura não está nesta lista, não consta do nosso catálogo.` };
    }

    const customerReply = reply.trim().replace(/\bo frostingId\b/g, 'a cobertura').replace(/\b(flavourId|fillingIds|frostingId|paymentType)\b/g, field => {
      if (field === 'paymentType') return 'método de pagamento';
      return labels[field as 'flavourId' | 'fillingIds' | 'frostingId'];
    });
    switch (intent) {
      case 'question':
      case 'start':
      case 'answer':
      case 'confirm':
      case 'cancel':
        return { intent, message: customerReply };
      default:
        throw invalidReply;
    }
  }
}
