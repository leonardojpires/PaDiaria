import { User } from '../../domain/users/user.js';
import type { UserRepository } from '../../domain/users/user-repository.js';
import type { PasswordHasher, TokenService } from './auth-ports.js';
import type { AuthenticationResult, RegisterInput } from './auth-dtos.js';
import { toAuthenticatedUser } from './auth-dtos.js';
import { validatePassword } from './password-policy.js';

export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly passwords: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(input: RegisterInput): Promise<AuthenticationResult> {
    validatePassword(input.password);

    const passwordHash = await this.passwords.hash(input.password);
    const user = new User({
      name: input.name,
      email: input.email,
      passwordHash,
      phone: input.phone ?? null,
      address: input.address ?? null,
      role: 'customer',
    });
    const savedUser = await this.users.create(user);
    const authenticatedUser = toAuthenticatedUser(savedUser);

    return {
      user: authenticatedUser,
      token: this.tokens.sign(authenticatedUser.id),
    };
  }
}
