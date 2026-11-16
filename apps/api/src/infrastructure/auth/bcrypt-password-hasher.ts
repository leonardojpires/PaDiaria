import bcrypt from 'bcrypt';
import type { PasswordHasher } from '../../application/auth/auth-ports.js';

const BCRYPT_COST = 12;

export class BcryptPasswordHasher implements PasswordHasher {
  hash(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_COST);
  }

  compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
