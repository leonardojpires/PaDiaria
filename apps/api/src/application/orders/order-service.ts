import { Order } from '../../domain/orders/order.js';
import type { OrderProps } from '../../domain/orders/order.js';
import type { OrderRepository } from '../../domain/orders/order-repository.js';

export type CreateOrderInput = Omit<OrderProps, 'id' | 'status'> & { status?: string };
export type UpdateOrderInput = Omit<OrderProps, 'id'>;

export class OrderNotFoundError extends Error {
  constructor() {
    super('A encomenda não foi encontrada.');
    this.name = 'OrderNotFoundError';
  }
}

export class OrderService {
  listDashboard() {
    if (!this.orders.findDashboardOrders) throw new Error('Dashboard repository unavailable.');
    return this.orders.findDashboardOrders();
  }

  async updateStatus(id: number, status: string): Promise<void> {
    await this.get(id);
    if (!this.orders.updateStatus) throw new Error('Status repository unavailable.');
    await this.orders.updateStatus(id, status);
  }

  constructor(private readonly orders: OrderRepository) {}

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
