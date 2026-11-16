import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Unit } from '../../domain/catalog/unit.js';
import type { UnitRepository } from '../../domain/catalog/unit-repository.js';
import { pool } from './pool.js';

interface UnitRow extends RowDataPacket {
  id: number;
  name: string;
  abbreviation: string;
}

function toUnit(row: UnitRow): Unit {
  return new Unit({ id: row.id, name: row.name, abbreviation: row.abbreviation });
}

export class MysqlUnitRepository implements UnitRepository {
  constructor(private readonly database: Pick<Pool, 'execute'> = pool) {}

  async findAll(): Promise<Unit[]> {
    const [rows] = await this.database.execute<UnitRow[]>(
      'SELECT id, name, abbreviation FROM units ORDER BY id',
    );
    return rows.map(toUnit);
  }

  async findById(id: number): Promise<Unit | null> {
    const [rows] = await this.database.execute<UnitRow[]>(
      'SELECT id, name, abbreviation FROM units WHERE id = ? LIMIT 1',
      [id],
    );
    return rows[0] ? toUnit(rows[0]) : null;
  }

  async create(unit: Unit): Promise<Unit> {
    if (unit.id !== null) throw new Error('A unidade já tem um identificador.');

    const [result] = await this.database.execute<ResultSetHeader>(
      'INSERT INTO units (name, abbreviation) VALUES (?, ?)',
      [unit.name, unit.abbreviation],
    );

    return new Unit({ id: result.insertId, name: unit.name, abbreviation: unit.abbreviation });
  }

  async update(unit: Unit): Promise<Unit> {
    if (unit.id === null) throw new Error('A unidade ainda não tem um identificador.');

    await this.database.execute<ResultSetHeader>(
      'UPDATE units SET name = ?, abbreviation = ? WHERE id = ?',
      [unit.name, unit.abbreviation, unit.id],
    );

    const updatedUnit = await this.findById(unit.id);
    if (!updatedUnit) throw new Error('A unidade não existe.');
    return updatedUnit;
  }

  async delete(id: number): Promise<void> {
    await this.database.execute<ResultSetHeader>('DELETE FROM units WHERE id = ?', [id]);
  }
}
