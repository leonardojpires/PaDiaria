import { apiUrl } from '../../shared/api/api-url';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { cakePricingApi, catalogApi, unitApi } from '../../shared/api/catalog-api';
import type { CatalogItem, CatalogKind, StockUnit } from '../../shared/api/catalog-api';
import { ConfirmationModal } from '../../shared/components/ConfirmationModal';
import { Toast } from '../../shared/components/Toast';

type OrderStatus = 'pending' | 'accepted' | 'in_progress' | 'completed' | 'rejected';
type DashboardTab = 'overview' | 'orders' | 'catalog' | 'units' | 'users' | 'reports';

interface DashboardUser { id: number; name: string; email: string; createdAt: string; hasOrders: boolean }

interface BakeryOrder {
  id: string;
  customer: string;
  cake: string;
  date: string;
  amount: number;
  paid: boolean;
  status: OrderStatus;
  note: string;
}

type CatalogEntry = CatalogItem;

const statusLabels: Record<OrderStatus, string> = {
  pending: 'Pendente',
  accepted: 'Aceite',
  in_progress: 'Em preparação',
  completed: 'Concluída',
  rejected: 'Recusada',
};

const catalogLabels: Record<CatalogKind, string> = {
  flavours: 'Sabores',
  frosting: 'Coberturas',
  fillings: 'Recheios',
};


const emptyCatalog: Record<CatalogKind, CatalogEntry[]> = {
  flavours: [],
  frosting: [],
  fillings: [],
};

interface PendingOrderStatus {
  orderId: string;
  status: OrderStatus;
}

interface PendingOrderDelete { id: string; customer: string }

function formatPrice(amount: number) {
  return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(amount);
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`dashboard-status status-${status}`}>{statusLabels[status]}</span>;
}

export function AdminDashboardPage({ staffName, isAdmin }: { staffName: string; isAdmin: boolean }) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [orders, setOrders] = useState<BakeryOrder[]>([]);
  const [users, setUsers] = useState<DashboardUser[]>([]);
  const [usersError, setUsersError] = useState('');
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [ordersReload, setOrdersReload] = useState(0);
  const [savingOrder, setSavingOrder] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<OrderStatus | 'all'>('all');
  const [catalog, setCatalog] = useState(emptyCatalog);
  const [units, setUnits] = useState<StockUnit[]>([]);
  const [pricePerKg, setPricePerKg] = useState('0');
  const [catalogKind, setCatalogKind] = useState<CatalogKind>('flavours');
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('0');
  const [itemStock, setItemStock] = useState('0');
  const [itemUnitId, setItemUnitId] = useState('');
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [unitName, setUnitName] = useState('');
  const [unitAbbreviation, setUnitAbbreviation] = useState('');
  const [editingUnitId, setEditingUnitId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogReloadKey, setCatalogReloadKey] = useState(0);
  const [catalogError, setCatalogError] = useState('');
  const [unitsError, setUnitsError] = useState('');
  const [pricingError, setPricingError] = useState('');
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [savingUnit, setSavingUnit] = useState(false);
  const [savingPricing, setSavingPricing] = useState(false);
  const [deletingCatalog, setDeletingCatalog] = useState(false);
  const [deletingUnit, setDeletingUnit] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CatalogEntry | null>(null);
  const [pendingUnitDelete, setPendingUnitDelete] = useState<StockUnit | null>(null);
  const [pendingOrderStatus, setPendingOrderStatus] = useState<PendingOrderStatus | null>(null);
  const [pendingOrderDelete, setPendingOrderDelete] = useState<PendingOrderDelete | null>(null);

  const visibleOrders = useMemo(
    () => orders.filter(order => orderFilter === 'all' || order.status === orderFilter),
    [orders, orderFilter],
  );
  const allCatalogItems = Object.values(catalog).flat();
  const dismissToast = useCallback(() => setToast(null), []);

  function openPanel(panel: DashboardTab) {
    setActiveTab(panel);
  }

  useEffect(() => {
    let active = true;
    setOrdersLoading(true);
    fetch(apiUrl('/orders/dashboard'), { credentials: 'include' }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (active) { setOrders(data.orders); setOrdersError(''); }
    }).catch(() => { if (active) setOrdersError('Não foi possível carregar as encomendas.'); })
      .finally(() => { if (active) setOrdersLoading(false); });
    return () => { active = false; };
  }, [ordersReload]);

  useEffect(() => {
    if (!isAdmin || activeTab !== 'users') return;
    fetch(apiUrl('/admin/users'), { credentials: 'include' }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setUsers(data.users);
      setUsersError('');
    }).catch(() => setUsersError('Não foi possível carregar os utilizadores.'));
  }, [activeTab, isAdmin]);

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    Promise.allSettled([
      catalogApi.list('flavours'),
      catalogApi.list('frosting'),
      catalogApi.list('fillings'),
      unitApi.list(),
    ]).then(([flavoursResult, frostingResult, fillingsResult, unitsResult]) => {
      if (!cancelled) {
        const catalogResults = [flavoursResult, frostingResult, fillingsResult];
        const firstCatalogError = catalogResults.find(result => result.status === 'rejected');
        if (firstCatalogError?.status === 'rejected') {
          setCatalogError(firstCatalogError.reason instanceof Error ? firstCatalogError.reason.message : 'Não foi possível carregar o catálogo.');
        } else {
          setCatalog({
            flavours: flavoursResult.status === 'fulfilled' ? flavoursResult.value : [],
            frosting: frostingResult.status === 'fulfilled' ? frostingResult.value : [],
            fillings: fillingsResult.status === 'fulfilled' ? fillingsResult.value : [],
          });
        }

        if (unitsResult.status === 'fulfilled') {
          setUnits(unitsResult.value);
          setItemUnitId(current => current || String(unitsResult.value[0]?.id ?? ''));
        } else {
          setUnitsError(unitsResult.reason instanceof Error ? unitsResult.reason.message : 'Não foi possível carregar as unidades.');
        }
      }
    }).finally(() => {
      if (!cancelled) setCatalogLoading(false);
    });

    return () => { cancelled = true; };
  }, [catalogReloadKey]);

  useEffect(() => {
    let cancelled = false;
    cakePricingApi.get().then(price => {
      if (cancelled) return;
      setPricePerKg(String(price));
      setPricingError('');
    }).catch(cause => {
      if (!cancelled) setPricingError(cause instanceof Error ? cause.message : 'Não foi possível carregar o preço por kg.');
    });

    return () => { cancelled = true; };
  }, [catalogReloadKey]);

  async function changeOrderStatus(orderId: string, status: OrderStatus) {
    setSavingOrder(true);
    try {
      const response = await fetch(apiUrl('/orders/' + orderId + '/status'), {
        method: 'PATCH', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      setOrders(current => current.map(order => order.id === orderId ? { ...order, status } : order));
      setToast(result.emailSent === false
        ? { type: 'error', message: 'Encomenda aceite, mas o e-mail não foi enviado. Tente reenviar a confirmação.' }
        : { type: 'success', message: status === 'accepted' ? 'Encomenda aceite. Confirmação enviada por e-mail.' : 'Estado da encomenda atualizado.' });
      setPendingOrderStatus(null);
    } catch { setToast({ type: 'error', message: 'Não foi possível atualizar a encomenda.' }); }
    finally { setSavingOrder(false); }
  }

  async function deleteOrder() {
    if (!pendingOrderDelete) return;
    setSavingOrder(true);
    try {
      const response = await fetch(apiUrl('/orders/' + pendingOrderDelete.id), { method: 'DELETE', credentials: 'include' });
      if (!response.ok) throw new Error();
      setOrders(current => current.filter(order => order.id !== pendingOrderDelete.id));
      setSelectedOrderId(null);
      setPendingOrderDelete(null);
      setToast({ type: 'success', message: 'Encomenda eliminada.' });
    } catch {
      setToast({ type: 'error', message: 'Não foi possível eliminar a encomenda.' });
    } finally { setSavingOrder(false); }
  }

  async function deleteUser() {
    if (deletingUserId === null) return;
    try {
      const response = await fetch(apiUrl('/admin/users/' + deletingUserId), { method: 'DELETE', credentials: 'include' });
      if (!response.ok) throw new Error();
      setUsers(current => current.filter(user => user.id !== deletingUserId));
      setToast({ type: 'success', message: 'Utilizador eliminado.' });
    } catch {
      setToast({ type: 'error', message: 'Não foi possível eliminar o utilizador.' });
    } finally { setDeletingUserId(null); }
  }

  function startEdit(item: CatalogEntry) {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemPrice(String(item.price));
    setItemStock(String(item.stockQuantity));
    setItemUnitId(item.unitId === null ? '' : String(item.unitId));
    setToast(null);
  }

  function resetItemForm() {
    setEditingItemId(null);
    setItemName('');
    setItemPrice('0');
    setItemStock('0');
    setItemUnitId(String(units[0]?.id ?? ''));
  }

  async function saveCatalogItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const stock = Number(itemStock);
    const price = Number(itemPrice);
    if (!itemName.trim() || !Number.isInteger(stock) || stock < 0 || stock > 2147483647 || !Number.isFinite(price) || price < 0 || price > 99999999.99 || Math.abs(price * 100 - Math.round(price * 100)) > 1e-8 || !itemUnitId) return;

    setSavingCatalog(true);
    setToast(null);
    try {
      const savedItem = editingItemId === null
        ? await catalogApi.create(catalogKind, { name: itemName.trim(), price, stockQuantity: stock, unitId: Number(itemUnitId) })
        : await catalogApi.update(catalogKind, editingItemId, { name: itemName.trim(), price, stockQuantity: stock, unitId: Number(itemUnitId) });

      setCatalog(current => ({
        ...current,
        [catalogKind]: editingItemId === null
          ? [...current[catalogKind], savedItem]
          : current[catalogKind].map(item => item.id === savedItem.id ? savedItem : item),
      }));
      setToast({ type: 'success', message: editingItemId === null ? 'Artigo adicionado ao catálogo.' : 'Artigo atualizado.' });
      resetItemForm();
    } catch (cause) {
      setToast({ type: 'error', message: cause instanceof Error ? cause.message : 'Não foi possível guardar o artigo.' });
    } finally {
      setSavingCatalog(false);
    }
  }

  async function savePricePerKg(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const price = Number(pricePerKg);
    if (!Number.isFinite(price) || price < 0 || price > 99999999.99 || Math.abs(price * 100 - Math.round(price * 100)) > 1e-8) return;

    setSavingPricing(true);
    setToast(null);
    try {
      const savedPrice = await cakePricingApi.update(price);
      setPricePerKg(String(savedPrice));
      setPricingError('');
      setToast({ type: 'success', message: 'Preço base por kg atualizado.' });
    } catch (cause) {
      setPricingError(cause instanceof Error ? cause.message : 'Não foi possível guardar o preço por kg.');
    } finally {
      setSavingPricing(false);
    }
  }

  async function confirmRemoveCatalogItem() {
    if (!pendingDelete) return;
    setDeletingCatalog(true);
    setToast(null);
    try {
      await catalogApi.remove(catalogKind, pendingDelete.id);
      setCatalog(current => ({
        ...current,
        [catalogKind]: current[catalogKind].filter(entry => entry.id !== pendingDelete.id),
      }));
      if (editingItemId === pendingDelete.id) resetItemForm();
      setToast({ type: 'success', message: 'Artigo removido do catálogo.' });
      setPendingDelete(null);
    } catch (cause) {
      setToast({ type: 'error', message: cause instanceof Error ? cause.message : 'Não foi possível remover o artigo.' });
      setPendingDelete(null);
    } finally {
      setDeletingCatalog(false);
    }
  }

  function startEditUnit(unit: StockUnit) {
    setEditingUnitId(unit.id);
    setUnitName(unit.name);
    setUnitAbbreviation(unit.abbreviation);
    setToast(null);
  }

  function resetUnitForm() {
    setEditingUnitId(null);
    setUnitName('');
    setUnitAbbreviation('');
  }

  async function saveUnit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = unitName.trim();
    const abbreviation = unitAbbreviation.trim();
    if (!name || name.length > 255 || !abbreviation || abbreviation.length > 20) return;

    setSavingUnit(true);
    setToast(null);
    try {
      const savedUnit = editingUnitId === null
        ? await unitApi.create({ name, abbreviation })
        : await unitApi.update(editingUnitId, { name, abbreviation });
      setUnits(current => editingUnitId === null
        ? [...current, savedUnit]
        : current.map(unit => unit.id === savedUnit.id ? savedUnit : unit));
      setItemUnitId(current => current || String(savedUnit.id));
      setToast({ type: 'success', message: editingUnitId === null ? 'Unidade adicionada.' : 'Unidade atualizada.' });
      resetUnitForm();
    } catch (cause) {
      setToast({ type: 'error', message: cause instanceof Error ? cause.message : 'Não foi possível guardar a unidade.' });
    } finally {
      setSavingUnit(false);
    }
  }

  async function confirmRemoveUnit() {
    if (!pendingUnitDelete) return;
    setDeletingUnit(true);
    setToast(null);
    try {
      await unitApi.remove(pendingUnitDelete.id);
      setUnits(current => current.filter(unit => unit.id !== pendingUnitDelete.id));
      if (editingUnitId === pendingUnitDelete.id) resetUnitForm();
      if (itemUnitId === String(pendingUnitDelete.id)) setItemUnitId('');
      setToast({ type: 'success', message: 'Unidade removida.' });
      setPendingUnitDelete(null);
    } catch (cause) {
      setToast({ type: 'error', message: cause instanceof Error ? cause.message : 'Não foi possível remover a unidade.' });
      setPendingUnitDelete(null);
    } finally {
      setDeletingUnit(false);
    }
  }

  function confirmOrderStatusChange() {
    if (!pendingOrderStatus) return;
    void changeOrderStatus(pendingOrderStatus.orderId, pendingOrderStatus.status);
  }

  return <>
  <main className="dashboard-page">
    <header className="dashboard-heading">
      <div>
        <p className="dashboard-eyebrow">Área de trabalho</p>
        <h1>Bom dia, {staffName.split(' ')[0]}.</h1>
        <p>Veja o que se passa hoje na padaria.</p>
      </div>
      <div className="dashboard-profile"><span className="profile-avatar" aria-hidden="true">{staffName.slice(0, 1).toUpperCase()}</span><span><strong>{staffName}</strong><small>Equipa da padaria</small></span></div>
    </header>

    <div className="dashboard-layout">
      <nav className="dashboard-nav" aria-label="Secções do painel">
        <button type="button" aria-pressed={activeTab === 'overview'} className={activeTab === 'overview' ? 'is-active' : ''} onClick={() => openPanel('overview')}><span aria-hidden="true">⌂</span> Visão geral</button>
        <button type="button" aria-pressed={activeTab === 'orders'} className={activeTab === 'orders' ? 'is-active' : ''} onClick={() => openPanel('orders')}><span aria-hidden="true">▤</span> Encomendas <span className="nav-count">{orders.filter(order => order.status === 'pending').length}</span></button>
        <button type="button" aria-pressed={activeTab === 'catalog'} className={activeTab === 'catalog' ? 'is-active' : ''} onClick={() => openPanel('catalog')}><span aria-hidden="true">◫</span> Catálogo</button>
        <button type="button" aria-pressed={activeTab === 'units'} className={activeTab === 'units' ? 'is-active' : ''} onClick={() => openPanel('units')}><span aria-hidden="true">↔</span> Unidades</button>
        {isAdmin && <button type="button" aria-pressed={activeTab === 'users'} className={activeTab === 'users' ? 'is-active' : ''} onClick={() => openPanel('users')}><span aria-hidden="true">♙</span> Utilizadores</button>}
        <button type="button" aria-pressed={activeTab === 'reports'} className={activeTab === 'reports' ? 'is-active' : ''} onClick={() => openPanel('reports')}><span aria-hidden="true">▥</span> Relatórios</button>
      </nav>

      <div className="dashboard-panel">
        {ordersLoading && <p role="status">A carregar encomendas…</p>}
        {ordersError && <p role="alert">{ordersError}</p>}
        <button type="button" className="dashboard-text-button" disabled={ordersLoading} onClick={() => setOrdersReload(value => value + 1)}>Atualizar encomendas</button>
        {activeTab === 'overview' && <section aria-labelledby="overview-title">
          <div className="panel-title-row"><div><p className="dashboard-eyebrow">{new Date().toLocaleDateString('pt-PT')}</p><h2 id="overview-title">Resumo do dia</h2></div><button type="button" className="dashboard-text-button" onClick={() => openPanel('orders')}>Ver encomendas <span aria-hidden="true">→</span></button></div>
          <div className="metric-grid">
            <article className="metric-card metric-highlight"><span className="metric-label">Por aceitar</span><strong>{orders.filter(order => order.status === 'pending').length}</strong><small>Encomendas novas</small></article>
            <article className="metric-card"><span className="metric-label">Em preparação</span><strong>{orders.filter(order => order.status === 'in_progress').length}</strong><small>Na cozinha agora</small></article>
            <article className="metric-card"><span className="metric-label">Concluídas esta semana</span><strong>18</strong><small>+3 face à semana passada</small></article>
            <article className="metric-card"><span className="metric-label">Artigos no catálogo</span><strong>{allCatalogItems.length}</strong><small>Sabores, coberturas e recheios</small></article>
          </div>
          <section className="dashboard-section recent-orders" aria-labelledby="paid-orders-title">
            <div className="panel-title-row"><div><p className="dashboard-eyebrow">Notificações</p><h2 id="paid-orders-title">Encomendas pagas recentemente</h2></div><button type="button" className="dashboard-text-button" onClick={() => openPanel('orders')}>Ver encomendas</button></div>
            <div className="order-list">{orders.filter(order => order.paid).slice(0, 5).map(order => <button type="button" className="order-row" key={order.id} onClick={() => { setSelectedOrderId(order.id); openPanel('orders'); }}>
              <span aria-hidden="true">🔔</span><span className="order-summary"><strong>Pagamento recebido · encomenda #{order.id}</strong><small>{order.customer} · {order.cake}</small></span><span className="order-price">{formatPrice(order.amount)}</span>
            </button>)}{!orders.some(order => order.paid) && <p className="empty-state">Ainda não há notificações de pagamento.</p>}</div>
          </section>
          <section className="dashboard-section recent-orders" aria-labelledby="recent-orders-title">
            <div className="panel-title-row"><div><p className="dashboard-eyebrow">Acompanhe os pedidos</p><h2 id="recent-orders-title">Encomendas recentes</h2></div><button type="button" className="dashboard-text-button" onClick={() => openPanel('orders')}>Ver todas <span aria-hidden="true">→</span></button></div>
            <div className="order-list">{orders.slice(0, 4).map(order => <button type="button" className="order-row" key={order.id} onClick={() => { setSelectedOrderId(order.id); openPanel('orders'); }}>
              <span className="order-id">{order.id}</span><span className="order-summary"><strong>{order.customer}</strong><small>{order.cake}</small></span><StatusBadge status={order.status} /><span className="order-price">{formatPrice(order.amount)}</span>
            </button>)}</div>
          </section>
        </section>}

        {activeTab === 'orders' && <section aria-labelledby="orders-title">
          <div className="panel-title-row"><div><p className="dashboard-eyebrow">Gestão de pedidos</p><h2 id="orders-title">Encomendas</h2><p className="panel-description">Consulte os pedidos e atualize o seu estado.</p></div></div>
          <div className="filter-row" aria-label="Filtrar encomendas">
            {(['all', 'pending', 'accepted', 'in_progress', 'completed', 'rejected'] as const).map(status => <button type="button" key={status} className={orderFilter === status ? 'filter-chip is-active' : 'filter-chip'} aria-pressed={orderFilter === status} onClick={() => setOrderFilter(status)}>{status === 'all' ? 'Todas' : statusLabels[status]}</button>)}
          </div>
          <div className="order-list full-order-list">{visibleOrders.map(order => <article className="order-card" key={order.id}>
            <button type="button" className="order-card-main" aria-expanded={selectedOrderId === order.id} onClick={() => setSelectedOrderId(selectedOrderId === order.id ? null : order.id)}>
              <span className="order-card-id">{order.id}</span><span className="order-summary"><strong>{order.customer}</strong><small>{order.cake}</small></span><span className="order-date">{new Date(order.date).toLocaleString('pt-PT')}</span><StatusBadge status={order.status} /><span className="order-price">{formatPrice(order.amount)}</span>
            </button>
            {selectedOrderId === order.id && <div className="order-detail">
              <p><strong>Formato:</strong> {order.note}</p>
              {order.status === 'pending' && <button type="button" className="button button-primary" disabled={savingOrder} onClick={() => setPendingOrderStatus({ orderId: order.id, status: 'accepted' })}>Aceitar encomenda</button>}
              {order.status === 'accepted' && <div className="payment-status">
                <p>Encomenda aceite. O link de pagamento será disponibilizado posteriormente.</p>
                <button type="button" className="dashboard-text-button" disabled={savingOrder} onClick={() => void changeOrderStatus(order.id, 'accepted')}>Reenviar confirmação se necessário</button>
              </div>}
              <div className="order-status-control"><label htmlFor={`status-${order.id}`}>Estado da encomenda</label><select id={`status-${order.id}`} value={order.status} disabled={savingOrder} onChange={event => setPendingOrderStatus({ orderId: order.id, status: event.target.value as OrderStatus })}>{Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div>
              <small>As alterações são guardadas na encomenda.</small>
              {isAdmin && <button type="button" className="button button-secondary" disabled={savingOrder} onClick={() => setPendingOrderDelete({ id: order.id, customer: order.customer })}>Eliminar encomenda</button>}
            </div>}
          </article>)}
            {visibleOrders.length === 0 && <p className="empty-state">Não há encomendas neste estado.</p>}
          </div>
        </section>}

        {activeTab === 'catalog' && <section aria-labelledby="catalog-title">
          <div className="panel-title-row"><div><p className="dashboard-eyebrow">Artigos da padaria</p><h2 id="catalog-title">Catálogo</h2><p className="panel-description">Organize os sabores, coberturas e recheios disponíveis.</p></div></div>
          <form className="catalog-form pricing-form" onSubmit={savePricePerKg}>
            <label className="field"><span>Preço base do bolo por kg (€)</span><input type="number" min="0" max="99999999.99" step="0.01" value={pricePerKg} onChange={event => setPricePerKg(event.target.value)} required /></label>
            {pricingError && <p className="form-message error-message" role="alert">{pricingError}</p>}
            <button className="button button-primary" type="submit" disabled={savingPricing}>{savingPricing ? 'A guardar…' : 'Guardar preço por kg'}</button>
          </form>
          <div className="catalog-tabs" role="group" aria-label="Tipo de artigo">
            {(Object.keys(catalogLabels) as CatalogKind[]).map(kind => <button type="button" aria-pressed={catalogKind === kind} className={catalogKind === kind ? 'is-active' : ''} key={kind} onClick={() => { setCatalogKind(kind); resetItemForm(); }}>{catalogLabels[kind]} <span>{catalog[kind].length}</span></button>)}
          </div>
          <div className="catalog-layout">
            <form className="catalog-form" onSubmit={saveCatalogItem}>
              <p className="dashboard-eyebrow">{editingItemId === null ? 'Novo artigo' : 'Editar artigo'}</p>
              <h3>{editingItemId === null ? `Adicionar ${catalogLabels[catalogKind].toLowerCase().slice(0, -1)}` : 'Atualizar artigo'}</h3>
              <label className="field"><span>Nome</span><input value={itemName} onChange={event => setItemName(event.target.value)} maxLength={255} required placeholder="Ex.: Chocolate" /></label>
              <label className="field"><span>Preço adicional (€)</span><input type="number" min="0" max="99999999.99" step="0.01" value={itemPrice} onChange={event => setItemPrice(event.target.value)} required /></label>
              <label className="field"><span>Quantidade em stock</span><input type="number" min="0" max="2147483647" step="1" value={itemStock} onChange={event => setItemStock(event.target.value)} required /></label>
              <label className="field"><span>Unidade de stock</span><select value={itemUnitId} onChange={event => setItemUnitId(event.target.value)} required disabled={units.length === 0}><option value="">Selecione uma unidade</option>{units.map(unit => <option value={unit.id} key={unit.id}>{unit.name} ({unit.abbreviation})</option>)}</select></label>
              {units.length === 0 && !unitsError && <p className="form-hint">Crie uma unidade antes de adicionar artigos. <button type="button" className="dashboard-text-button" onClick={() => openPanel('units')}>Gerir unidades</button></p>}
              <button className="button button-primary full-width" type="submit" disabled={savingCatalog || catalogLoading || units.length === 0}>{savingCatalog ? 'A guardar…' : editingItemId === null ? 'Adicionar ao catálogo' : 'Guardar alterações'}</button>
              {editingItemId !== null && <button className="dashboard-text-button cancel-edit" type="button" onClick={resetItemForm}>Cancelar edição</button>}
              <p className="form-hint">As alterações são guardadas no catálogo da padaria.</p>
            </form>
            <div className="catalog-items"><div className="catalog-list-heading"><h3>{catalogLabels[catalogKind]}</h3><span>{catalog[catalogKind].length} artigos</span></div>
              {catalogLoading && <p className="empty-state" role="status">A carregar catálogo…</p>}
              {!catalogLoading && (catalogError || unitsError) && <div className="catalog-load-error"><p role="alert">{catalogError || unitsError}</p><button type="button" className="dashboard-text-button" onClick={() => { setCatalogError(''); setUnitsError(''); setCatalogReloadKey(value => value + 1); }}>Tentar novamente</button></div>}
              {!catalogLoading && !catalogError && !unitsError && catalog[catalogKind].map(item => <article className="catalog-item-row" key={item.id}><span className="catalog-item-mark" aria-hidden="true">✳</span><span className="catalog-item-info"><strong>{item.name}</strong><small>{item.stockQuantity} {units.find(unit => unit.id === item.unitId)?.abbreviation ?? 'sem unidade atribuída'}</small><small>Preço adicional: {formatPrice(item.price)}</small></span><button type="button" className="icon-button" aria-label={`Editar ${item.name}`} onClick={() => startEdit(item)}>Editar</button><button type="button" className="icon-button danger-action" aria-label={`Remover ${item.name}`} onClick={() => setPendingDelete(item)}>Remover</button></article>)}
              {!catalogLoading && !catalogError && !unitsError && catalog[catalogKind].length === 0 && <p className="empty-state">Ainda não há artigos nesta categoria.</p>}
            </div>
          </div>
        </section>}

        {activeTab === 'units' && <section aria-labelledby="units-title">
          <div className="panel-title-row"><div><p className="dashboard-eyebrow">Unidades de stock</p><h2 id="units-title">Gerir unidades</h2><p className="panel-description">Defina as unidades usadas para indicar o stock do catálogo.</p></div></div>
          <div className="catalog-layout">
            <form className="catalog-form" onSubmit={saveUnit}>
              <p className="dashboard-eyebrow">{editingUnitId === null ? 'Nova unidade' : 'Editar unidade'}</p>
              <h3>{editingUnitId === null ? 'Adicionar unidade' : 'Atualizar unidade'}</h3>
              <label className="field"><span>Nome da unidade</span><input value={unitName} onChange={event => setUnitName(event.target.value)} maxLength={255} required placeholder="Ex.: Quilograma" /></label>
              <label className="field"><span>Abreviatura</span><input value={unitAbbreviation} onChange={event => setUnitAbbreviation(event.target.value)} maxLength={20} required placeholder="Ex.: kg" /></label>
              <button className="button button-primary full-width" type="submit" disabled={savingUnit || Boolean(unitsError)}>{savingUnit ? 'A guardar…' : editingUnitId === null ? 'Adicionar unidade' : 'Guardar alterações'}</button>
              {editingUnitId !== null && <button className="dashboard-text-button cancel-edit" type="button" onClick={resetUnitForm}>Cancelar edição</button>}
              <p className="form-hint">A mesma unidade pode ser usada em vários artigos.</p>
            </form>
            <div className="catalog-items"><div className="catalog-list-heading"><h3>Unidades disponíveis</h3><span>{units.length} unidades</span></div>
              {catalogLoading && <p className="empty-state" role="status">A carregar unidades…</p>}
              {!catalogLoading && unitsError && <div className="catalog-load-error"><p role="alert">{unitsError}</p><button type="button" className="dashboard-text-button" onClick={() => { setCatalogError(''); setUnitsError(''); setCatalogReloadKey(value => value + 1); }}>Tentar novamente</button></div>}
              {!catalogLoading && !unitsError && units.map(unit => <article className="catalog-item-row" key={unit.id}><span className="catalog-item-mark" aria-hidden="true">↔</span><span className="catalog-item-info"><strong>{unit.name}</strong><small>Abreviatura: {unit.abbreviation}</small></span><button type="button" className="icon-button" aria-label={`Editar unidade ${unit.name}`} onClick={() => startEditUnit(unit)}>Editar</button><button type="button" className="icon-button danger-action" aria-label={`Remover unidade ${unit.name}`} onClick={() => setPendingUnitDelete(unit)}>Remover</button></article>)}
              {!catalogLoading && !unitsError && units.length === 0 && <p className="empty-state">Ainda não existem unidades. Adicione uma para começar a usar stock com unidades claras.</p>}
            </div>
          </div>
        </section>}

        {isAdmin && activeTab === 'users' && <section aria-labelledby="users-title">
          <div className="panel-title-row"><div><p className="dashboard-eyebrow">Administração</p><h2 id="users-title">Utilizadores</h2><p className="panel-description">Contas registadas na PaDiaria.</p></div></div>
          {usersError && <p role="alert">{usersError}</p>}
          {!usersError && users.length === 0 && <p className="empty-state">Ainda não existem utilizadores.</p>}
          <div className="order-list admin-users-table">
            {users.map(user => <div className="admin-user-entry" key={user.id}>
              <button type="button" className="admin-users-row admin-users-trigger" aria-expanded={selectedUserId === user.id} onClick={() => setSelectedUserId(selectedUserId === user.id ? null : user.id)}>
                <span className="order-id">{user.id}</span><span className="order-summary"><strong>{user.name}</strong><small>{user.email}</small></span><time className="order-date" dateTime={user.createdAt}>{new Date(user.createdAt).toLocaleString('pt-PT')}</time>
              </button>
              {selectedUserId === user.id && <div className="admin-user-actions">{user.hasOrders
                ? <small>Este utilizador tem encomendas e não pode ser eliminado.</small>
                : <button type="button" className="admin-user-delete-button" onClick={() => setDeletingUserId(user.id)}>Eliminar utilizador</button>}
              </div>}
            </div>)}
          </div>
        </section>}

        {activeTab === 'reports' && <section aria-labelledby="reports-title">
          <div className="panel-title-row"><div><p className="dashboard-eyebrow">Análise da padaria</p><h2 id="reports-title">Relatórios</h2><p className="panel-description">Pré-visualização dos indicadores que estarão disponíveis nesta área.</p></div></div>
          <p className="reports-notice">Dados de exemplo — os relatórios reais ainda não estão disponíveis.</p>
          <div className="metric-grid">
            <article className="metric-card"><span className="metric-label">Encomendas este mês</span><strong>42</strong><small>Dados ilustrativos</small></article>
            <article className="metric-card"><span className="metric-label">Total recebido</span><strong>1 280 €</strong><small>Dados ilustrativos</small></article>
            <article className="metric-card"><span className="metric-label">Valor médio</span><strong>30,48 €</strong><small>Dados ilustrativos</small></article>
            <article className="metric-card"><span className="metric-label">Sabor mais pedido</span><strong>Chocolate</strong><small>Dados ilustrativos</small></article>
          </div>
        </section>}
      </div>
    </div>
  </main>
  {toast && <Toast type={toast.type} message={toast.message} onDismiss={dismissToast} />}
  {pendingDelete && <ConfirmationModal
    title="Remover artigo do catálogo?"
    description={`O artigo “${pendingDelete.name}” será removido. Se estiver associado a encomendas, a padaria não permitirá a remoção.`}
    confirmLabel="Remover artigo"
    destructive
    busy={deletingCatalog}
    onCancel={() => setPendingDelete(null)}
    onConfirm={() => void confirmRemoveCatalogItem()}
  />}
  {pendingUnitDelete && <ConfirmationModal
    title="Remover unidade?"
    description={`A unidade “${pendingUnitDelete.name}” será removida. Unidades usadas por artigos do catálogo não podem ser removidas.`}
    confirmLabel="Remover unidade"
    destructive
    busy={deletingUnit}
    onCancel={() => setPendingUnitDelete(null)}
    onConfirm={() => void confirmRemoveUnit()}
  />}
  {pendingOrderStatus && <ConfirmationModal
    busy={savingOrder}
    title="Confirmar alteração do estado?"
    description={`A encomenda ${pendingOrderStatus.orderId} ficará como “${statusLabels[pendingOrderStatus.status]}”. A alteração será guardada.`}
    confirmLabel="Confirmar estado"
    onCancel={() => setPendingOrderStatus(null)}
    onConfirm={confirmOrderStatusChange}
  />}
  {pendingOrderDelete && <ConfirmationModal
    busy={savingOrder}
    title="Eliminar encomenda?"
    description={`A encomenda ${pendingOrderDelete.id} de ${pendingOrderDelete.customer} será eliminada permanentemente.`}
    confirmLabel="Eliminar encomenda"
    destructive
    onCancel={() => setPendingOrderDelete(null)}
    onConfirm={() => void deleteOrder()}
  />}
  {deletingUserId !== null && <ConfirmationModal
    title="Eliminar utilizador?"
    description="Esta ação é permanente."
    confirmLabel="Eliminar utilizador"
    confirmationWord="ELIMINAR"
    destructive
    onCancel={() => setDeletingUserId(null)}
    onConfirm={() => void deleteUser()}
  />}
  </>;
}

