import { Router } from 'express';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { MysqlUserRepository } from '../../infrastructure/database/mysql-user-repository.js';
import type { createAuthCookie } from './auth-cookie.js';
import { requireRoles } from './auth-middleware.js';

export function createAdminUserRouter(authorizeUser: AuthorizeUser, authCookie: ReturnType<typeof createAuthCookie>) {
  const router = Router();
  const adminOnly = requireRoles(authorizeUser, authCookie, ['admin']);
  const users = new MysqlUserRepository();
  router.get('/', adminOnly, async (_request, response) => {
    try {
      response.json({ users: await users.listAdminUsers() });
    } catch (error) {
      console.error('Admin user list failed:', error instanceof Error ? error.message : 'Unknown error');
      response.status(500).json({ message: 'Não foi possível carregar os utilizadores.' });
    }
  });
  router.delete('/:id', adminOnly, async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) { response.sendStatus(400); return; }
    try {
      const result = await users.deleteAdminUser(id);
      if (result === 'not-found') { response.sendStatus(404); return; }
      if (result === 'has-orders') { response.status(409).json({ message: 'Este utilizador tem encomendas e não pode ser eliminado.' }); return; }
      response.sendStatus(204);
    } catch (error) {
      console.error('Admin user deletion failed:', error instanceof Error ? error.message : 'Unknown error');
      response.status(500).json({ message: 'Não foi possível eliminar o utilizador.' });
    }
  });
  return router;
}
