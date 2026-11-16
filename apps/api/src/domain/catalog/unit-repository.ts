import type { Unit } from './unit.js';

export interface UnitRepository {
  findAll(): Promise<Unit[]>;
  findById(id: number): Promise<Unit | null>;
  create(unit: Unit): Promise<Unit>;
  update(unit: Unit): Promise<Unit>;
  delete(id: number): Promise<void>;
}
