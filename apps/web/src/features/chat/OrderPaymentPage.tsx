import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { PaymentModal } from './PaymentModal';

export function OrderPaymentPage() {
  const { orderId } = useParams();
  const { user, isLoading } = useAuth();
  const id = Number(orderId);

  if (isLoading) return <p>A carregar...</p>;
  if (!Number.isSafeInteger(id) || id < 1) return <p>Encomenda inv?lida.</p>;
  if (!user) return <main className="page-container">
    <h1>Pagamento da encomenda n? {id}</h1>
    <p>Entre na conta associada ? encomenda para efetuar o pagamento.</p>
    <Link to="/entrar">Entrar</Link>
  </main>;

  return <main className="page-container">
    <h1>Pagamento da encomenda n? {id}</h1>
    <PaymentModal orderId={id} flavour={'Encomenda n? ' + id} fillings="" frosting="" onClose={() => window.location.assign('/conta')} />
  </main>;
}
