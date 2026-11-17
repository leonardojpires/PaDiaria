import type { Request, Response } from 'express';
import type { CatalogItem } from '../../domain/catalog/catalog-item.js';
import { CatalogItemNotFoundError } from '../../application/catalog/catalog-item-service.js';
import type { CatalogItemService, CreateCatalogItemInput, UpdateCatalogItemInput } from '../../application/catalog/catalog-item-service.js';

const MAX_INT32 = 2 ** 31 - 1;

interface CatalogItemResponse {
  id: number;
  name: string;
  price: number;
  stockQuantity: number;
  unitId: number | null;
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

  const price = body.price;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0 || price > 99999999.99 || Math.abs(price * 100 - Math.round(price * 100)) > 1e-8) return null;

  if (!Number.isInteger(body.unitId) || (body.unitId as number) <= 0 || (body.unitId as number) > MAX_INT32) return null;

  if (update && (!Number.isInteger(body.stockQuantity) || (body.stockQuantity as number) < 0 || (body.stockQuantity as number) > MAX_INT32)) {
    return null;
  }

  if (!update && body.stockQuantity !== undefined && (!Number.isInteger(body.stockQuantity) || (body.stockQuantity as number) < 0 || (body.stockQuantity as number) > MAX_INT32)) {
    return null;
  }

  if (update) return { name, price, stockQuantity: body.stockQuantity as number, unitId: body.unitId as number };
  return {
    name,
    price,
    unitId: body.unitId as number,
    ...(body.stockQuantity === undefined ? {} : { stockQuantity: body.stockQuantity as number }),
  };
}

function toResponse(item: CatalogItem): CatalogItemResponse {
  if (item.id === null) throw new Error('O artigo de catálogo não tem identificador.');
  return { id: item.id, name: item.name, price: item.price, stockQuantity: item.stockQuantity, unitId: item.unitId };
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

  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_NO_REFERENCED_ROW_2') {
    response.status(400).json({ message: 'A unidade selecionada não existe.' });
    return;
  }

  console.error('Catalog request failed:', error instanceof Error ? error.message : 'Unknown error');
  response.status(500).json({ message: 'Ocorreu um erro interno.' });
}

export function createCatalogController<T extends CatalogItem>(service: CatalogItemService<T>) {
  return {
    list: async (_request: Request, response: Response) => {
      try {
        const items = await service.list();
        response.json({ items: items.map(toResponse) });
      } catch (error) {
        sendError(response, error);
      }
    },

    get: async (request: Request, response: Response) => {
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
    },

    create: async (request: Request, response: Response) => {
      const input = parseCatalogItemBody(request.body, false);
      if (!input) {
        response.status(400).json({ message: 'Indique o nome, preço em euros com até duas casas decimais e quantidade em stock válidos.' });
        return;
      }

      try {
        response.status(201).json({ item: toResponse(await service.create(input)) });
      } catch (error) {
        sendError(response, error);
      }
    },

    update: async (request: Request, response: Response) => {
      const id = parseId(request.params.id);
      if (id === null) {
        response.status(400).json({ message: 'O identificador deve ser um número inteiro positivo.' });
        return;
      }

      const input = parseCatalogItemBody(request.body, true);
      if (!input) {
        response.status(400).json({ message: 'Indique o nome, preço em euros com até duas casas decimais e quantidade em stock válidos.' });
        return;
      }

      try {
        response.json({ item: toResponse(await service.update(id, input)) });
      } catch (error) {
        sendError(response, error);
      }
    },

    delete: async (request: Request, response: Response) => {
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
    },
  };
}
