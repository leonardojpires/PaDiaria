import type { UserRole } from '../../domain/users/user.js';
import type { UserRepository } from '../../domain/users/user-repository.js';
import type { TokenService } from './auth-ports.js';
import type { AuthenticatedUser } from './auth-dtos.js';
import { toAuthenticatedUser } from './auth-dtos.js';

export class AuthorizeUser {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  async execute(token: string, allowedRoles: UserRole[]): Promise<AuthenticatedUser> {
    const { userId } = this.tokens.verify(token);
    const user = await this.users.findById(userId);

    if (!user) {
      throw new Error('Utilizador não autenticado.');
    }

    if (!allowedRoles.includes(user.role)) {
      throw new Error('Não tem permissão para realizar esta ação.');
    }

    return toAuthenticatedUser(user);
  }
}
