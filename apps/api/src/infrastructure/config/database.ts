import { env } from './env.js';

export const databaseConfig = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  ...(env.DB_SSL ? { ssl: {} } : {}),
  charset: 'utf8mb4',
};
