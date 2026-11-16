import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import type { UserRepository } from '../../domain/users/user-repository.js';
import { Filling } from '../../domain/catalog/filling.js';
import { Flavour } from '../../domain/catalog/flavour.js';
import { Frosting } from '../../domain/catalog/frosting.js';
import { RegisterUser } from '../../application/auth/register-user.js';
import { LoginUser } from '../../application/auth/login-user.js';
import { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { CatalogItemService } from '../../application/catalog/catalog-item-service.js';
import { BcryptPasswordHasher } from '../../infrastructure/auth/bcrypt-password-hasher.js';
import { createJwtService } from '../../infrastructure/auth/jwt-service.js';
import { MysqlFillingRepository } from '../../infrastructure/database/mysql-filling-repository.js';
import { MysqlFlavourRepository } from '../../infrastructure/database/mysql-flavour-repository.js';
import { MysqlFrostingRepository } from '../../infrastructure/database/mysql-frosting-repository.js';
import { MysqlUserRepository } from '../../infrastructure/database/mysql-user-repository.js';
import { createAuthCookie } from './auth-cookie.js';
import { createAuthRouter } from './auth-routes.js';
import { createCatalogRouter } from './catalog-routes.js';

export function createApp(users: UserRepository = new MysqlUserRepository()) {
  const app = express();
  const passwords = new BcryptPasswordHasher();
  const tokens = createJwtService();
  const authCookie = createAuthCookie();
  const authorizeUser = new AuthorizeUser(users, tokens);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRouter({
    registerUser: new RegisterUser(users, passwords, tokens),
    loginUser: new LoginUser(users, passwords, tokens),
    authorizeUser,
    authCookie,
  }));
  app.use('/api/catalog', createCatalogRouter({
    fillings: new CatalogItemService(new MysqlFillingRepository(), Filling),
    flavours: new CatalogItemService(new MysqlFlavourRepository(), Flavour),
    frosting: new CatalogItemService(new MysqlFrostingRepository(), Frosting),
    authorizeUser,
    authCookie,
  }));
  app.use((_request, response) => response.status(404).json({ message: 'Recurso não encontrado.' }));
  return app;
}
