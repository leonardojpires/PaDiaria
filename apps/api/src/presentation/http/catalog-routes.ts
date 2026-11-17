import { Router } from 'express';
import type { CatalogItem } from '../../domain/catalog/catalog-item.js';
import type { Filling } from '../../domain/catalog/filling.js';
import type { Flavour } from '../../domain/catalog/flavour.js';
import type { Frosting } from '../../domain/catalog/frosting.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { CatalogItemService } from '../../application/catalog/catalog-item-service.js';
import type { UnitService } from '../../application/catalog/unit-service.js';
import type { CakePricingService } from '../../application/catalog/cake-pricing-service.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createCatalogController } from './catalog-controller.js';
import { requireRoles } from './auth-middleware.js';
import { createUnitRouter } from './unit-routes.js';
import { createCakePricingRouter } from './cake-pricing-routes.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

interface CatalogDependencies {
  fillings: CatalogItemService<Filling>;
  flavours: CatalogItemService<Flavour>;
  frosting: CatalogItemService<Frosting>;
  units: UnitService;
  pricing: CakePricingService;
  authorizeUser: AuthorizeUser;
  authCookie: AuthCookie;
}

function createItemRouter<T extends CatalogItem>(
  service: CatalogItemService<T>,
  authorizeUser: AuthorizeUser,
  authCookie: AuthCookie,
): Router {
  const router = Router();
  const controller = createCatalogController(service);
  const canRead = requireRoles(authorizeUser, authCookie, ['customer', 'staff', 'admin']);
  const canManage = requireRoles(authorizeUser, authCookie, ['staff', 'admin']);

  router.get('/', canRead, controller.list);
  router.get('/:id', canRead, controller.get);
  router.post('/', canManage, controller.create);
  router.put('/:id', canManage, controller.update);
  router.delete('/:id', canManage, controller.delete);

  return router;
}

export function createCatalogRouter(dependencies: CatalogDependencies): Router {
  const router = Router();
  router.use('/units', createUnitRouter(dependencies.units, dependencies.authorizeUser, dependencies.authCookie));
  router.use('/pricing', createCakePricingRouter(dependencies.pricing, dependencies.authorizeUser, dependencies.authCookie));
  router.use('/fillings', createItemRouter(dependencies.fillings, dependencies.authorizeUser, dependencies.authCookie));
  router.use('/flavours', createItemRouter(dependencies.flavours, dependencies.authorizeUser, dependencies.authCookie));
  router.use('/frosting', createItemRouter(dependencies.frosting, dependencies.authorizeUser, dependencies.authCookie));
  return router;
}
