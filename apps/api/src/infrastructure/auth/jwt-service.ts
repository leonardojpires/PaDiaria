import jwt from 'jsonwebtoken';
import { readJwtConfig } from '../config/jwt.js';

const MAX_INT32 = 2 ** 31 - 1;

export function createJwtService(environment: NodeJS.ProcessEnv = process.env) {
  const config = readJwtConfig(environment);
  const issuer = 'padiaria-api';
  const audience = 'padiaria-web';

  function sign(userId: number): string {
    if (!Number.isInteger(userId) || userId <= 0 || userId > MAX_INT32) {
      throw new Error('O identificador do utilizador é inválido.');
    }

    return jwt.sign({}, config.secret, {
      algorithm: 'HS256',
      subject: String(userId),
      expiresIn: config.expiresIn,
      issuer,
      audience,
    });
  }

  function verify(token: string): { userId: number } {
    try {
      const payload = jwt.verify(token, config.secret, {
        algorithms: ['HS256'],
        issuer,
        audience,
      });

      if (typeof payload === 'string' || typeof payload.sub !== 'string' || !/^[1-9]\d*$/.test(payload.sub)) {
        throw new Error('Invalid subject');
      }

      const userId = Number(payload.sub);

      if (!Number.isInteger(userId) || userId > MAX_INT32 || !Number.isInteger(payload.exp)) {
        throw new Error('Invalid claims');
      }

      return { userId };
    } catch {
      throw new Error('Token inválido ou expirado.');
    }
  }

  return { sign, verify };
}
