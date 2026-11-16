import type { Filling } from './filling.js';
import type { Flavour } from './flavour.js';
import type { Frosting } from './frosting.js';
import type { CatalogItemRepository } from './catalog-item-repository.js';

export type FillingRepository = CatalogItemRepository<Filling>;
export type FlavourRepository = CatalogItemRepository<Flavour>;
export type FrostingRepository = CatalogItemRepository<Frosting>;
