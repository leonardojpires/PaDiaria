import type { UserRepository } from '../../domain/users/user-repository.js';
import type { PasswordHasher, TokenService } from './auth-ports.js';
import type { AuthenticationResult, LoginInput } from './auth-dtos.js';
import { toAuthenticatedUser } from './auth-dtos.js';
import { passwordFitsBcrypt } from './password-policy.js';

const DUMMY_PASSWORD_HASH = '$2b$12$lcPIvo3wXQtMnp3lKrNyQusd9GxA9B/7uvidiFMwmTtdWvWbNloG.';

export class LoginUser {
  constructor(
    private readonly users: UserRepository,
    private readonly passwords: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(input: LoginInput): Promise<AuthenticationResult> {
    if (!passwordFitsBcrypt(input.password)) {
      throw new Error('E-mail ou palavra-passe inválidos.');
    }

    const user = await this.users.findByEmail(input.email);
    const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const passwordMatches = await this.passwords.compare(input.password, passwordHash);

    if (!user || !passwordMatches) {
      throw new Error('E-mail ou palavra-passe inválidos.');
    }

    const authenticatedUser = toAuthenticatedUser(user);

    return {
      user: authenticatedUser,
      token: this.tokens.sign(authenticatedUser.id),
    };
  }
}
