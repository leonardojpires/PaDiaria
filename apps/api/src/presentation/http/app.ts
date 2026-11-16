import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import type { UserRepository } from '../../domain/users/user-repository.js';
import { RegisterUser } from '../../application/auth/register-user.js';
import { LoginUser } from '../../application/auth/login-user.js';
import { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { BcryptPasswordHasher } from '../../infrastructure/auth/bcrypt-password-hasher.js';
import { createJwtService } from '../../infrastructure/auth/jwt-service.js';
import { MysqlUserRepository } from '../../infrastructure/database/mysql-user-repository.js';
import { createAuthCookie } from './auth-cookie.js';
import { createAuthRouter } from './auth-routes.js';

export function createApp(users: UserRepository = new MysqlUserRepository()) {
  const app = express();
  const passwords = new BcryptPasswordHasher();
  const tokens = createJwtService();
  const authCookie = createAuthCookie();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRouter({
    registerUser: new RegisterUser(users, passwords, tokens),
    loginUser: new LoginUser(users, passwords, tokens),
    authorizeUser: new AuthorizeUser(users, tokens),
    authCookie,
  }));
  app.use((_request, response) => response.status(404).json({ message: 'Recurso não encontrado.' }));
  return app;
}
