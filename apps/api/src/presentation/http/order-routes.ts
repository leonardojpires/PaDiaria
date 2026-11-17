import { Router } from 'express';
import type { OrderService } from '../../application/orders/order-service.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createOrderController } from './order-controller.js';
import { requireRoles } from './auth-middleware.js';
import { OrderSubmissionError, type SubmitOrder } from '../../application/orders/submit-order.js';
import { ChatInputError } from '../../application/chat/chat-service.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function createOrderRouter(service: OrderService, authorizeUser: AuthorizeUser, authCookie: AuthCookie, submitOrder?: SubmitOrder): Router {
  const router = Router();
  const controller = createOrderController(service);
  const authenticated = requireRoles(authorizeUser, authCookie, ['customer', 'staff', 'admin']);
  const canManage = requireRoles(authorizeUser, authCookie, ['staff', 'admin']);
  const adminOnly = requireRoles(authorizeUser, authCookie, ['admin']);

  router.post('/', authenticated, async (_request, response) => {
    try {
      if (!submitOrder) throw new Error('Order submission unavailable.');
      const orderId = await submitOrder.execute(response.locals.authenticatedUser.id as number);
      response.status(201).json({ orderId, status: 'pending' });
    } catch (error) {
      if (error instanceof ChatInputError || error instanceof OrderSubmissionError) {
        response.status(400).json({ message: error.message }); return;
      }
      console.error('Order submission failed:', error instanceof Error ? error.message : 'Unknown error');
      response.status(500).json({ message: 'Não foi possível enviar a encomenda.' });
    }
  });

  router.get('/dashboard', canManage, async (_request, response) => {
    try { response.json({ orders: await service.listDashboard() }); }
    catch { response.status(500).json({ message: 'Não foi possível carregar as encomendas.' }); }
  });

  router.patch('/:id/status', canManage, async (request, response) => {
    const id = Number(request.params.id);
    const status = request.body?.status;
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647 || !['pending', 'accepted', 'in_progress', 'completed', 'rejected'].includes(status)) {
      response.status(400).json({ message: 'Indique uma encomenda e um estado válidos.' }); return;
    }
    try { response.json(await service.updateStatus(id, status)); }
    catch { response.status(500).json({ message: 'Não foi possível atualizar a encomenda.' }); }
  });

  router.delete('/:id', adminOnly, async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      response.status(400).json({ message: 'Indique uma encomenda válida.' }); return;
    }
    try {
      await service.delete(id);
      response.sendStatus(204);
    } catch {
      response.status(404).json({ message: 'A encomenda não foi encontrada.' });
    }
  });

  router.get('/', authenticated, controller.listMine);
  router.get('/:id', authenticated, controller.getMine);

  return router;
}
