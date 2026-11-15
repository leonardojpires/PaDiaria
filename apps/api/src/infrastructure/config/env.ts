import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV ?? 'development';
const host = (process.env.HOST ?? '127.0.0.1').trim();
const port = Number(process.env.PORT ?? '3000');

if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production.');
}

if (host.length === 0) {
  throw new Error('HOST must not be empty.');
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

export const env = { NODE_ENV: nodeEnv, HOST: host, PORT: port };
