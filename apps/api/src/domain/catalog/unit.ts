const MAX_INT32 = 2 ** 31 - 1;

export interface UnitProps {
  id?: number;
  name: string;
  abbreviation: string;
}

export class Unit {
  readonly id: number | null;
  readonly name: string;
  readonly abbreviation: string;

  constructor(props: UnitProps) {
    const name = props.name.trim();
    const abbreviation = props.abbreviation.trim();

    if (props.id !== undefined && (!Number.isInteger(props.id) || props.id <= 0 || props.id > MAX_INT32)) {
      throw new Error('O identificador da unidade é inválido.');
    }

    if (!name || name.length > 255) {
      throw new Error('O nome da unidade deve ter entre 1 e 255 caracteres.');
    }

    if (!abbreviation || abbreviation.length > 20) {
      throw new Error('A abreviatura deve ter entre 1 e 20 caracteres.');
    }

    this.id = props.id ?? null;
    this.name = name;
    this.abbreviation = abbreviation;
  }
}
