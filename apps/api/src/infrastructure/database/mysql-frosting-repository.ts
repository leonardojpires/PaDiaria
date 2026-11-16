import type { Pool } from 'mysql2/promise';
import { Frosting } from '../../domain/catalog/frosting.js';
import { MysqlCatalogItemRepository } from './mysql-catalog-item-repository.js';
import { pool } from './pool.js';

export class MysqlFrostingRepository extends MysqlCatalogItemRepository<Frosting> {
  constructor(database: Pick<Pool, 'execute'> = pool) {
    super('frosting', props => new Frosting(props), database);
  }
}
