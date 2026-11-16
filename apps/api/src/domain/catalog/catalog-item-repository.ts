import type { CatalogItem } from './catalog-item.js';

export interface CatalogItemRepository<T extends CatalogItem> {
  findAll(): Promise<T[]>;
  findById(id: number): Promise<T | null>;
  create(item: T): Promise<T>;
  update(item: T): Promise<T>;
  delete(id: number): Promise<void>;
}
