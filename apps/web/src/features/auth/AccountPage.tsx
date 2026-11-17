import { apiUrl } from '../../shared/api/api-url';
﻿import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { catalogApi } from '../../shared/api/catalog-api';

interface AccountOrder {
  id: number;
  flavourId: number;
  frostingId: number | null;
  fillingIds: number[];
  weight: number;
  format: string;
  price: number;
  status: string;
  paymentType: string | null;
}

const statuses: Record<string, string> = { pending: 'Pendente', accepted: 'Aceite', in_progress: 'Em processo', completed: 'Concluída', rejected: 'Recusada' };

export function AccountPage() {
  const { user, isLoading, logout } = useAuth();
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [names, setNames] = useState<Record<string, Record<number, string>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      fetch(apiUrl('/orders'), { credentials: 'include' }).then(async response => {
        if (!response.ok) throw new Error('Não foi possível carregar as encomendas.');
        return response.json() as Promise<{ orders: AccountOrder[] }>;
      }),
      Promise.all((['flavours', 'fillings', 'frosting'] as const).map(async kind => [kind, Object.fromEntries((await catalogApi.list(kind)).map(item => [item.id, item.name]))] as const)),
    ]).then(([data, catalog]) => {
      if (active) { setOrders(data.orders); setNames(Object.fromEntries(catalog)); }
    }).catch(() => { if (active) setError('Não foi possível carregar as encomendas. Tente atualizar a página.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  if (isLoading) return <p role="status">A carregar a sua conta…</p>;
  if (!user) return <Navigate to="/entrar" replace />;

  const sections = [
    { id: 'paid', title: 'Encomendas pagas', orders: orders.filter(order => ['in_progress', 'completed'].includes(order.status)) },
    { id: 'pending', title: 'Encomendas pendentes', orders: orders.filter(order => ['pending', 'accepted'].includes(order.status)) },
    { id: 'rejected', title: 'Encomendas recusadas', orders: orders.filter(order => order.status === 'rejected') },
  ];

  return <main className="account-page">
    <section className="account-profile">
      <p className="dashboard-eyebrow">A sua conta</p><h1>O meu perfil</h1>
      <dl><div><dt>Nome</dt><dd>{user.name}</dd></div><div><dt>E-mail</dt><dd>{user.email}</dd></div></dl>
      <Link className="button button-primary button-link" to="/assistente">Configurar o meu bolo</Link>
      <button className="button button-secondary" onClick={() => void logout().catch(() => setError('Não foi possível terminar sessão.'))}>Terminar sessão</button>
    </section>
    <section aria-labelledby="account-orders-title">
      <div className="panel-title-row"><h2 id="account-orders-title">As minhas encomendas</h2></div>
      {loading && <p role="status">A carregar encomendas…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && orders.length === 0 && <p className="empty-state">Ainda não tem encomendas.</p>}
      {!loading && !error && sections.map(section => <section className="dashboard-section" key={section.id} aria-labelledby={'account-' + section.id}>
        <div className="panel-title-row"><h3 id={'account-' + section.id}>{section.title} ({section.orders.length})</h3></div>
        {section.orders.length === 0 && <p className="empty-state">Não existem encomendas nesta secção.</p>}
      <div className="order-list">{section.orders.map(order => <article className="order-card" key={order.id}>
        <div className="account-order-heading"><strong>Encomenda nº {order.id}</strong><span className={'dashboard-status status-' + order.status}>{statuses[order.status] || order.status}</span><strong>{new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(order.price)}</strong></div>
        <dl className="account-order-details">
          <div><dt>Sabor</dt><dd>{names.flavours?.[order.flavourId] || 'Indisponível'}</dd></div>
          <div><dt>Recheios</dt><dd>{order.fillingIds.map(id => names.fillings?.[id] || 'Indisponível').join(', ') || 'Sem recheios'}</dd></div>
          <div><dt>Cobertura</dt><dd>{order.frostingId ? names.frosting?.[order.frostingId] || 'Indisponível' : 'Sem cobertura'}</dd></div>
          <div><dt>Peso</dt><dd>{order.weight.toLocaleString('pt-PT')} kg</dd></div>
          <div><dt>Formato</dt><dd>{order.format}</dd></div>
        </dl>
        <div className="account-order-actions">
          {order.status === 'accepted' && <Link className="button button-primary button-link account-pay-button" to={'/encomendas/' + order.id + '/pagamento'}>Pagar encomenda</Link>}
          <Link className="account-action-icon" to={'/encomendas/' + order.id} aria-label="Ver detalhes da encomenda" title="Ver detalhes da encomenda">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
          </Link>
        </div>
      </article>)}</div>
      </section>)}
    </section>
  </main>;
}

