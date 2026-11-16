import { Filling } from '../../domain/catalog/filling.js';
import { Flavour } from '../../domain/catalog/flavour.js';
import { Frosting } from '../../domain/catalog/frosting.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { CatalogItemService } from '../../application/catalog/catalog-item-service.js';
import { MysqlFillingRepository } from '../../infrastructure/database/mysql-filling-repository.js';
import { MysqlFlavourRepository } from '../../infrastructure/database/mysql-flavour-repository.js';
import { MysqlFrostingRepository } from '../../infrastructure/database/mysql-frosting-repository.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createCatalogRouter } from './catalog-routes.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function createCatalogModule(auth: { authorizeUser: AuthorizeUser; authCookie: AuthCookie }) {
  const router = createCatalogRouter({
    fillings: new CatalogItemService(new MysqlFillingRepository(), Filling),
    flavours: new CatalogItemService(new MysqlFlavourRepository(), Flavour),
    frosting: new CatalogItemService(new MysqlFrostingRepository(), Frosting),
    ...auth,
  });

  return { router };
}
