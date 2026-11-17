import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { OrderService } from '../../application/orders/order-service.js';
import { MysqlOrderRepository } from '../../infrastructure/database/mysql-order-repository.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createOrderRouter } from './order-routes.js';
import type { ChatService } from '../../application/chat/chat-service.js';
import { SubmitOrder } from '../../application/orders/submit-order.js';
import { MysqlFlavourRepository } from '../../infrastructure/database/mysql-flavour-repository.js';
import { MysqlFillingRepository } from '../../infrastructure/database/mysql-filling-repository.js';
import { MysqlFrostingRepository } from '../../infrastructure/database/mysql-frosting-repository.js';
import { MysqlCakePricingRepository } from '../../infrastructure/database/mysql-cake-pricing-repository.js';
import { MysqlUserRepository } from '../../infrastructure/database/mysql-user-repository.js';
import { NodemailerOrderAcceptedEmail } from '../../infrastructure/email/nodemailer-order-accepted-email.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

export function createOrderModule(auth: { authorizeUser: AuthorizeUser; authCookie: AuthCookie }, chat: ChatService) {
  const service = new OrderService(new MysqlOrderRepository(), new MysqlUserRepository(), new NodemailerOrderAcceptedEmail());
  const submitOrder = new SubmitOrder(chat, service, new MysqlFlavourRepository(), new MysqlFillingRepository(), new MysqlFrostingRepository(), new MysqlCakePricingRepository());
  const router = createOrderRouter(service, auth.authorizeUser, auth.authCookie, submitOrder);
  return { router };
}
