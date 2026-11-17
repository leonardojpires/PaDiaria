import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

interface ConfirmationModalProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmationModal({
  title,
  description,
  confirmLabel,
  busy = false,
  destructive = false,
  onCancel,
  onConfirm,
}: ConfirmationModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return <dialog className="confirmation-dialog" ref={dialogRef} aria-labelledby="confirmation-title" aria-describedby="confirmation-description" onCancel={event => { event.preventDefault(); onCancel(); }}>
    <div className="confirmation-content">
      <span className={destructive ? 'confirmation-icon is-danger' : 'confirmation-icon'} aria-hidden="true">{destructive ? '!' : '?'}</span>
      <h2 id="confirmation-title">{title}</h2>
      <div className="confirmation-description" id="confirmation-description">{description}</div>
      <div className="confirmation-actions">
        <button type="button" className="button button-secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
        <button type="button" className={destructive ? 'button button-danger' : 'button button-primary'} onClick={onConfirm} disabled={busy}>{busy ? 'A guardar…' : confirmLabel}</button>
      </div>
    </div>
  </dialog>;
}
