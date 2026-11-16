import type { Request, Response } from 'express';
import type { UserRole } from '../../domain/users/user.js';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { LoginUser } from '../../application/auth/login-user.js';
import type { RegisterUser } from '../../application/auth/register-user.js';
import type { createAuthCookie } from './auth-cookie.js';

type AuthCookie = ReturnType<typeof createAuthCookie>;

interface AuthDependencies {
  registerUser: RegisterUser;
  loginUser: LoginUser;
  authorizeUser: AuthorizeUser;
  authCookie: AuthCookie;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function publicUser(user: {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  role: UserRole;
}) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone, address: user.address, role: user.role };
}

export function createAuthController(dependencies: AuthDependencies) {
  const { registerUser, loginUser, authorizeUser, authCookie } = dependencies;

  return {
    register: async (request: Request, response: Response) => {
      const body: unknown = request.body;

      if (!isRecord(body) || typeof body.name !== 'string' || typeof body.email !== 'string' || typeof body.password !== 'string') {
        response.status(400).json({ message: 'Nome, e-mail e palavra-passe são obrigatórios.' });
        return;
      }

      if (body.phone !== undefined && body.phone !== null && typeof body.phone !== 'string') {
        response.status(400).json({ message: 'O telefone é inválido.' });
        return;
      }

      if (body.address !== undefined && body.address !== null && typeof body.address !== 'string') {
        response.status(400).json({ message: 'A morada é inválida.' });
        return;
      }

      try {
        const result = await registerUser.execute({
          name: body.name,
          email: body.email,
          password: body.password,
          phone: body.phone as string | null,
          address: body.address as string | null,
        });

        authCookie.set(response, result.token);
        response.status(201).json({ user: publicUser(result.user) });
      } catch (error) {
        if (error instanceof Error && /palavra-passe|e-mail|nome|telefone|morada/i.test(error.message)) {
          response.status(400).json({ message: error.message });
          return;
        }
        if (error instanceof Error && error.message.startsWith('Já existe um utilizador')) {
          response.status(409).json({ message: error.message });
          return;
        }
        console.error('Registration failed:', error instanceof Error ? error.message : 'Unknown error');
        response.status(500).json({ message: 'Ocorreu um erro interno.' });
      }
    },

    login: async (request: Request, response: Response) => {
      const body: unknown = request.body;

      if (!isRecord(body) || typeof body.email !== 'string' || typeof body.password !== 'string') {
        response.status(400).json({ message: 'E-mail e palavra-passe são obrigatórios.' });
        return;
      }

      try {
        const result = await loginUser.execute({ email: body.email, password: body.password });
        authCookie.set(response, result.token);
        response.status(200).json({ user: publicUser(result.user) });
      } catch (error) {
        if (error instanceof Error && error.message === 'E-mail ou palavra-passe inválidos.') {
          response.status(401).json({ message: error.message });
          return;
        }

        console.error('Login failed:', error instanceof Error ? error.message : 'Unknown error');
        response.status(500).json({ message: 'Ocorreu um erro interno.' });
      }
    },

    logout: (_request: Request, response: Response) => {
      authCookie.clear(response);
      response.sendStatus(204);
    },

    me: async (request: Request, response: Response) => {
      const token = request.cookies?.[authCookie.name];
      if (typeof token !== 'string') {
        response.status(401).json({ message: 'Utilizador não autenticado.' });
        return;
      }

      try {
        const user = await authorizeUser.execute(token, ['customer', 'staff', 'admin']);
        response.json({ user: publicUser(user) });
      } catch (error) {
        authCookie.clear(response);

        if (error instanceof Error && error.message === 'Utilizador não autenticado.') {
          response.status(401).json({ message: error.message });
          return;
        }

        response.status(401).json({ message: 'Token inválido ou expirado.' });
      }
    },
  };
}
