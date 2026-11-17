const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

// In local development, Vite proxies /api to the API at 127.0.0.1:3000.
const apiBaseUrl = configuredApiUrl ? configuredApiUrl.replace(/\/$/, '') : '/api';

export function apiUrl(path: string): string {
  return `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}
