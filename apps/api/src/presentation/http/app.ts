import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { createAuthModule } from './auth-module.js';
import { createCatalogModule } from './catalog-module.js';
import { createOrderModule } from './order-module.js';
import { createChatModule } from './chat-module.js';
import { createPaymentModule } from './payment-module.js';
import { createAdminUserRouter } from './admin-user-routes.js';

export function createApp() {
  const app = express();
  const frontendOrigin = process.env.APP_URL ? new URL(process.env.APP_URL).origin : '';
  const authModule = createAuthModule();
  const catalogModule = createCatalogModule(authModule);
  const chatModule = createChatModule(authModule);
  const orderModule = createOrderModule(authModule, chatModule.service);
  const payments = createPaymentModule(chatModule.service, authModule);

  app.disable('x-powered-by');
  app.use((request, response, next) => {
    if (request.get('origin') === frontendOrigin && frontendOrigin) {
      response.setHeader('Access-Control-Allow-Origin', frontendOrigin);
      response.setHeader('Access-Control-Allow-Credentials', 'true');
      response.setHeader('Vary', 'Origin');
      if (request.method === 'OPTIONS') {
        response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        response.sendStatus(204);
        return;
      }
    }
    next();
  });
  app.use(helmet());
  app.use('/api/payments/webhook', payments.webhook);
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.use('/api/auth', authModule.router);
  app.use('/api/admin/users', createAdminUserRouter(authModule.authorizeUser, authModule.authCookie));
  app.use('/api/catalog', catalogModule.router);
  app.use('/api/orders', orderModule.router);
  app.use('/api/chat', chatModule.router);
  app.use('/api/payments', payments.router);

  app.use((_request, response) => response.status(404).json({ message: 'Recurso não encontrado.' }));
  return app;
}
