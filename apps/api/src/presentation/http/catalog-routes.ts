import { Router } from 'express';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { CatalogItem } from '../../domain/catalog/catalog-item.js';
import type { Filling } from '../../domain/catalog/filling.js';
import type { Flavour } from '../../domain/catalog/flavour.js';
import type { Frosting } from '../../domain/catalog/frosting.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import { CatalogItemNotFoundError } from '../../application/catalog/catalog-item-service.js';
import type { CatalogItemService, CreateCatalogItemInput, UpdateCatalogItemInput } from '../../application/catalog/catalog-item-service.js';
import type { createAuthCookie } from './auth-cookie.js';

const MAX_INT32 = 2 ** 31 - 1;
type AuthCookie = ReturnType<typeof createAuthCookie>;

interface CatalogDependencies {
  fillings: CatalogItemService<Filling>;
  flavours: CatalogItemService<Flavour>;
  frosting: CatalogItemService<Frosting>;
  authorizeUser: AuthorizeUser;
  authCookie: AuthCookie;
}

interface CatalogItemResponse {
  id: number;
  name: string;
  stockQuantity: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id <= MAX_INT32 ? id : null;
}

function parseCatalogItemBody(body: unknown, update: false): CreateCatalogItemInput | null;
function parseCatalogItemBody(body: unknown, update: true): UpdateCatalogItemInput | null;
function parseCatalogItemBody(body: unknown, update: boolean): CreateCatalogItemInput | UpdateCatalogItemInput | null {
  if (!isRecord(body) || typeof body.name !== 'string') return null;

  const name = body.name.trim();
  if (!name || name.length > 255) return null;

  if (update && (!Number.isInteger(body.stockQuantity) || (body.stockQuantity as number) < 0 || (body.stockQuantity as number) > MAX_INT32)) {
    return null;
  }

  if (!update && body.stockQuantity !== undefined && (!Number.isInteger(body.stockQuantity) || (body.stockQuantity as number) < 0 || (body.stockQuantity as number) > MAX_INT32)) {
    return null;
  }

  if (update) return { name, stockQuantity: body.stockQuantity as number };
  return body.stockQuantity === undefined ? { name } : { name, stockQuantity: body.stockQuantity as number };
}

function toResponse(item: CatalogItem): CatalogItemResponse {
  if (item.id === null) throw new Error('O artigo de catálogo não tem identificador.');
  return { id: item.id, name: item.name, stockQuantity: item.stockQuantity };
}

function sendError(response: Response, error: unknown): void {
  if (error instanceof CatalogItemNotFoundError) {
    response.status(404).json({ message: error.message });
    return;
  }

  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_ROW_IS_REFERENCED_2') {
    response.status(409).json({ message: 'Não é possível eliminar este artigo porque está associado a encomendas.' });
    return;
  }

  console.error('Catalog request failed:', error instanceof Error ? error.message : 'Unknown error');
  response.status(500).json({ message: 'Ocorreu um erro interno.' });
}

function requireRoles(authorizeUser: AuthorizeUser, authCookie: AuthCookie, allowedRoles: ('customer' | 'staff' | 'admin')[]): RequestHandler {
  return async (request: Request, response: Response, next: NextFunction) => {
    const token = request.cookies?.[authCookie.name];
    if (typeof token !== 'string') {
      response.status(401).json({ message: 'Utilizador não autenticado.' });
      return;
    }

    try {
      await authorizeUser.execute(token, allowedRoles);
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

      console.error('Catalog authorization failed:', error instanceof Error ? error.message : 'Unknown error');
      response.status(500).json({ message: 'Ocorreu um erro interno.' });
    }
  };
}

function createItemRouter<T extends CatalogItem>(
  service: CatalogItemService<T>,
  authorizeUser: AuthorizeUser,
  authCookie: AuthCookie,
): Router {
  const router = Router();
  const canRead = requireRoles(authorizeUser, authCookie, ['customer', 'staff', 'admin']);
  const canManage = requireRoles(authorizeUser, authCookie, ['staff', 'admin']);

  router.get('/', canRead, async (_request, response) => {
    try {
      const items = await service.list();
      response.json({ items: items.map(toResponse) });
    } catch (error) {
      sendError(response, error);
    }
  });

  router.get('/:id', canRead, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ message: 'O identificador deve ser um número inteiro positivo.' });
      return;
    }

    try {
      response.json({ item: toResponse(await service.get(id)) });
    } catch (error) {
      sendError(response, error);
    }
  });

  router.post('/', canManage, async (request, response) => {
    const input = parseCatalogItemBody(request.body, false);
    if (!input) {
      response.status(400).json({ message: 'Indique um nome válido e uma quantidade em stock inteira não negativa.' });
      return;
    }

    try {
      response.status(201).json({ item: toResponse(await service.create(input)) });
    } catch (error) {
      sendError(response, error);
    }
  });

  router.put('/:id', canManage, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ message: 'O identificador deve ser um número inteiro positivo.' });
      return;
    }

    const input = parseCatalogItemBody(request.body, true);
    if (!input) {
      response.status(400).json({ message: 'Indique um nome válido e uma quantidade em stock inteira não negativa.' });
      return;
    }

    try {
      response.json({ item: toResponse(await service.update(id, input)) });
    } catch (error) {
      sendError(response, error);
    }
  });

  router.delete('/:id', canManage, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ message: 'O identificador deve ser um número inteiro positivo.' });
      return;
    }

    try {
      await service.delete(id);
      response.sendStatus(204);
    } catch (error) {
      sendError(response, error);
    }
  });

  return router;
}

export function createCatalogRouter(dependencies: CatalogDependencies): Router {
  const router = Router();
  router.use('/fillings', createItemRouter(dependencies.fillings, dependencies.authorizeUser, dependencies.authCookie));
  router.use('/flavours', createItemRouter(dependencies.flavours, dependencies.authorizeUser, dependencies.authCookie));
  router.use('/frosting', createItemRouter(dependencies.frosting, dependencies.authorizeUser, dependencies.authCookie));
  return router;
}
