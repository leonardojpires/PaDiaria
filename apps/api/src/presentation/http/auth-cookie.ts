import type { CookieOptions, Response } from 'express';
import { readJwtConfig } from '../../infrastructure/config/jwt.js';

export function createAuthCookie(environment: NodeJS.ProcessEnv = process.env) {
  const { expiresIn } = readJwtConfig(environment);
  const name = 'access_token';
  const options: CookieOptions = {
    httpOnly: true,
    secure: environment.NODE_ENV === 'production',
    sameSite: environment.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
  };

  function set(response: Response, token: string): void {
    response.cookie(name, token, { ...options, maxAge: expiresIn * 1000 });
  }

  function clear(response: Response): void {
    response.clearCookie(name, options);
  }

  return { name, set, clear };
}
