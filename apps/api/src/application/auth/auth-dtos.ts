import type { User, UserRole } from '../../domain/users/user.js';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  address?: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  role: UserRole;
}

export interface AuthenticationResult {
  user: AuthenticatedUser;
  token: string;
}

export function toAuthenticatedUser(user: User): AuthenticatedUser {
  if (user.id === null) {
    throw new Error('O utilizador ainda não foi guardado.');
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
  };
}
