import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { CatalogItem, CatalogItemProps } from '../../domain/catalog/catalog-item.js';
import type { CatalogItemRepository } from '../../domain/catalog/catalog-item-repository.js';
import { pool } from './pool.js';

type CatalogTable = 'fillings' | 'flavours' | 'frosting';

interface CatalogItemRow extends RowDataPacket {
  id: number;
  name: string;
  price: number | string;
  stock_quantity: number;
  unit_id: number | null;
}

export class MysqlCatalogItemRepository<T extends CatalogItem> implements CatalogItemRepository<T> {
  constructor(
    private readonly table: CatalogTable,
    private readonly createItem: (props: CatalogItemProps) => T, /* It's a small function that creates the right domain instance for each type of data. 'props' are specific properties passed to the class instance */
    private readonly database: Pick<Pool, 'execute'> = pool,
  ) {}

  async findAll(): Promise<T[]> {
    const [rows] = await this.database.execute<CatalogItemRow[]>(
      `SELECT id, name, price, stock_quantity, unit_id FROM ${this.table} ORDER BY id`,
    );

    return rows.map(row => this.toItem(row));
  }

  async findById(id: number): Promise<T | null> {
    const [rows] = await this.database.execute<CatalogItemRow[]>(
      `SELECT id, name, price, stock_quantity, unit_id FROM ${this.table} WHERE id = ? LIMIT 1`,
      [id],
    );

    return rows[0] ? this.toItem(rows[0]) : null;
  }

  async create(item: T): Promise<T> {
    if (item.id !== null) {
      throw new Error('O artigo de catálogo já tem um identificador.');
    }

    const [result] = await this.database.execute<ResultSetHeader>(
      `INSERT INTO ${this.table} (name, price, stock_quantity, unit_id) VALUES (?, ?, ?, ?)`,
      [item.name, item.price, item.stockQuantity, item.unitId],
    );

    return this.createItem({ id: result.insertId, name: item.name, price: item.price, stockQuantity: item.stockQuantity, unitId: item.unitId });
  }

  async update(item: T): Promise<T> {
    if (item.id === null) {
      throw new Error('O artigo de catálogo ainda não tem um identificador.');
    }

    await this.database.execute<ResultSetHeader>(
      `UPDATE ${this.table} SET name = ?, price = ?, stock_quantity = ?, unit_id = ? WHERE id = ?`,
      [item.name, item.price, item.stockQuantity, item.unitId, item.id],
    );

    const updatedItem = await this.findById(item.id);
    if (!updatedItem) {
      throw new Error('O artigo de catálogo não existe.');
    }

    return updatedItem;
  }

  async delete(id: number): Promise<void> {
    await this.database.execute<ResultSetHeader>(
      `DELETE FROM ${this.table} WHERE id = ?`,
      [id],
    );
  }

  private toItem(row: CatalogItemRow): T {
    return this.createItem({ id: row.id, name: row.name, price: Number(row.price), stockQuantity: row.stock_quantity, unitId: row.unit_id });
  }
}
