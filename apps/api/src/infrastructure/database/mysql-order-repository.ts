import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Order } from '../../domain/orders/order.js';
import type { DashboardOrder, OrderRepository } from '../../domain/orders/order-repository.js';
import { pool } from './pool.js';

interface OrderRow extends RowDataPacket {
  id: number;
  user_id: number;
  flavour_id: number;
  frosting_id: number | null;
  weight: string | number;
  payment_type: string | null;
  format: string;
  price: string | number;
  status: string;
}

interface FillingRow extends RowDataPacket {
  filling_id: number;
}

function toOrder(row: OrderRow, fillingIds: number[]): Order {
  return new Order({
    id: row.id,
    userId: row.user_id,
    flavourId: row.flavour_id,
    frostingId: row.frosting_id,
    fillingIds,
    weight: Number(row.weight),
    paymentType: row.payment_type,
    format: row.format,
    price: Number(row.price),
    status: row.status,
  });
}

export class MysqlOrderRepository implements OrderRepository {
  async wasAcceptanceEmailSent(id: number): Promise<boolean> {
    const [rows] = await this.database.execute<RowDataPacket[]>(
      'SELECT accepted_email_sent_at FROM orders WHERE id = ?', [id],
    );
    return rows[0]?.accepted_email_sent_at != null;
  }

  async markAcceptanceEmailSent(id: number): Promise<void> {
    await this.database.execute('UPDATE orders SET accepted_email_sent_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
  }

  async findDashboardOrders(): Promise<DashboardOrder[]> {
    const [rows] = await this.database.execute<RowDataPacket[]>(
      `SELECT o.id, u.name AS customer, f.name AS flavour, o.weight, o.format, o.price, o.status, o.payment_type, o.created_at
       FROM orders o JOIN users u ON u.id = o.user_id JOIN flavours f ON f.id = o.flavour_id
       ORDER BY o.id DESC`,
    );
    return rows.map(row => ({
      id: String(row.id), customer: row.customer,
      cake: `${row.flavour} · ${Number(row.weight).toLocaleString('pt-PT')} kg`,
      amount: Number(row.price), paid: row.payment_type === 'card', status: row.status,
      date: new Date(row.created_at).toISOString(), note: row.format,
    }));
  }

  async updateStatus(id: number, status: string): Promise<void> {
    await this.database.execute('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
  }

  constructor(private readonly database: Pick<Pool, 'execute' | 'getConnection'> = pool) {}

  async findById(id: number): Promise<Order | null> {
    const [rows] = await this.database.execute<OrderRow[]>(
      'SELECT id, user_id, flavour_id, frosting_id, weight, payment_type, format, price, status FROM orders WHERE id = ? LIMIT 1',
      [id],
    );

    if (!rows[0]) return null;
    return toOrder(rows[0], await this.findFillingIds(id));
  }

  async findByUserId(userId: number): Promise<Order[]> {
    const [rows] = await this.database.execute<OrderRow[]>(
      'SELECT id, user_id, flavour_id, frosting_id, weight, payment_type, format, price, status FROM orders WHERE user_id = ? ORDER BY id DESC',
      [userId],
    );

    return Promise.all(rows.map(async row => toOrder(row, await this.findFillingIds(row.id))));
  }

  async create(order: Order): Promise<Order> {
    if (order.id !== null) throw new Error('A encomenda já tem um identificador.');

    const connection = await this.database.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>(
        'INSERT INTO orders (user_id, flavour_id, frosting_id, weight, payment_type, format, price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [order.userId, order.flavourId, order.frostingId, order.weight, order.paymentType, order.format, order.price, order.status],
      );
      await this.insertFillings(connection, result.insertId, order.fillingIds);
      await connection.commit();
      return new Order({
        id: result.insertId,
        userId: order.userId,
        flavourId: order.flavourId,
        frostingId: order.frostingId,
        fillingIds: [...order.fillingIds],
        weight: order.weight,
        paymentType: order.paymentType,
        format: order.format,
        price: order.price,
        status: order.status,
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async update(order: Order): Promise<Order> {
    if (order.id === null) throw new Error('A encomenda ainda não tem um identificador.');

    const connection = await this.database.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>(
        'UPDATE orders SET user_id = ?, flavour_id = ?, frosting_id = ?, weight = ?, payment_type = ?, format = ?, price = ?, status = ? WHERE id = ?',
        [order.userId, order.flavourId, order.frostingId, order.weight, order.paymentType, order.format, order.price, order.status, order.id],
      );
      if (result.affectedRows === 0) throw new Error('A encomenda não existe.');

      await connection.execute<ResultSetHeader>('DELETE FROM order_fillings WHERE order_id = ?', [order.id]);
      await this.insertFillings(connection, order.id, order.fillingIds);
      await connection.commit();
      return order;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async delete(id: number): Promise<void> {
    const [result] = await this.database.execute<ResultSetHeader>('DELETE FROM orders WHERE id = ?', [id]);
    if (result.affectedRows === 0) throw new Error('A encomenda não existe.');
  }

  private async findFillingIds(orderId: number): Promise<number[]> {
    const [rows] = await this.database.execute<FillingRow[]>(
      'SELECT filling_id FROM order_fillings WHERE order_id = ? ORDER BY filling_id',
      [orderId],
    );
    return rows.map(row => row.filling_id);
  }

  private async insertFillings(connection: Awaited<ReturnType<Pool['getConnection']>>, orderId: number, fillingIds: readonly number[]): Promise<void> {
    for (const fillingId of fillingIds) {
      await connection.execute<ResultSetHeader>(
        'INSERT INTO order_fillings (order_id, filling_id) VALUES (?, ?)',
        [orderId, fillingId],
      );
    }
  }
}
