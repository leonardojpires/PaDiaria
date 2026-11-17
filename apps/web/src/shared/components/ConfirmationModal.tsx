import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface ConfirmationModalProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  confirmationWord?: string;
}

export function ConfirmationModal({
  title,
  description,
  confirmLabel,
  busy = false,
  destructive = false,
  onCancel,
  onConfirm,
  confirmationWord,
}: ConfirmationModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [typedWord, setTypedWord] = useState('');
  const canConfirm = !confirmationWord || typedWord.trim().toLocaleUpperCase() === confirmationWord;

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
      {confirmationWord && <label className="field"><span>Escreva {confirmationWord} para confirmar</span><input autoComplete="off" value={typedWord} onChange={event => setTypedWord(event.target.value)} /></label>}
      <div className="confirmation-actions">
        <button type="button" className="button button-secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
        <button type="button" className={destructive ? 'button button-danger' : 'button button-primary'} onClick={onConfirm} disabled={busy || !canConfirm}>{busy ? 'A guardar…' : confirmLabel}</button>
      </div>
    </div>
  </dialog>;
}
