const MAX_INT32 = 2 ** 31 - 1;

export interface CatalogItemProps {
  id?: number;
  name: string;
  stockQuantity?: number;
  unitId?: number | null;
}

export class CatalogItem {
  readonly id: number | null;
  readonly name: string;
  readonly stockQuantity: number;
  readonly unitId: number | null;

  constructor(props: CatalogItemProps) {
    const name = props.name.trim();
    const stockQuantity = props.stockQuantity ?? 0;
    const unitId = props.unitId ?? null;

    if (props.id !== undefined && (!Number.isInteger(props.id) || props.id <= 0 || props.id > MAX_INT32)) {
      throw new Error('O identificador do artigo de catálogo é inválido.');
    }

    if (!name || name.length > 255) {
      throw new Error('O nome deve ter entre 1 e 255 caracteres.');
    }

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0 || stockQuantity > MAX_INT32) {
      throw new Error('A quantidade em stock deve ser um número inteiro não negativo.');
    }

    if (unitId !== null && (!Number.isInteger(unitId) || unitId <= 0 || unitId > MAX_INT32)) {
      throw new Error('A unidade de stock é inválida.');
    }

    this.id = props.id ?? null;
    this.name = name;
    this.stockQuantity = stockQuantity;
    this.unitId = unitId;
  }
}
