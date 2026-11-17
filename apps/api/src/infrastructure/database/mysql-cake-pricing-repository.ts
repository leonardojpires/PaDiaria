import type { Pool, RowDataPacket } from 'mysql2/promise';
import type { CakePricingRepository } from '../../domain/catalog/cake-pricing-repository.js';
import { pool } from './pool.js';

interface CakePricingRow extends RowDataPacket {
  price_per_kg: number | string;
}

export class MysqlCakePricingRepository implements CakePricingRepository {
  constructor(private readonly database: Pick<Pool, 'execute'> = pool) {}

  async getPricePerKg(): Promise<number> {
    const [rows] = await this.database.execute<CakePricingRow[]>(
      'SELECT price_per_kg FROM cake_pricing WHERE id = 1 LIMIT 1',
    );

    if (!rows[0]) throw new Error('O preço base do bolo não está configurado.');
    return Number(rows[0].price_per_kg);
  }

  async setPricePerKg(pricePerKg: number): Promise<number> {
    await this.database.execute(
      'UPDATE cake_pricing SET price_per_kg = ? WHERE id = 1',
      [pricePerKg],
    );

    return this.getPricePerKg();
  }
}
