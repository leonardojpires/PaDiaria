import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { OrderService } from '../../application/orders/order-service.js';
import { MysqlOrderRepository } from '../../infrastructure/database/mysql-order-repository.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createOrderRouter } from './order-routes.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function createOrderModule(auth: { authorizeUser: AuthorizeUser; authCookie: AuthCookie }) {
  const router = createOrderRouter(new OrderService(new MysqlOrderRepository()), auth.authorizeUser, auth.authCookie);
  return { router };
}
