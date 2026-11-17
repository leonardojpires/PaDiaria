export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  role: 'customer' | 'staff' | 'admin';
}

interface UserResponse { user: AuthUser }

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(`/auth${path}`), {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string'
      ? body.message : 'Ocorreu um erro. Tente novamente.';
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const authApi = {
  register(input: { name: string; email: string; password: string; phone?: string | null }) {
    return request<UserResponse>('/register', { method: 'POST', body: JSON.stringify(input) });
  },
  login(input: { email: string; password: string }) {
    return request<UserResponse>('/login', { method: 'POST', body: JSON.stringify(input) });
  },
  logout() { return request<void>('/logout', { method: 'POST' }); },
  me() { return request<UserResponse>('/me'); },
};
import { apiUrl } from './api-url';
