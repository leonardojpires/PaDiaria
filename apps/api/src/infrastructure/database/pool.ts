import { createPool } from 'mysql2/promise';
import { databaseConfig } from '../config/database.js';

export const pool = createPool({
  ...databaseConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 100,
});
