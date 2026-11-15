import 'dotenv/config';

export function readJwtConfig(environment: NodeJS.ProcessEnv = process.env) {
  const secret = environment.JWT_SECRET ?? '';
  const expiresIn = Number(environment.JWT_EXPIRES_IN_SECONDS ?? '900');

  if (Buffer.byteLength(secret.trim(), 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes. Use a randomly generated secret.');
  }

  if (!Number.isSafeInteger(expiresIn) || expiresIn <= 0) {
    throw new Error('JWT_EXPIRES_IN_SECONDS must be a positive integer.');
  }

  return { secret, expiresIn };
}
