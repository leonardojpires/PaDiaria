export type UserRole = 'customer' | 'staff' | 'admin';

const MAX_INT32 = 2 ** 31 - 1;

export interface UserProps {
  id?: number;
  name: string;
  email: string;
  passwordHash: string;
  phone?: string | null;
  address?: string | null;
  role?: UserRole;
}

export class User {
  readonly id: number | null;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly address: string | null;
  readonly role: UserRole;
  #passwordHash: string;

  constructor(props: UserProps) {
    const name = props.name.trim();
    const email = props.email.trim().toLowerCase();
    const phone = props.phone?.trim() || null;
    const address = props.address?.trim() || null;
    const role = props.role ?? 'customer';

    if (props.id !== undefined && (!Number.isInteger(props.id) || props.id <= 0 || props.id > MAX_INT32)) {
      throw new Error('O identificador do utilizador é inválido.');
    }

    if (!name || name.length > 255) {
      throw new Error('O nome deve ter entre 1 e 255 caracteres.');
    }

    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('O endereço de e-mail é inválido.');
    }

    if (!props.passwordHash.trim() || props.passwordHash.length > 255) {
      throw new Error('O hash da palavra-passe é inválido.');
    }

    if (phone && phone.length > 20) {
      throw new Error('O telefone não pode exceder 20 caracteres.');
    }

    if (!['customer', 'staff', 'admin'].includes(role)) {
      throw new Error('O papel do utilizador é inválido.');
    }

    this.id = props.id ?? null;
    this.name = name;
    this.email = email;
    this.phone = phone;
    this.address = address;
    this.role = role;
    this.#passwordHash = props.passwordHash;
  }

  get passwordHash(): string {
    return this.#passwordHash;
  }
}
