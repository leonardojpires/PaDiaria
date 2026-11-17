export type CatalogKind = 'fillings' | 'flavours' | 'frosting';

export interface CatalogItem {
  id: number;
  name: string;
  price: number;
  stockQuantity: number;
  unitId: number | null;
}

export interface StockUnit {
  id: number;
  name: string;
  abbreviation: string;
}

interface CatalogItemsResponse {
  items: CatalogItem[];
}

interface CatalogItemResponse {
  item: CatalogItem;
}

interface UnitsResponse { units: StockUnit[] }
interface UnitResponse { unit: StockUnit }
interface CakePricingResponse { pricePerKg: number }

async function request<T>(resource: CatalogKind | 'units' | 'pricing', path = '', options: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(`/catalog/${resource}${path}`), {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string'
      ? body.message
      : 'Não foi possível concluir o pedido. Tente novamente.';
    throw new Error(message);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const catalogApi = {
  async list(kind: CatalogKind): Promise<CatalogItem[]> {
    return (await request<CatalogItemsResponse>(kind)).items;
  },

  async create(kind: CatalogKind, input: { name: string; price: number; stockQuantity?: number; unitId: number }): Promise<CatalogItem> {
    return (await request<CatalogItemResponse>(kind, '', { method: 'POST', body: JSON.stringify(input) })).item;
  },

  async update(kind: CatalogKind, id: number, input: { name: string; price: number; stockQuantity: number; unitId: number }): Promise<CatalogItem> {
    return (await request<CatalogItemResponse>(kind, `/${id}`, { method: 'PUT', body: JSON.stringify(input) })).item;
  },

  remove(kind: CatalogKind, id: number): Promise<void> {
    return request<void>(kind, `/${id}`, { method: 'DELETE' });
  },
};

export const cakePricingApi = {
  async get(): Promise<number> {
    return (await request<CakePricingResponse>('pricing')).pricePerKg;
  },

  async update(pricePerKg: number): Promise<number> {
    return (await request<CakePricingResponse>('pricing', '', {
      method: 'PUT',
      body: JSON.stringify({ pricePerKg }),
    })).pricePerKg;
  },
};

export const unitApi = {
  async list(): Promise<StockUnit[]> {
    return (await request<UnitsResponse>('units')).units;
  },

  async create(input: { name: string; abbreviation: string }): Promise<StockUnit> {
    return (await request<UnitResponse>('units', '', { method: 'POST', body: JSON.stringify(input) })).unit;
  },

  async update(id: number, input: { name: string; abbreviation: string }): Promise<StockUnit> {
    return (await request<UnitResponse>('units', `/${id}`, { method: 'PUT', body: JSON.stringify(input) })).unit;
  },

  remove(id: number): Promise<void> {
    return request<void>('units', `/${id}`, { method: 'DELETE' });
  },
};
import { apiUrl } from './api-url';
