import type { CatalogItemRepository } from '../../domain/catalog/catalog-item-repository.js';
import type { CatalogItem } from '../../domain/catalog/catalog-item.js';

export interface ChatDraft {
  flavourId?: number;
  fillingIds?: number[];
  frostingId?: number | null;
  weight?: number;
  format?: string;
}

export type Specification = keyof ChatDraft;
export type ChatState = 'answering' | 'questioning' | 'ready';

export interface ChatContext {
  state: ChatState;
  draft: ChatDraft;
  specification?: Specification;
}

export interface ChatReply extends ChatContext {
  message: string;
  input?: 'checkbox' | 'text';
  multiple?: boolean;
  optional?: boolean;
  options?: { id: number; name: string; price: number }[];
}

export type ChatInterpretation = {
  intent: 'question' | 'start' | 'answer' | 'confirm' | 'cancel';
  message: string;
};

export interface ChatInterpreterContext extends ChatContext {
  catalog: {
    flavours: { id: number; name: string }[];
    fillings: { id: number; name: string }[];
    frosting: { id: number; name: string }[];
  };
}

export type ChatInterpreter = (message: string, context: ChatInterpreterContext) => Promise<ChatInterpretation>;
type Answer = number | number[] | string;

export class ChatInputError extends Error {}

const specifications: Specification[] = ['flavourId', 'fillingIds', 'frostingId', 'weight', 'format'];

const questions: Record<Specification, string> = {
  flavourId: 'Escolha o sabor do bolo.',
  fillingIds: 'Escolha pelo menos um recheio.',
  frostingId: 'Escolha uma cobertura ou continue sem cobertura.',
  weight: 'Qual é o peso pretendido em quilogramas (kg)?',
  format: 'Qual é o formato pretendido?',
};

export class ChatService {
  // A saved draft means this user has started configuring a cake.
  private readonly drafts = new Map<number, ChatDraft>();
  private readonly processingUsers = new Set<number>();
  private readonly submittedOrders = new Map<number, number>();

  async submitOrder(userId: number, create: (draft: ChatDraft) => Promise<number>): Promise<number> {
    const submittedId = this.submittedOrders.get(userId);
    if (submittedId !== undefined) return submittedId;
    if (this.processingUsers.has(userId)) throw new ChatInputError('Aguarde a operação anterior.');

    const draft = this.drafts.get(userId);
    if (!draft || specifications.some(name => draft[name] === undefined)) {
      throw new ChatInputError('Complete as especificações antes de confirmar a encomenda.');
    }

    this.processingUsers.add(userId);
    try {
      const orderId = await create(structuredClone(draft));
      this.submittedOrders.set(userId, orderId);
      return orderId;
    } finally {
      this.processingUsers.delete(userId);
    }
  }

  constructor(
    private readonly flavours: CatalogItemRepository<CatalogItem>,
    private readonly fillings: CatalogItemRepository<CatalogItem>,
    private readonly frosting: CatalogItemRepository<CatalogItem>,
    private readonly interpret: ChatInterpreter,
  ) {}

  async current(userId: number): Promise<ChatReply> {
    const draft = this.drafts.get(userId);

    if (!draft) {
      return { state: 'answering', message: 'Olá! Posso esclarecer dúvidas ou ajudar a configurar o seu bolo.', draft: {} };
    }

    return this.nextQuestion(structuredClone(draft));
  }

  // userId must come from authentication, not from the request body.
  async send(userId: number, message: string, selection?: Answer): Promise<ChatReply> {
    if (!Number.isInteger(userId) || userId <= 0 || userId > 2147483647) {
      throw new ChatInputError('O utilizador é inválido.');
    }

    if (typeof message !== 'string') {
      throw new ChatInputError('Envie uma mensagem com até 2000 caracteres ou uma resposta.');
    }

    const messageText = message.trim();

    if (messageText.length > 2000) {
      throw new ChatInputError('Envie uma mensagem com até 2000 caracteres ou uma resposta.');
    }

    if (!messageText && selection === undefined) {
      throw new ChatInputError('Envie uma mensagem com até 2000 caracteres ou uma resposta.');
    }

    // Prevent two requests from answering the same pending question at once.
    if (this.processingUsers.has(userId)) {
      throw new ChatInputError('Aguarde a resposta à mensagem anterior.');
    }

    this.processingUsers.add(userId);

    try {
      // Work on a copy so a failed request cannot change the saved draft.
      const draft = structuredClone(this.drafts.get(userId) ?? {});
      const specification = specifications.find(name => draft[name] === undefined);
      let state: ChatState = 'answering';

      if (this.drafts.has(userId)) {
        state = specification ? 'questioning' : 'ready';
      }

      if (selection !== undefined && state !== 'questioning') {
        throw new ChatInputError('Não existe uma especificação pendente.');
      }

      // Checkbox/text submissions are answers. Only chat messages need Groq.
      let intent: ChatInterpretation['intent'] = 'answer';
      let assistantMessage = '';

      if (selection === undefined) {
        const [flavours, fillings, frosting] = await Promise.all([
          this.flavours.findAll(), this.fillings.findAll(), this.frosting.findAll(),
        ]);
        const options = (items: CatalogItem[]) => items.flatMap(item => item.id === null ? [] : [{ id: item.id, name: item.name }]);
        const context: ChatInterpreterContext = {
          state,
          draft: structuredClone(draft),
          catalog: { flavours: options(flavours), fillings: options(fillings), frosting: options(frosting) },
        };

        if (state === 'questioning' && specification) {
          context.specification = specification;
        }

        const interpretation = await this.interpret(messageText, context);
        intent = interpretation.intent;
        assistantMessage = interpretation.message;
      }

      if (intent === 'cancel') {
        this.drafts.delete(userId);
        this.submittedOrders.delete(userId);

        return { state: 'answering', message: 'Configuração cancelada.', draft: {} };
      }

      if (intent === 'question') {
        // Answer the question without discarding the unfinished cake draft.
        return { state: 'answering', message: assistantMessage, draft };
      }

      if (state === 'answering' && intent !== 'start') {
        return { state, message: 'Posso responder a perguntas ou ajudar a configurar um bolo.', draft };
      }

      if (state === 'ready') {
        const confirmationMessage = intent === 'confirm'
          ? 'As especificações estão prontas. Use o botão Confirmar encomenda para enviar o pedido à padaria.'
          : 'Confirme as especificações do seu bolo.';

        return { state, message: confirmationMessage, draft };
      }

      // Catalog choices come from checkboxes; text fields also accept chat answers.
      if (state === 'questioning' && specification && intent === 'answer') {
        if (selection !== undefined) {
          await this.saveAnswer(draft, specification, selection);
        } else if (!this.getCatalogRepository(specification)) {
          await this.saveAnswer(draft, specification, messageText);
        }
      }

      const reply = await this.nextQuestion(draft);

      // Save only after validation and loading the next question both succeed.
      this.drafts.set(userId, structuredClone(draft));

      return reply;
    } finally {
      this.processingUsers.delete(userId);
    }
  }

  private async saveAnswer(draft: ChatDraft, specification: Specification, value: Answer): Promise<void> {
    const catalogRepository = this.getCatalogRepository(specification);

    if (catalogRepository) {
      if (typeof value === 'string') {
        throw new ChatInputError('Seleção inválida. Escolha as opções apresentadas.');
      }

      const selectedIds = Array.isArray(value) ? value : [value];

      for (const id of selectedIds) {
        if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0 || id > 2147483647) {
          throw new ChatInputError('Seleção inválida. Escolha as opções apresentadas.');
        }
      }

      if (new Set(selectedIds).size !== selectedIds.length) {
        throw new ChatInputError('Seleção inválida. Escolha as opções apresentadas.');
      }

      if (specification === 'flavourId' && selectedIds.length !== 1) {
        throw new ChatInputError('Seleção inválida. Escolha as opções apresentadas.');
      }

      if (specification === 'fillingIds' && selectedIds.length === 0) {
        throw new ChatInputError('Seleção inválida. Escolha as opções apresentadas.');
      }

      if (specification === 'frostingId' && selectedIds.length > 1) {
        throw new ChatInputError('Seleção inválida. Escolha as opções apresentadas.');
      }

      for (const id of selectedIds) {
        const catalogItem = await catalogRepository.findById(id);

        if (!catalogItem) {
          throw new ChatInputError('Uma das opções selecionadas já não está disponível.');
        }
      }

      if (specification === 'fillingIds') {
        draft.fillingIds = [...selectedIds];
      } else if (specification === 'frostingId') {
        draft.frostingId = selectedIds[0] ?? null;
      } else {
        const flavourId = selectedIds[0];

        if (flavourId === undefined) throw new ChatInputError('Escolha um sabor.');

        draft.flavourId = flavourId;
      }

      return;
    }

    if (typeof value !== 'string') {
      throw new ChatInputError('Indique um valor com entre 1 e 50 caracteres.');
    }

    const answerText = value.trim();

    if (!answerText || answerText.length > 50) {
      throw new ChatInputError('Indique um valor com entre 1 e 50 caracteres.');
    }

    if (specification === 'format') {
      draft.format = answerText;
      return;
    }

    // Accept kilograms with a comma or period and at most two decimal places.
    if (!/^\d{1,6}([.,]\d{1,2})?$/.test(answerText)) {
      throw new ChatInputError('O peso deve ser positivo e ter no máximo duas casas decimais.');
    }

    const weightInKg = Number(answerText.replace(',', '.'));

    if (weightInKg <= 0 || weightInKg > 999999.99) {
      throw new ChatInputError('O peso deve ser positivo e ter no máximo duas casas decimais.');
    }

    draft.weight = weightInKg;
  }

  private async nextQuestion(draft: ChatDraft): Promise<ChatReply> {
    // null means frosting was skipped; only undefined means unanswered.
    const specification = specifications.find(name => draft[name] === undefined);

    if (!specification) {
      return { state: 'ready', message: 'Confirme as especificações do seu bolo.', draft };
    }

    const catalogRepository = this.getCatalogRepository(specification);
    const reply: ChatReply = {
      state: 'questioning',
      message: questions[specification],
      specification,
      input: catalogRepository ? 'checkbox' : 'text',
      draft,
    };

    if (catalogRepository) {
      reply.multiple = specification === 'fillingIds';
      reply.optional = specification === 'frostingId';
      reply.options = [];

      for (const item of await catalogRepository.findAll()) {
        if (item.id !== null) {
          reply.options.push({ id: item.id, name: item.name, price: item.price });
        }
      }
    }

    return reply;
  }

  private getCatalogRepository(specification: Specification): CatalogItemRepository<CatalogItem> | undefined {
    if (specification === 'flavourId') return this.flavours;
    if (specification === 'fillingIds') return this.fillings;
    if (specification === 'frostingId') return this.frosting;
    return undefined;
  }
}
