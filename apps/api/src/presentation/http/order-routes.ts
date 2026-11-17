import { Router } from 'express';
import type { OrderService } from '../../application/orders/order-service.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createOrderController } from './order-controller.js';
import { requireRoles } from './auth-middleware.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function createOrderRouter(service: OrderService, authorizeUser: AuthorizeUser, authCookie: AuthCookie): Router {
  const router = Router();
  const controller = createOrderController(service);
  const authenticated = requireRoles(authorizeUser, authCookie, ['customer', 'staff', 'admin']);
  const canManage = requireRoles(authorizeUser, authCookie, ['staff', 'admin']);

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
    try { await service.updateStatus(id, status); response.sendStatus(204); }
    catch { response.status(500).json({ message: 'Não foi possível atualizar a encomenda.' }); }
  });

  router.get('/', authenticated, controller.listMine);
  router.get('/:id', authenticated, controller.getMine);

  return router;
}
