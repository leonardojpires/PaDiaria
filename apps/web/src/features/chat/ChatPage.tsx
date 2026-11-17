import { apiUrl } from '../../shared/api/api-url';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { chatApi } from '../../shared/api/chat-api';
import type { ChatReply } from '../../shared/api/chat-api';
import { cakePricingApi, catalogApi } from '../../shared/api/catalog-api';
import type { CatalogItem } from '../../shared/api/catalog-api';
import { ChatQuestion } from './ChatQuestion';
import { ConfirmationModal } from '../../shared/components/ConfirmationModal';

interface Message { author: 'user' | 'assistant'; text: string }
interface Catalog { flavours: CatalogItem[]; fillings: CatalogItem[]; frosting: CatalogItem[] }

export function ChatPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <p className="page-loading" role="status">A preparar o assistente…</p>;
  if (!user) return <Navigate to="/entrar" replace />;

  return <Conversation key={user.id} />;
}

function Conversation() {
  const [conversation, setConversation] = useState<ChatReply | null>(null);
  const [catalog, setCatalog] = useState<Catalog>({ flavours: [], fillings: [], frosting: [] });
  const [pricePerKg, setPricePerKg] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<number | null>(null);
  const messageList = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([chatApi.current(), catalogApi.list('flavours'), catalogApi.list('fillings'), catalogApi.list('frosting'), cakePricingApi.get()])
      .then(([current, flavours, fillings, frosting, basePricePerKg]) => {
        if (!active) return;
        setConversation(current);
        setCatalog({ flavours, fillings, frosting });
        setPricePerKg(basePricePerKg);
        setMessages(previous => previous.length ? previous : [{ author: 'assistant', text: current.message }]);
      })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar a conversa.'); })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [reload]);

  useEffect(() => {
    const list = messageList.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, busy]);

  async function send(message: string, selection?: number[] | string, label = message): Promise<boolean> {
    if (busy || loading) return false;
    setBusy(true);
    setError('');

    try {
      const reply = await chatApi.send(message, selection);
      setMessages(previous => [...previous, { author: 'user', text: label }, { author: 'assistant', text: reply.message }]);
      setConversation(reply);
      if (Object.keys(reply.draft).length === 0) setSubmittedOrderId(null);

      // A plain-text reply may interrupt a cake question. Restore its controls from the server.
      if (reply.state === 'answering') {
        try {
          setConversation(await chatApi.current());
        } catch {
          setConversation(null);
          setError('A resposta foi recebida, mas não foi possível atualizar o rascunho. Recarregue a conversa.');
        }
      }

      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar a mensagem.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!messageText.trim()) return;
    if (await send(messageText.trim())) setMessageText('');
  }

  async function confirmOrder() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(apiUrl('/orders'), { method: 'POST', credentials: 'include' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Não foi possível enviar a encomenda.');
      setSubmittedOrderId(result.orderId);
      setConfirmationOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar a encomenda.');
      setConfirmationOpen(false);
    } finally { setBusy(false); }
  }

  function itemName(items: CatalogItem[], id: number | undefined) {
    if (id === undefined) return 'Por escolher';
    return items.find(item => item.id === id)?.name ?? 'Artigo indisponível';
  }

  function formatPrice(amount: number) {
    return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(amount);
  }

  const draft = conversation?.draft ?? {};
  const disabled = busy || loading || !conversation;
  const selectedFlavour = catalog.flavours.find(item => item.id === draft.flavourId);
  const selectedFillings = draft.fillingIds?.flatMap(id => catalog.fillings.filter(item => item.id === id)) ?? [];
  const selectedFrosting = draft.frostingId == null ? undefined : catalog.frosting.find(item => item.id === draft.frostingId);
  const flavourName = selectedFlavour ? `${selectedFlavour.name} (${formatPrice(selectedFlavour.price)})` : itemName(catalog.flavours, draft.flavourId);
  const fillingNames = draft.fillingIds?.map(id => {
    const filling = selectedFillings.find(item => item.id === id);
    return filling ? `${filling.name} (${formatPrice(filling.price)})` : itemName(catalog.fillings, id);
  }).join(', ') || 'Por escolher';
  const frostingName = draft.frostingId === null
    ? 'Sem cobertura'
    : selectedFrosting ? `${selectedFrosting.name} (${formatPrice(selectedFrosting.price)})` : itemName(catalog.frosting, draft.frostingId);
  const selectedAddOnsInCents = [
    ...(selectedFlavour ? [selectedFlavour] : []),
    ...selectedFillings,
    ...(selectedFrosting ? [selectedFrosting] : []),
  ].reduce((total, item) => total + Math.round(item.price * 100), 0);
  const selectedPricesAreAvailable = (draft.flavourId === undefined || selectedFlavour !== undefined)
    && (draft.fillingIds ?? []).every(id => selectedFillings.some(item => item.id === id))
    && (draft.frostingId == null || selectedFrosting !== undefined);
  // Work in cents and round the weighted base once to the nearest cent.
  const basePriceInCents = Math.round(Math.round((draft.weight ?? 0) * 100) * Math.round(pricePerKg * 100) / 100);
  const estimatedPrice = selectedPricesAreAvailable ? (basePriceInCents + selectedAddOnsInCents) / 100 : null;

  return <main className="chat-page">
    <header className="chat-heading">
      <p className="eyebrow">O seu bolo começa aqui</p>
      <h1>Vamos dar forma à sua ideia.</h1>
      <p>Esclareça dúvidas ou escolha os detalhes do seu bolo, um de cada vez.</p>
    </header>

    <div className="chat-layout">
      <section className="chat-panel" aria-label="Conversa com o assistente">
        <div className="chat-panel-heading"><span className="brand-icon" aria-hidden="true">p</span><div><strong>Assistente PaDiaria</strong><p>Ao seu lado, em cada escolha.</p></div></div>
        <div className="chat-messages" role="log" aria-label="Mensagens" aria-live="polite" ref={messageList}>
          {messages.map((message, index) => <div className={`chat-message chat-message-${message.author}`} key={index}>
            <span>{message.author === 'user' ? 'Você' : 'PaDiaria'}</span><p>{message.text}</p>
          </div>)}
          {(loading || busy) && <p className="chat-hint" role="status">{loading ? 'A carregar a conversa…' : 'A preparar a resposta…'}</p>}
        </div>

        {error && <div className="chat-error"><p className="form-message error-message" role="alert">{error}</p>
          <button className="button button-secondary" disabled={busy || loading} onClick={() => setReload(value => value + 1)}>Recarregar conversa</button>
        </div>}

        {!loading && conversation?.state === 'answering' && <div className="chat-actions">
          <button className="button button-primary" disabled={disabled} onClick={() => void send('Quero começar a configurar um bolo.')}>Configurar o meu bolo</button>
        </div>}

        {!loading && conversation?.state === 'questioning' && <ChatQuestion key={`${conversation.specification}-${reload}`} question={conversation} busy={busy} pricePerKg={pricePerKg}
          onAnswer={(answer, label) => send('', answer, label)} />}

        {submittedOrderId && <p className="payment-status" role="status">Encomenda nº {submittedOrderId} enviada. Aguarde a aceitação da padaria. O pagamento será disponibilizado posteriormente.</p>}
        {!loading && conversation?.state === 'ready' && !submittedOrderId && <div className="chat-actions">
          <p>Reveja o resumo e confirme as suas escolhas.</p>
          <button className="button button-primary" disabled={disabled} onClick={() => setConfirmationOpen(true)}>Confirmar encomenda</button>
        </div>}

        <form className="chat-composer" onSubmit={submitMessage}>
          <label className="field" htmlFor="chat-message">Tem uma pergunta?</label>
          <div><input id="chat-message" value={messageText} onChange={event => setMessageText(event.target.value)} maxLength={2000} disabled={disabled} placeholder="Escreva a sua mensagem…" required />
            <button className="button button-primary" disabled={disabled || !messageText.trim()}>Enviar</button></div>
        </form>
      </section>

      <aside className="chat-summary" aria-labelledby="draft-heading">
        <p className="eyebrow">As suas escolhas</p><h2 id="draft-heading">O seu bolo, até agora</h2>
        <dl>
          <div><dt>Sabor</dt><dd>{flavourName}</dd></div>
          <div><dt>Recheios</dt><dd>{fillingNames}</dd></div>
          <div><dt>Cobertura</dt><dd>{frostingName}</dd></div>
          <div><dt>Peso</dt><dd>{draft.weight === undefined ? 'Por indicar' : `${draft.weight.toLocaleString('pt-PT')} kg (${formatPrice(pricePerKg)}/kg)`}</dd></div>
          <div><dt>Formato</dt><dd>{draft.format ?? 'Por indicar'}</dd></div>
          {conversation?.state !== 'answering' && <div className="chat-price"><dt>{draft.weight === undefined ? 'Subtotal atual' : 'Estimativa atual'}</dt><dd>{estimatedPrice === null ? 'Preço indisponível' : formatPrice(estimatedPrice)}</dd></div>}
        </dl>
        {conversation?.state !== 'answering' && <p className="chat-hint">{draft.weight === undefined
          ? 'Subtotal dos artigos escolhidos. O preço por kg será aplicado depois de indicar o peso.'
          : `Preço calculado pelo peso, ao valor de ${formatPrice(pricePerKg)}/kg, e pelos artigos escolhidos.`}</p>}
        <p className="chat-hint">Ao confirmar, a encomenda é enviada à padaria para aceitação. O pagamento será disponibilizado posteriormente.</p>
        {conversation && conversation.state !== 'answering' && <button className="button button-secondary" disabled={disabled} onClick={() => void send('Quero cancelar a configuração do bolo.')}>Cancelar configuração</button>}
      </aside>
    </div>

    {confirmationOpen && <ConfirmationModal title="Enviar encomenda?"
      description={`${flavourName} · ${fillingNames} · ${frostingName}. A encomenda ficará a aguardar aceitação da padaria.`}
      confirmLabel="Enviar encomenda" busy={busy}
      onCancel={() => setConfirmationOpen(false)} onConfirm={() => void confirmOrder()} />}
  </main>;
}
