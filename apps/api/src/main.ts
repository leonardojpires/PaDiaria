import { env } from './infrastructure/config/env.js';
import { createApp } from './presentation/http/app.js';

const server = createApp().listen(env.PORT, env.HOST, () => {
  console.info(`PaDiaria API: http://${env.HOST}:${env.PORT}`);
});

server.on('error', (error) => {
  console.error('Failed to start API:', error.message);
  process.exitCode = 1;
});
