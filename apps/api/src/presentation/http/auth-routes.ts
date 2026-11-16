import { Router } from 'express';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { LoginUser } from '../../application/auth/login-user.js';
import type { RegisterUser } from '../../application/auth/register-user.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createAuthController } from './auth-controller.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

interface AuthDependencies {
  registerUser: RegisterUser;
  loginUser: LoginUser;
  authorizeUser: AuthorizeUser;
  authCookie: AuthCookie;
}

export function createAuthRouter(dependencies: AuthDependencies): Router {
  const router = Router();
  const controller = createAuthController(dependencies);

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', controller.me);

  return router;
}
