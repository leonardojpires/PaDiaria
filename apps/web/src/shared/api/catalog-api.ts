export type CatalogKind = 'fillings' | 'flavours' | 'frosting';

export interface CatalogItem {
  id: number;
  name: string;
  stockQuantity: number;
}

interface CatalogItemsResponse {
  items: CatalogItem[];
}

interface CatalogItemResponse {
  item: CatalogItem;
}

async function request<T>(kind: CatalogKind, path = '', options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/catalog/${kind}${path}`, {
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

  async create(kind: CatalogKind, input: { name: string; stockQuantity?: number }): Promise<CatalogItem> {
    return (await request<CatalogItemResponse>(kind, '', { method: 'POST', body: JSON.stringify(input) })).item;
  },

  async update(kind: CatalogKind, id: number, input: { name: string; stockQuantity: number }): Promise<CatalogItem> {
    return (await request<CatalogItemResponse>(kind, `/${id}`, { method: 'PUT', body: JSON.stringify(input) })).item;
  },

  remove(kind: CatalogKind, id: number): Promise<void> {
    return request<void>(kind, `/${id}`, { method: 'DELETE' });
  },
};
