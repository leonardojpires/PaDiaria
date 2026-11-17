import { Filling } from '../../domain/catalog/filling.js';
import { Flavour } from '../../domain/catalog/flavour.js';
import { Frosting } from '../../domain/catalog/frosting.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { CatalogItemService } from '../../application/catalog/catalog-item-service.js';
import { UnitService } from '../../application/catalog/unit-service.js';
import { MysqlFillingRepository } from '../../infrastructure/database/mysql-filling-repository.js';
import { MysqlFlavourRepository } from '../../infrastructure/database/mysql-flavour-repository.js';
import { MysqlFrostingRepository } from '../../infrastructure/database/mysql-frosting-repository.js';
import { MysqlUnitRepository } from '../../infrastructure/database/mysql-unit-repository.js';
import { CakePricingService } from '../../application/catalog/cake-pricing-service.js';
import { MysqlCakePricingRepository } from '../../infrastructure/database/mysql-cake-pricing-repository.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createCatalogRouter } from './catalog-routes.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function createCatalogModule(auth: { authorizeUser: AuthorizeUser; authCookie: AuthCookie }) {
  const units = new MysqlUnitRepository();
  const router = createCatalogRouter({
    fillings: new CatalogItemService(new MysqlFillingRepository(), Filling, units),
    flavours: new CatalogItemService(new MysqlFlavourRepository(), Flavour, units),
    frosting: new CatalogItemService(new MysqlFrostingRepository(), Frosting, units),
    pricing: new CakePricingService(new MysqlCakePricingRepository()),
    units: new UnitService(units),
    ...auth,
  });

  return { router };
}
