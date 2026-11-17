import { apiUrl } from '../../shared/api/api-url';
﻿import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { NotFoundPage } from '../shared/NotFoundPage';
import { catalogApi } from '../../shared/api/catalog-api';

interface OrderDetails {
  id: number; flavourId: number; frostingId: number | null; fillingIds: number[];
  weight: number; format: string; price: number; status: string;
}
const statuses: Record<string, string> = { pending: 'Pendente', accepted: 'Aceite', in_progress: 'Em processo', completed: 'Concluída', rejected: 'Recusada' };

export function OrderDetailsPage() {
  const { orderId } = useParams();
  const { user, isLoading } = useAuth();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [names, setNames] = useState<Record<string, Record<number, string>>>({});
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true); setMissing(false); setError(''); setOrder(null);
    async function load() {
      try {
        const response = await fetch(apiUrl('/orders/' + orderId), { credentials: 'include' });
        if ([400, 403, 404].includes(response.status)) { if (active) setMissing(true); return; }
        if (!response.ok) throw new Error();
        const data = await response.json() as { order: OrderDetails };
        const catalog = await Promise.all((['flavours', 'fillings', 'frosting'] as const).map(async kind => [kind, Object.fromEntries((await catalogApi.list(kind)).map(item => [item.id, item.name]))] as const));
        if (active) { setOrder(data.order); setNames(Object.fromEntries(catalog)); }
      } catch { if (active) setError('Não foi possível carregar a encomenda. Tente atualizar a página.'); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [orderId, user]);

  if (isLoading) return <p role="status">A carregar…</p>;
  if (!user || missing) return <NotFoundPage />;
  if (loading) return <p role="status">A carregar encomenda…</p>;
  if (error || !order) return <main className="account-page"><p role="alert">{error}</p><Link to="/conta">Voltar ao perfil</Link></main>;

  return <main className="account-page">
    <Link to="/conta">Voltar ao perfil</Link>
    <article className="order-card">
      <div className="account-order-heading"><h1>Encomenda nº {order.id}</h1><span className={'dashboard-status status-' + order.status}>{statuses[order.status] || order.status}</span><strong>{new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(order.price)}</strong></div>
      <dl className="account-order-details">
        <div><dt>Sabor</dt><dd>{names.flavours?.[order.flavourId] || 'Indisponível'}</dd></div>
        <div><dt>Recheios</dt><dd>{order.fillingIds.map(id => names.fillings?.[id] || 'Indisponível').join(', ') || 'Sem recheios'}</dd></div>
        <div><dt>Cobertura</dt><dd>{order.frostingId ? names.frosting?.[order.frostingId] || 'Indisponível' : 'Sem cobertura'}</dd></div>
        <div><dt>Peso</dt><dd>{order.weight.toLocaleString('pt-PT')} kg</dd></div>
        <div><dt>Formato</dt><dd>{order.format}</dd></div>
      </dl>
      {order.status === 'accepted' && <div className="order-detail"><Link className="button button-primary button-link" to={'/encomendas/' + order.id + '/pagamento'}>Pagar encomenda</Link></div>}
    </article>
  </main>;
}

