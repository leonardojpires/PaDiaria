import type { UserRepository } from '../../domain/users/user-repository.js';
import { RegisterUser } from '../../application/auth/register-user.js';
import { LoginUser } from '../../application/auth/login-user.js';
import { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { BcryptPasswordHasher } from '../../infrastructure/auth/bcrypt-password-hasher.js';
import { createJwtService } from '../../infrastructure/auth/jwt-service.js';
import { MysqlUserRepository } from '../../infrastructure/database/mysql-user-repository.js';
import { createAuthCookie } from './auth-cookie.js';
import { createAuthRouter } from './auth-routes.js';

export function createAuthModule(users: UserRepository = new MysqlUserRepository()) {
  const passwords = new BcryptPasswordHasher();
  const tokens = createJwtService();
  const authCookie = createAuthCookie();
  const authorizeUser = new AuthorizeUser(users, tokens);

  const router = createAuthRouter({
    registerUser: new RegisterUser(users, passwords, tokens),
    loginUser: new LoginUser(users, passwords, tokens),
    authorizeUser,
    authCookie,
  });

  return { router, authorizeUser, authCookie };
}
