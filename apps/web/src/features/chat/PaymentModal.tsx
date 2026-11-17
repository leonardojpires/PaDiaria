import { useState } from 'react';
import type { FormEvent } from 'react';
import type { ChatDraft } from '../../shared/api/chat-api';

interface Props {
  draft: ChatDraft;
  flavour: string;
  fillings: string;
  frosting: string;
  totalPrice: number | null;
  onClose: () => void;
}

export function PaymentModal({ draft, flavour, fillings, frosting, totalPrice, onClose }: Props) {
  const [paymentMethod, setPaymentMethod] = useState('card');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return <dialog className="confirmation-dialog payment-dialog" open aria-labelledby="payment-title">
    <form className="payment-content" onSubmit={submit}>
      <h2 id="payment-title">Pagamento</h2>
      <p>Reveja o bolo e escolha um método de pagamento.</p>

      <ul className="chat-confirmation-list">
        <li><strong>Sabor:</strong> {flavour}</li>
        <li><strong>Recheios:</strong> {fillings}</li>
        <li><strong>Cobertura:</strong> {frosting}</li>
        <li><strong>Peso:</strong> {draft.weight?.toLocaleString('pt-PT')} kg</li>
        <li><strong>Formato:</strong> {draft.format}</li>
        <li><strong>Preço estimado:</strong> {totalPrice === null ? 'Indisponível' : new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(totalPrice)}</li>
      </ul>

      <fieldset className="payment-methods">
        <legend>Método de pagamento</legend>
        <label><input type="radio" name="payment-method" value="card" checked={paymentMethod === 'card'} onChange={event => setPaymentMethod(event.target.value)} /> Cartão</label>
        <label><input type="radio" name="payment-method" value="multibanco" checked={paymentMethod === 'multibanco'} onChange={event => setPaymentMethod(event.target.value)} /> Multibanco</label>
      </fieldset>

      {paymentMethod === 'card' && <fieldset className="payment-fields">
        <label>Número do cartão<input autoComplete="cc-number" inputMode="numeric" placeholder="1234 1234 1234 1234" disabled /></label>
        <label>Validade<input autoComplete="cc-exp" placeholder="MM/AA" disabled /></label>
        <label>Código de segurança<input autoComplete="cc-csc" inputMode="numeric" placeholder="CVC" disabled /></label>
        <p className="chat-hint">Os dados do cartão estarão disponíveis quando o pagamento seguro estiver ligado.</p>
      </fieldset>}

      {paymentMethod === 'multibanco' && <p className="chat-hint">Os dados de pagamento Multibanco serão apresentados quando o pagamento estiver ligado.</p>}

      <p className="form-message">O pagamento ainda não está disponível. Nenhum valor será cobrado e nenhuma encomenda será criada.</p>
      <div className="confirmation-actions">
        <button type="button" className="button button-secondary" onClick={onClose}>Voltar</button>
        <button className="button button-primary" disabled>Continuar para pagamento</button>
      </div>
    </form>
  </dialog>;
}
