import type { Pool } from 'mysql2/promise';
import { Filling } from '../../domain/catalog/filling.js';
import { MysqlCatalogItemRepository } from './mysql-catalog-item-repository.js';
import { pool } from './pool.js';

export class MysqlFillingRepository extends MysqlCatalogItemRepository<Filling> {
  constructor(database: Pick<Pool, 'execute'> = pool) {
    super('fillings', props => new Filling(props), database);
  }
}
