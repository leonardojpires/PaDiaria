import { useState } from 'react';
import type { FormEvent } from 'react';
import type { ChatReply } from '../../shared/api/chat-api';

interface Props {
  question: ChatReply;
  busy: boolean;
  pricePerKg: number;
  onAnswer: (answer: number[] | string, label: string) => Promise<boolean>;
}

export function ChatQuestion({ question, busy, pricePerKg, onAnswer }: Props) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [answerText, setAnswerText] = useState('');
  const checkbox = question.input === 'checkbox';
  const canSubmit = checkbox ? question.optional || selectedIds.length > 0 : answerText.trim().length > 0;

  function formatPrice(amount: number) {
    return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(amount);
  }

  function toggleOption(id: number, checked: boolean) {
    if (!checked) setSelectedIds(selectedIds.filter(selected => selected !== id));
    else setSelectedIds(question.multiple ? [...selectedIds, id] : [id]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !canSubmit) return;

    const label = checkbox
      ? question.options?.filter(option => selectedIds.includes(option.id)).map(option => option.name).join(', ') || 'Sem cobertura'
      : answerText.trim();

    await onAnswer(checkbox ? selectedIds : answerText, label);
  }

  return <form className="chat-question" onSubmit={submit}>
    <fieldset disabled={busy}>
      <legend>{question.message}</legend>
      {checkbox ? <>
        <p className="chat-hint">{question.multiple ? 'Pode escolher vários recheios.' : 'Escolha apenas uma opção.'} {question.optional && 'A cobertura é opcional.'} Os preços indicados são valores adicionais.</p>
        <div className="chat-options">
          {question.options?.map(option => <label className="chat-option" key={option.id}>
            <input type="checkbox" checked={selectedIds.includes(option.id)} onChange={event => toggleOption(option.id, event.target.checked)} />
            <span className="chat-option-name">{option.name}</span>
            <span className="chat-option-price">{formatPrice(option.price)}</span>
          </label>)}
        </div>
        {!question.options?.length && <p className="chat-hint">Não existem opções disponíveis neste momento.</p>}
      </> : <label className="field">
        <span>{question.specification === 'weight' ? 'Peso em quilogramas (kg)' : 'Formato'}</span>
        {question.specification === 'weight' && <span className="chat-hint">Preço base: {formatPrice(pricePerKg)}/kg</span>}
        <input value={answerText} onChange={event => setAnswerText(event.target.value)} required maxLength={50}
          inputMode={question.specification === 'weight' ? 'decimal' : 'text'}
          placeholder={question.specification === 'weight' ? 'Por exemplo, 1,5' : 'Escreva a sua resposta'} />
      </label>}
      <button className="button button-primary" disabled={!canSubmit || busy}>
        {checkbox && question.optional && selectedIds.length === 0 ? 'Continuar sem cobertura' : 'Continuar'}
      </button>
    </fieldset>
  </form>;
}
