import { Router } from 'express';
import type { Response } from 'express';
import { ChatInputError, type ChatService } from '../../application/chat/chat-service.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { createAuthCookie } from './auth-cookie.js';
import { requireRoles } from './auth-middleware.js';
import { ChatProviderConnectionError } from '../../infrastructure/chat/groq-chat-interpreter.js';

export function createChatRouter(
  service: ChatService,
  authorizeUser: AuthorizeUser,
  authCookie: ReturnType<typeof createAuthCookie>,
) {
  const router = Router();
  router.use(requireRoles(authorizeUser, authCookie, ['customer', 'staff', 'admin']));
  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  function sendError(response: Response, error: unknown) {
    if (error instanceof ChatInputError) {
      response.status(400).json({ message: error.message });
      return;
    }

    // Do not expose provider responses, credentials or database errors.
    const message = error instanceof ChatProviderConnectionError
      ? error.message
      : 'O assistente está indisponível de momento. Tente novamente.';
    console.error('Chat request failed:', error instanceof Error ? error.name : 'Unknown error');
    response.status(503).json({ message });
  }

  router.get('/', async (_request, response) => {
    try {
      response.json(await service.current(response.locals.authenticatedUser.id));
    } catch (error) {
      sendError(response, error);
    }
  });

  router.post('/messages', async (request, response) => {
    const body: unknown = request.body;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      response.status(400).json({ message: 'Envie uma mensagem ou uma resposta válida.' });
      return;
    }

    // Accept only the latest input. Identity and conversation state belong to the server.
    if (Object.keys(body).some(key => key !== 'message' && key !== 'selection')) {
      response.status(400).json({ message: 'Envie apenas a mensagem ou a resposta atual.' });
      return;
    }

    const message = 'message' in body ? body.message : '';
    const selection = 'selection' in body ? body.selection : undefined;
    const validSelection = selection === undefined || typeof selection === 'string'
      || typeof selection === 'number'
      || (Array.isArray(selection) && selection.every(id => typeof id === 'number'));

    if (typeof message !== 'string' || !validSelection) {
      response.status(400).json({ message: 'Envie uma mensagem ou uma resposta válida.' });
      return;
    }

    try {
      response.json(await service.send(response.locals.authenticatedUser.id, message, selection));
    } catch (error) {
      sendError(response, error);
    }
  });

  return router;
}
