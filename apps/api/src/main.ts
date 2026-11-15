import { env } from './infrastructure/config/env.js';
import { app } from './presentation/http/app.js';

const server = app.listen(env.PORT, env.HOST, () => {
  console.info(`PaDiaria API: http://${env.HOST}:${env.PORT}`);
});

server.on('error', (error) => {
  console.error('Failed to start API:', error.message);
  process.exitCode = 1;
});

let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  const timeout = setTimeout(() => process.exit(1), 10_000);
  timeout.unref();
  server.close((error) => {
    clearTimeout(timeout);
    process.exitCode = error ? 1 : 0;
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
