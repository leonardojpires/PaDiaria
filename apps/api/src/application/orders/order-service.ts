import { Order } from '../../domain/orders/order.js';
import type { OrderProps } from '../../domain/orders/order.js';
import type { OrderRepository } from '../../domain/orders/order-repository.js';
import type { UserRepository } from '../../domain/users/user-repository.js';
import type { OrderAcceptedEmail } from './order-accepted-email.js';

export type CreateOrderInput = Omit<OrderProps, 'id' | 'status'> & { status?: string };
export type UpdateOrderInput = Omit<OrderProps, 'id'>;

export class OrderNotFoundError extends Error {
  constructor() {
    super('A encomenda não foi encontrada.');
    this.name = 'OrderNotFoundError';
  }
}

export class OrderService {
  private readonly updatingOrders = new Set<number>();
  listDashboard() {
    if (!this.orders.findDashboardOrders) throw new Error('Dashboard repository unavailable.');
    return this.orders.findDashboardOrders();
  }

  async updateStatus(id: number, status: string): Promise<{ emailSent: boolean | null }> {
    if (this.updatingOrders.has(id)) throw new Error('Order update already in progress.');
    this.updatingOrders.add(id);

    try {
      const order = await this.get(id);
      if (!this.orders.updateStatus) throw new Error('Status repository unavailable.');
      await this.orders.updateStatus(id, status);
      if (status !== 'accepted') return { emailSent: null };

      // Acceptance stays saved if SMTP fails. Repeating acceptance retries the email.
      try {
        if (!this.users || !this.acceptedEmail || !this.orders.wasAcceptanceEmailSent || !this.orders.markAcceptanceEmailSent) {
          throw new Error('Acceptance email dependencies are unavailable.');
        }
        if (await this.orders.wasAcceptanceEmailSent(id)) return { emailSent: true };
        const user = await this.users.findById(order.userId);
        if (!user) throw new Error('Order customer is missing.');
        await this.acceptedEmail.send({ email: user.email, name: user.name, orderId: id, price: order.price });
        await this.orders.markAcceptanceEmailSent(id);
        return { emailSent: true };
      } catch (error) {
        const details = error instanceof Error ? error : undefined;
        const smtpError = (error ?? {}) as {
          code?: string;
          command?: string;
          responseCode?: number;
          cause?: { code?: string };
        };
        console.error('Acceptance email failed.', {
          orderId: id,
          error: details?.message ?? 'Unknown error',
          code: smtpError.code ?? smtpError.cause?.code,
          command: smtpError.command,
          responseCode: smtpError.responseCode,
        });
        return { emailSent: false };
      }
    } finally { this.updatingOrders.delete(id); }
  }

  constructor(
    private readonly orders: OrderRepository,
    private readonly users?: UserRepository,
    private readonly acceptedEmail?: OrderAcceptedEmail,
  ) {}

  listByUser(userId: number): Promise<Order[]> {
    return this.orders.findByUserId(userId);
  }

  async get(id: number): Promise<Order> {
    const order = await this.orders.findById(id);
    if (!order) throw new OrderNotFoundError();
    return order;
  }

  create(input: CreateOrderInput): Promise<Order> {
    return this.orders.create(new Order(input));
  }

  async update(id: number, input: UpdateOrderInput): Promise<Order> {
    await this.get(id);
    return this.orders.update(new Order({ id, ...input }));
  }

  async delete(id: number): Promise<void> {
    await this.get(id);
    await this.orders.delete(id);
  }
}
