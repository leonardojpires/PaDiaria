export interface ChatDraft {
  flavourId?: number;
  fillingIds?: number[];
  frostingId?: number | null;
  weight?: number;
  format?: string;
}

export interface ChatReply {
  state: 'answering' | 'questioning' | 'ready';
  message: string;
  draft: ChatDraft;
  specification?: keyof ChatDraft;
  input?: 'checkbox' | 'text';
  multiple?: boolean;
  optional?: boolean;
  options?: { id: number; name: string; price: number }[];
}

async function request(path: string, options: RequestInit = {}): Promise<ChatReply> {
  const response = await fetch(apiUrl(`/chat${path}`), {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.message === 'string' ? body.message : 'Não foi possível contactar o assistente.');
  }

  return response.json() as Promise<ChatReply>;
}

export const chatApi = {
  current() { return request('/'); },
  send(message: string, selection?: number[] | string) {
    return request('/messages', { method: 'POST', body: JSON.stringify({ message, selection }) });
  },
};
import { apiUrl } from './api-url';
