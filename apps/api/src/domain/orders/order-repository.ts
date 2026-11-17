import type { Order } from './order.js';

export interface OrderRepository {
  findDashboardOrders?(): Promise<DashboardOrder[]>;
  updateStatus?(id: number, status: string): Promise<void>;
  wasAcceptanceEmailSent?(id: number): Promise<boolean>;
  markAcceptanceEmailSent?(id: number): Promise<void>;
  findById(id: number): Promise<Order | null>;
  findByUserId(userId: number): Promise<Order[]>;
  create(order: Order): Promise<Order>;
  update(order: Order): Promise<Order>;
  delete(id: number): Promise<void>;
}

export interface DashboardOrder {
  id: string;
  customer: string;
  cake: string;
  amount: number;
  paid: boolean;
  status: string;
  date: string;
  note: string;
}
