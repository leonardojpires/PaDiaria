import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { UserRole } from '../../domain/users/user.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { createAuthCookie } from './auth-cookie.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function requireRoles(
  authorizeUser: AuthorizeUser,
  authCookie: AuthCookie,
  allowedRoles: UserRole[],
): RequestHandler {
  return async (request: Request, response: Response, next: NextFunction) => {
    const token = request.cookies?.[authCookie.name];
    if (typeof token !== 'string') {
      response.status(401).json({ message: 'Utilizador não autenticado.' });
      return;
    }

    try {
      response.locals.authenticatedUser = await authorizeUser.execute(token, allowedRoles);
      next();
    } catch (error) {
      if (error instanceof Error && error.message === 'Não tem permissão para realizar esta ação.') {
        response.status(403).json({ message: error.message });
        return;
      }

      if (error instanceof Error && ['Utilizador não autenticado.', 'Token inválido ou expirado.'].includes(error.message)) {
        authCookie.clear(response);
        response.status(401).json({ message: error.message });
        return;
      }

      console.error('Authorization failed:', error instanceof Error ? error.message : 'Unknown error');
      response.status(500).json({ message: 'Ocorreu um erro interno.' });
    }
  };
}
