import type { Request, Response } from 'express';
import type { Order } from '../../domain/orders/order.js';
import { OrderNotFoundError, OrderService } from '../../application/orders/order-service.js';

interface OrderResponse {
  id: number;
  userId: number;
  flavourId: number;
  frostingId: number | null;
  fillingIds: readonly number[];
  weight: number;
  paymentType: string | null;
  format: string;
  price: number;
  status: string;
}

function toResponse(order: Order): OrderResponse {
  if (order.id === null) throw new Error('A encomenda não tem identificador.');
  return {
    id: order.id,
    userId: order.userId,
    flavourId: order.flavourId,
    frostingId: order.frostingId,
    fillingIds: order.fillingIds,
    weight: order.weight,
    paymentType: order.paymentType,
    format: order.format,
    price: order.price,
    status: order.status,
  };
}

function parseId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id <= 2 ** 31 - 1 ? id : null;
}

function sendError(response: Response, error: unknown): void {
  if (error instanceof OrderNotFoundError) {
    response.status(404).json({ message: error.message });
    return;
  }

  console.error('Order request failed:', error instanceof Error ? error.message : 'Unknown error');
  response.status(500).json({ message: 'Ocorreu um erro interno.' });
}

export function createOrderController(service: OrderService) {
  return {
    listMine: async (_request: Request, response: Response) => {
      const userId = response.locals.authenticatedUser?.id;
      if (!Number.isInteger(userId)) {
        response.status(401).json({ message: 'Utilizador não autenticado.' });
        return;
      }

      try {
        const orders = await service.listByUser(userId);
        response.json({ orders: orders.map(toResponse) });
      } catch (error) {
        sendError(response, error);
      }
    },

    getMine: async (request: Request, response: Response) => {
      const id = parseId(request.params.id);
      const userId = response.locals.authenticatedUser?.id;
      if (id === null) {
        response.status(400).json({ message: 'O identificador deve ser um número inteiro positivo.' });
        return;
      }
      if (!Number.isInteger(userId)) {
        response.status(401).json({ message: 'Utilizador não autenticado.' });
        return;
      }

      try {
        const order = await service.get(id);
        if (order.userId !== userId) {
          response.status(404).json({ message: 'A encomenda não foi encontrada.' });
          return;
        }
        response.json({ order: toResponse(order) });
      } catch (error) {
        sendError(response, error);
      }
    },
  };
}
