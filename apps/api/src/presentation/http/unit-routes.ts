import { Router } from 'express';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { UnitService } from '../../application/catalog/unit-service.js';
import type { createAuthCookie } from './auth-cookie.js';
import { requireRoles } from './auth-middleware.js';
import { createUnitController } from './unit-controller.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function createUnitRouter(service: UnitService, authorizeUser: AuthorizeUser, authCookie: AuthCookie): Router {
  const router = Router();
  const controller = createUnitController(service);
  const canRead = requireRoles(authorizeUser, authCookie, ['customer', 'staff', 'admin']);
  const canManage = requireRoles(authorizeUser, authCookie, ['staff', 'admin']);

  router.get('/', canRead, controller.list);
  router.get('/:id', canRead, controller.get);
  router.post('/', canManage, controller.create);
  router.put('/:id', canManage, controller.update);
  router.delete('/:id', canManage, controller.delete);

  return router;
}
