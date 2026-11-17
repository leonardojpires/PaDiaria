import { Router } from 'express';
import type { CakePricingService } from '../../application/catalog/cake-pricing-service.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { createAuthCookie } from './auth-cookie.js';
import { requireRoles } from './auth-middleware.js';
import { createCakePricingController } from './cake-pricing-controller.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function createCakePricingRouter(
  service: CakePricingService,
  authorizeUser: AuthorizeUser,
  authCookie: AuthCookie,
): Router {
  const router = Router();
  const controller = createCakePricingController(service);
  const canRead = requireRoles(authorizeUser, authCookie, ['customer', 'staff', 'admin']);
  const canManage = requireRoles(authorizeUser, authCookie, ['staff', 'admin']);

  router.get('/', canRead, controller.get);
  router.put('/', canManage, controller.update);
  return router;
}
