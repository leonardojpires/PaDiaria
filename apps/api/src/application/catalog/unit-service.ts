import { Unit } from '../../domain/catalog/unit.js';
import type { UnitRepository } from '../../domain/catalog/unit-repository.js';

export interface CreateUnitInput {
  name: string;
  abbreviation: string;
}

export interface UpdateUnitInput extends CreateUnitInput {}

export class UnitNotFoundError extends Error {
  constructor() {
    super('A unidade não foi encontrada.');
    this.name = 'UnitNotFoundError';
  }
}

export class UnitService {
  constructor(private readonly units: UnitRepository) {}

  list(): Promise<Unit[]> {
    return this.units.findAll();
  }

  async get(id: number): Promise<Unit> {
    const unit = await this.units.findById(id);
    if (!unit) throw new UnitNotFoundError();
    return unit;
  }

  create(input: CreateUnitInput): Promise<Unit> {
    return this.units.create(new Unit(input));
  }

  async update(id: number, input: UpdateUnitInput): Promise<Unit> {
    const existingUnit = await this.get(id);
    if (existingUnit.id === null) throw new Error('A unidade ainda não tem um identificador.');

    return this.units.update(new Unit({ id: existingUnit.id, ...input }));
  }

  async delete(id: number): Promise<void> {
    await this.get(id);
    await this.units.delete(id);
  }
}
