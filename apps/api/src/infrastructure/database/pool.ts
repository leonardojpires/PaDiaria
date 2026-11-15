import { createPool } from 'mysql2/promise';
import { env } from '../config/env.js';

export const pool = createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 100,
  charset: 'utf8mb4',
});
