import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { User } from '../../domain/users/user.js';
import type { UserRole } from '../../domain/users/user.js';
import type { UserRepository } from '../../domain/users/user-repository.js';
import { pool } from './pool.js';

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password: string;
  phone: string | null;
  address: string | null;
  role: UserRole;
}

function toUser(row: UserRow): User {
  return new User({
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password,
    phone: row.phone,
    address: row.address,
    role: row.role,
  });
}

export class MysqlUserRepository implements UserRepository {
  constructor(private readonly database: Pick<Pool, 'execute'> = pool) {}

  async findById(id: number): Promise<User | null> {
    const [rows] = await this.database.execute<UserRow[]>(
      'SELECT id, name, email, password, phone, address, role FROM users WHERE id = ? LIMIT 1',
      [id],
    );

    return rows[0] ? toUser(rows[0]) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const [rows] = await this.database.execute<UserRow[]>(
      'SELECT id, name, email, password, phone, address, role FROM users WHERE email = ? LIMIT 1',
      [email.trim().toLowerCase()],
    );

    return rows[0] ? toUser(rows[0]) : null;
  }

  async create(user: User): Promise<User> {
    if (user.id !== null) {
      throw new Error('O utilizador já tem um identificador.');
    }

    try {
      const [result] = await this.database.execute<ResultSetHeader>(
        'INSERT INTO users (name, email, password, phone, address, role) VALUES (?, ?, ?, ?, ?, ?)',
        [user.name, user.email, user.passwordHash, user.phone, user.address, user.role],
      );

      return new User({
        id: result.insertId,
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        phone: user.phone,
        address: user.address,
        role: user.role,
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ER_DUP_ENTRY') {
        throw new Error('Já existe um utilizador com este e-mail.');
      }

      throw error;
    }
  }
}
