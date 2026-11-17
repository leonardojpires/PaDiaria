import type { ChatDraft, ChatService } from '../chat/chat-service.js';
import type { CatalogItem } from '../../domain/catalog/catalog-item.js';
import type { CatalogItemRepository } from '../../domain/catalog/catalog-item-repository.js';
import type { CakePricingRepository } from '../../domain/catalog/cake-pricing-repository.js';
import type { OrderService } from './order-service.js';

export class OrderSubmissionError extends Error {}

export class SubmitOrder {
  constructor(
    private readonly chat: ChatService,
    private readonly orders: OrderService,
    private readonly flavours: CatalogItemRepository<CatalogItem>,
    private readonly fillings: CatalogItemRepository<CatalogItem>,
    private readonly frostings: CatalogItemRepository<CatalogItem>,
    private readonly pricing: CakePricingRepository,
  ) {}

  execute(userId: number) {
    return this.chat.submitOrder(userId, draft => this.create(userId, draft));
  }

  private async create(userId: number, draft: ChatDraft): Promise<number> {
    const flavour = await this.flavours.findById(draft.flavourId!);
    const fillings = await Promise.all(draft.fillingIds!.map(id => this.fillings.findById(id)));
    const frosting = draft.frostingId === null ? null : await this.frostings.findById(draft.frostingId!);

    if (!flavour || fillings.some(item => !item) || (draft.frostingId !== null && !frosting)) {
      throw new OrderSubmissionError('Um artigo selecionado já não está disponível.');
    }

    const rate = await this.pricing.getPricePerKg();
    const baseInCents = Math.round(Math.round(draft.weight! * 100) * Math.round(rate * 100) / 100);
    const addOnsInCents = [flavour, ...fillings, frosting]
      .reduce((total, item) => total + Math.round((item?.price ?? 0) * 100), 0);
    const price = (baseInCents + addOnsInCents) / 100;

    if (price > 99999999.99) throw new OrderSubmissionError('O preço total excede o limite permitido.');

    const order = await this.orders.create({
      userId, flavourId: draft.flavourId!, fillingIds: draft.fillingIds!,
      frostingId: draft.frostingId ?? null, weight: draft.weight!, format: draft.format!,
      price, paymentType: null, status: 'pending',
    });

    return order.id!;
  }
}
