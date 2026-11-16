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

  router.get('/', authenticated, controller.listMine);
  router.get('/:id', authenticated, controller.getMine);

  return router;
}
