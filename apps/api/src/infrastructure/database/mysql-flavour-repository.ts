import type { Pool } from 'mysql2/promise';
import { Flavour } from '../../domain/catalog/flavour.js';
import { MysqlCatalogItemRepository } from './mysql-catalog-item-repository.js';
import { pool } from './pool.js';

export class MysqlFlavourRepository extends MysqlCatalogItemRepository<Flavour> {
  constructor(database: Pick<Pool, 'execute'> = pool) {
    super('flavours', props => new Flavour(props), database);
  }
}
