import { useEffect } from 'react';

interface ToastProps {
  type: 'success' | 'error';
  message: string;
  onDismiss: () => void;
}

export function Toast({ type, message, onDismiss }: ToastProps) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, type === 'error' ? 8000 : 5000);
    return () => window.clearTimeout(timeout);
  }, [message, onDismiss, type]);

  return <div className={`app-toast toast-${type}`} role={type === 'error' ? 'alert' : 'status'}>
    <span className="toast-mark" aria-hidden="true">{type === 'success' ? '✓' : '!'}</span>
    <p>{message}</p>
    <button type="button" aria-label="Fechar notificação" onClick={onDismiss}>×</button>
  </div>;
}
