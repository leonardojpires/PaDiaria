import type { Request, Response } from 'express';
import { UnitNotFoundError } from '../../application/catalog/unit-service.js';
import type { UnitService, CreateUnitInput, UpdateUnitInput } from '../../application/catalog/unit-service.js';

const MAX_INT32 = 2 ** 31 - 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id <= MAX_INT32 ? id : null;
}

function parseUnitBody(body: unknown): CreateUnitInput | UpdateUnitInput | null {
  if (!isRecord(body) || typeof body.name !== 'string' || typeof body.abbreviation !== 'string') return null;
  const name = body.name.trim();
  const abbreviation = body.abbreviation.trim();
  if (!name || name.length > 255 || !abbreviation || abbreviation.length > 20) return null;
  return { name, abbreviation };
}

function unitResponse(unit: { id: number | null; name: string; abbreviation: string }) {
  if (unit.id === null) throw new Error('A unidade não tem identificador.');
  return { id: unit.id, name: unit.name, abbreviation: unit.abbreviation };
}

function sendError(response: Response, error: unknown): void {
  if (error instanceof UnitNotFoundError) {
    response.status(404).json({ message: error.message });
    return;
  }

  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY') {
    response.status(409).json({ message: 'Já existe uma unidade com este nome ou abreviatura.' });
    return;
  }

  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_ROW_IS_REFERENCED_2') {
    response.status(409).json({ message: 'Não é possível remover uma unidade usada no catálogo.' });
    return;
  }

  console.error('Unit request failed:', error instanceof Error ? error.message : 'Unknown error');
  response.status(500).json({ message: 'Ocorreu um erro interno.' });
}

export function createUnitController(service: UnitService) {
  return {
    list: async (_request: Request, response: Response) => {
      try {
        response.json({ units: (await service.list()).map(unitResponse) });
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
        response.json({ unit: unitResponse(await service.get(id)) });
      } catch (error) {
        sendError(response, error);
      }
    },

    create: async (request: Request, response: Response) => {
      const input = parseUnitBody(request.body);
      if (!input) {
        response.status(400).json({ message: 'Indique um nome (até 255 caracteres) e uma abreviatura (até 20 caracteres).' });
        return;
      }
      try {
        response.status(201).json({ unit: unitResponse(await service.create(input)) });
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
      const input = parseUnitBody(request.body);
      if (!input) {
        response.status(400).json({ message: 'Indique um nome (até 255 caracteres) e uma abreviatura (até 20 caracteres).' });
        return;
      }
      try {
        response.json({ unit: unitResponse(await service.update(id, input)) });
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
