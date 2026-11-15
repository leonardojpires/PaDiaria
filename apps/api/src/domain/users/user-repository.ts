import type { User } from './user.js';

export interface UserRepository {
  findById(id: number): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  // Returns the saved user with its database-generated id.
  create(user: User): Promise<User>;
}
