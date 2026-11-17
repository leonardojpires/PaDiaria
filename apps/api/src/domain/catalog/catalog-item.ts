const MAX_INT32 = 2 ** 31 - 1;

export interface CatalogItemProps {
  id?: number;
  name: string;
  price?: number;
  stockQuantity?: number;
  unitId?: number | null;
}

export class CatalogItem {
  readonly id: number | null;
  readonly name: string;
  readonly price: number;
  readonly stockQuantity: number;
  readonly unitId: number | null;

  constructor(props: CatalogItemProps) {
    const name = props.name.trim();
    const price = props.price ?? 0;
    const stockQuantity = props.stockQuantity ?? 0;
    const unitId = props.unitId ?? null;

    if (props.id !== undefined && (!Number.isInteger(props.id) || props.id <= 0 || props.id > MAX_INT32)) {
      throw new Error('O identificador do artigo de catálogo é inválido.');
    }

    if (!name || name.length > 255) {
      throw new Error('O nome deve ter entre 1 e 255 caracteres.');
    }

    const priceInCents = price * 100;
    if (!Number.isFinite(price) || price < 0 || price > 99999999.99 || Math.abs(priceInCents - Math.round(priceInCents)) > 1e-8) {
      throw new Error('O preço deve ser um valor não negativo com até duas casas decimais.');
    }

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0 || stockQuantity > MAX_INT32) {
      throw new Error('A quantidade em stock deve ser um número inteiro não negativo.');
    }

    if (unitId !== null && (!Number.isInteger(unitId) || unitId <= 0 || unitId > MAX_INT32)) {
      throw new Error('A unidade de stock é inválida.');
    }

    this.id = props.id ?? null;
    this.name = name;
    this.price = Math.round(price * 100) / 100;
    this.stockQuantity = stockQuantity;
    this.unitId = unitId;
  }
}
