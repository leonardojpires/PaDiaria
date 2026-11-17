import type { CatalogItem, CatalogItemProps } from '../../domain/catalog/catalog-item.js';
import type { CatalogItemRepository } from '../../domain/catalog/catalog-item-repository.js';
import type { UnitRepository } from '../../domain/catalog/unit-repository.js';
import { UnitNotFoundError } from './unit-service.js';

export interface CreateCatalogItemInput {
  name: string;
  price: number;
  stockQuantity?: number;
  unitId: number;
}

export interface UpdateCatalogItemInput {
  name: string;
  price: number;
  stockQuantity: number;
  unitId: number;
}

type CatalogItemClass<T extends CatalogItem> = new (catalogItemData: CatalogItemProps) => T;

export class CatalogItemNotFoundError extends Error {
  constructor() {
    super('O artigo de catálogo não foi encontrado.');
    this.name = 'CatalogItemNotFoundError';
  }
}

export class CatalogItemService<T extends CatalogItem> {
  constructor(
    private readonly items: CatalogItemRepository<T>,
    private readonly itemClass: CatalogItemClass<T>,
    private readonly units: UnitRepository,
  ) {}

  list(): Promise<T[]> {
    return this.items.findAll();
  }

  async get(id: number): Promise<T> {
    const item = await this.items.findById(id);
    if (!item) {
      throw new CatalogItemNotFoundError();
    }

    return item;
  }

  async create(input: CreateCatalogItemInput): Promise<T> {
    if (!await this.units.findById(input.unitId)) throw new UnitNotFoundError();
    const item = new this.itemClass(input);
    return this.items.create(item);
  }

  async update(id: number, input: UpdateCatalogItemInput): Promise<T> {
    const existingItem = await this.get(id);
    if (!await this.units.findById(input.unitId)) throw new UnitNotFoundError();
    if (existingItem.id === null) {
      throw new Error('O artigo de catálogo ainda não tem um identificador.');
    }

    const updatedItem = new this.itemClass({
      id: existingItem.id,
      name: input.name,
      price: input.price,
      stockQuantity: input.stockQuantity,
      unitId: input.unitId,
    });

    return this.items.update(updatedItem);
  }

  async delete(id: number): Promise<void> {
    await this.get(id);
    await this.items.delete(id);
  }
}
