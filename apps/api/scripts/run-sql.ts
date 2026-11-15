import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createConnection } from 'mysql2/promise';
import { databaseConfig } from '../src/infrastructure/config/database.js';

const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
const sqlPath = resolve(projectRoot, process.argv[2] ?? 'database/schema.sql');

try {
  const sql = await readFile(sqlPath, 'utf8');
  const connection = await createConnection({
    ...databaseConfig,
    // Only this local SQL-file command needs multiple statements.
    multipleStatements: true,
  });

  try {
    console.info(
      `Running SQL on ${databaseConfig.host}:${databaseConfig.port}/${databaseConfig.database}`,
    );
    await connection.query(sql);
    console.info('SQL file executed successfully.');
  } finally {
    await connection.end();
  }
} catch (error) {
  console.error(
    'SQL execution failed:',
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
}
