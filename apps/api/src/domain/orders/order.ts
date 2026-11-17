const MAX_INT32 = 2 ** 31 - 1;
const MAX_WEIGHT = 999999.99;
const MAX_PRICE = 99999999.99;

export interface OrderProps {
  id?: number;
  userId: number;
  flavourId: number;
  frostingId?: number | null;
  fillingIds?: number[];
  weight: number;
  paymentType: string | null;
  format: string;
  price: number;
  status?: string;
}

function isValidId(id: number): boolean {
  return Number.isInteger(id) && id > 0 && id <= MAX_INT32;
}

function isValidDecimal(value: number, max: number): boolean {
  return Number.isFinite(value) && value <= max && Math.abs(Math.round(value * 100) - value * 100) < 1e-6;
}

export class Order {
  readonly id: number | null;
  readonly userId: number;
  readonly flavourId: number;
  readonly frostingId: number | null;
  readonly fillingIds: readonly number[];
  readonly weight: number;
  readonly paymentType: string | null;
  readonly format: string;
  readonly price: number;
  readonly status: string;

  constructor(props: OrderProps) {
    const paymentType = props.paymentType?.trim() ?? null;
    const format = props.format.trim();
    const status = (props.status ?? 'pending').trim();
    const fillingIds = props.fillingIds ?? [];

    if (props.id !== undefined && !isValidId(props.id)) {
      throw new Error('O identificador da encomenda é inválido.');
    }

    if (!isValidId(props.userId) || !isValidId(props.flavourId)) {
      throw new Error('O utilizador e o sabor da encomenda são inválidos.');
    }

    if (props.frostingId !== undefined && props.frostingId !== null && !isValidId(props.frostingId)) {
      throw new Error('A cobertura da encomenda é inválida.');
    }

    if (!Array.isArray(fillingIds) || fillingIds.some(id => !isValidId(id)) || new Set(fillingIds).size !== fillingIds.length) {
      throw new Error('Os recheios da encomenda são inválidos ou repetidos.');
    }

    if (!isValidDecimal(props.weight, MAX_WEIGHT) || props.weight <= 0) {
      throw new Error('O peso deve ser positivo e ter no máximo duas casas decimais.');
    }

    if ((paymentType !== null && (!paymentType || paymentType.length > 50)) || !format || format.length > 50 || !status || status.length > 50) {
      throw new Error('O pagamento, formato e estado são obrigatórios e não podem exceder 50 caracteres.');
    }

    if (!isValidDecimal(props.price, MAX_PRICE) || props.price < 0) {
      throw new Error('O preço deve ser não negativo e ter no máximo duas casas decimais.');
    }

    this.id = props.id ?? null;
    this.userId = props.userId;
    this.flavourId = props.flavourId;
    this.frostingId = props.frostingId ?? null;
    this.fillingIds = [...fillingIds];
    this.weight = props.weight;
    this.paymentType = paymentType;
    this.format = format;
    this.price = props.price;
    this.status = status;
  }
}
