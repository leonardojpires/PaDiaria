import { apiUrl } from '../../shared/api/api-url';
﻿import { useCallback, useEffect, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Toast } from '../../shared/components/Toast';
import { Link } from 'react-router-dom';

const key = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined;
const stripeClient = key?.startsWith('pk_test_') ? loadStripe(key) : null;

interface Payment {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
}

interface PaymentStatus {
  orderId: number | null;
  paymentStatus: string;
}

interface Props {
  flavour: string;
  fillings: string;
  frosting: string;
  orderId?: number;
  onClose: () => void;
}

async function requestPayment(path: string, method = 'GET') {
  const response = await fetch(apiUrl(`/payments${path}`), { method, credentials: 'include' });
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(typeof body?.message === 'string' ? body.message : 'Não foi possível concluir o pagamento.');
  }

  return body;
}

export function PaymentModal({ flavour, fillings, frosting, orderId, onClose }: Props) {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const showToast = useCallback((type: 'success' | 'error', message: string) => setToast({ type, message }), []);
  const dismissToast = useCallback(() => setToast(null), []);

  async function preparePayment() {
    setLoading(true);
    setError('');

    try {
      setPayment(await requestPayment(orderId ? `/orders/${orderId}` : '', 'POST'));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível preparar o pagamento. Tente novamente.';
      setError(message);
      showToast('error', message);
    } finally {
      setLoading(false);
    }
  }

  return <>
    <dialog className="confirmation-dialog payment-dialog" open aria-labelledby="payment-title">
      <div className="payment-content">
        <h2 id="payment-title">Pagamento</h2>
        <p>{[flavour, fillings, frosting].filter(Boolean).join(' · ')}</p>
        <p>Conclua o pagamento com cartão através do formulário seguro.</p>

        {!stripeClient
          ? <p className="form-message error-message" role="alert">O pagamento não está configurado.</p>
          : payment
            ? <Elements stripe={stripeClient} options={{ clientSecret: payment.clientSecret, locale: 'pt' }}>
              <PaymentForm payment={payment} onToast={showToast} />
            </Elements>
            : <button className="button button-primary" disabled={loading} onClick={() => void preparePayment()}>
              {loading ? 'A preparar…' : 'Continuar para pagamento'}
            </button>}

        {error && <p className="form-message error-message" role="alert">{error}</p>}
        <button className="button button-secondary" onClick={onClose}>Fechar</button>
      </div>
    </dialog>
    {toast && <Toast type={toast.type} message={toast.message} onDismiss={dismissToast} />}
  </>;
}

function PaymentForm({ payment, onToast }: {
  payment: Payment;
  onToast: (type: 'success' | 'error', message: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [orderId, setOrderId] = useState<number | null>(null);

  useEffect(() => {
    if (!submitted || orderId) return;
    let active = true;
    let reportedStatusError = false;

    const timer = window.setInterval(async () => {
      try {
        const status = await requestPayment(`/${payment.paymentIntentId}`) as PaymentStatus;
        if (!active) return;

        if (status.orderId) {
          setOrderId(status.orderId);
        } else if (status.paymentStatus === 'requires_payment_method' || status.paymentStatus === 'canceled') {
          setSubmitted(false);
          setMessage('O pagamento não foi concluído. Reveja os dados e tente novamente.');
          onToast('error', 'O pagamento não foi concluído.');
        } else if (status.paymentStatus === 'succeeded') {
          setMessage('Pagamento aprovado. Estamos a confirmar a sua encomenda.');
        } else {
          setMessage('Aguarde enquanto confirmamos o pagamento.');
        }
      } catch (error) {
        if (!active) return;
        const statusError = error instanceof Error ? error.message : 'Não foi possível confirmar a encomenda.';
        setMessage(statusError);
        if (!reportedStatusError) {
          reportedStatusError = true;
          onToast('error', statusError);
        }
      }
    }, 2000);

    return () => { active = false; window.clearInterval(timer); };
  }, [submitted, orderId, payment.paymentIntentId, onToast]);

  useEffect(() => {
    if (orderId) onToast('success', `Pagamento confirmado. Encomenda nº ${orderId} em processo.`);
  }, [orderId, onToast]);

  if (orderId) return <><p className="payment-status" role="status">Pagamento confirmado. Encomenda nº {orderId} em processo.</p><Link className="button button-primary button-link full-width" to={'/encomendas/' + orderId}>Ver encomenda</Link></>;
  if (submitted) return <p className="payment-status" role="status">{message || 'Pagamento enviado. A aguardar confirmação…'}</p>;

  return <form onSubmit={async event => {
    event.preventDefault();
    if (!stripe || !elements || busy) return;

    setBusy(true);
    setMessage('');

    try {
      const result = await stripe.confirmPayment({ elements, redirect: 'if_required' });
      if (result.error) {
        setMessage('O pagamento não foi concluído. Reveja os dados do cartão e tente novamente.');
        onToast('error', 'O pagamento não foi concluído.');
      } else {
        setSubmitted(true);
        setMessage('Pagamento enviado. A aguardar confirmação…');
      }
    } catch {
      setMessage('Não foi possível contactar o serviço de pagamento. Tente novamente.');
      onToast('error', 'Não foi possível contactar o serviço de pagamento.');
    } finally {
      setBusy(false);
    }
  }}>
    <PaymentElement onLoadError={event => {
      console.error('Stripe Payment Element load failed:', event.error.message);
      const message = 'Não foi possível carregar o formulário de pagamento. Atualize a página ou tente novamente mais tarde.';
      setMessage(message);
      onToast('error', message);
    }} />
    <p>Total: {new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(payment.amount / 100)}</p>
    {message && <p className="form-message error-message" role="alert">{message}</p>}
    <button className="button button-primary" disabled={!stripe || busy}>
      {busy ? 'A processar…' : 'Pagar'}
    </button>
  </form>;
}


