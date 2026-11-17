import Groq from 'groq-sdk';
import { ChatService } from '../../application/chat/chat-service.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { GroqChatInterpreter } from '../../infrastructure/chat/groq-chat-interpreter.js';
import { MysqlFlavourRepository } from '../../infrastructure/database/mysql-flavour-repository.js';
import { MysqlFillingRepository } from '../../infrastructure/database/mysql-filling-repository.js';
import { MysqlFrostingRepository } from '../../infrastructure/database/mysql-frosting-repository.js';
import type { createAuthCookie } from './auth-cookie.js';
import { createChatRouter } from './chat-routes.js';

export function createChatModule(auth: { authorizeUser: AuthorizeUser; authCookie: ReturnType<typeof createAuthCookie> }) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim();
  const interpreter = apiKey && model
    ? new GroqChatInterpreter(new Groq({ apiKey, timeout: 20000, maxRetries: 0 }), model)
    : null;

  // One service per application, so all requests share the per-user drafts.
  const service = new ChatService(
    new MysqlFlavourRepository(),
    new MysqlFillingRepository(),
    new MysqlFrostingRepository(),
    async (message, context) => {
      if (!interpreter) throw new Error('Groq is not configured.');
      return interpreter.interpret(message, context);
    },
  );

  return { service, router: createChatRouter(service, auth.authorizeUser, auth.authCookie) };
}
