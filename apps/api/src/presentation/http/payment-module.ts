import { createHash } from 'node:crypto';
import express from 'express';
import type Stripe from 'stripe';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { AuthorizeUser } from '../../application/auth/authorize-user.js';
import type { ChatDraft, ChatService } from '../../application/chat/chat-service.js';
import { MysqlCakePricingRepository } from '../../infrastructure/database/mysql-cake-pricing-repository.js';
import { MysqlFillingRepository } from '../../infrastructure/database/mysql-filling-repository.js';
import { MysqlFlavourRepository } from '../../infrastructure/database/mysql-flavour-repository.js';
import { MysqlFrostingRepository } from '../../infrastructure/database/mysql-frosting-repository.js';
import { pool } from '../../infrastructure/database/pool.js';
import { getStripeClient } from '../../infrastructure/payments/stripe-client.js';
import type { createAuthCookie } from './auth-cookie.js';
import { requireRoles } from './auth-middleware.js';

type Auth = { authorizeUser: AuthorizeUser; authCookie: ReturnType<typeof createAuthCookie> };

interface PaymentRow extends RowDataPacket {
  id: string;
  user_id: number;
  draft: string | ChatDraft;
  amount: number;
  order_id: number | null;
}

async function createOrderForSuccessfulPayment(intent: Stripe.PaymentIntent): Promise<number> {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute<PaymentRow[]>(
      'SELECT * FROM payments WHERE id = ? FOR UPDATE',
      [intent.id],
    );
    const payment = rows[0];

    if (!payment) throw new Error('Payment snapshot is missing.');
    if (intent.livemode || intent.currency !== 'eur' || intent.amount !== payment.amount || intent.amount_received !== payment.amount) {
      throw new Error('Payment amount or mode mismatch.');
    }

    if (payment.order_id !== null) {
      await connection.execute('UPDATE orders SET payment_type = ?, status = ? WHERE id = ?', ['card', 'in_progress', payment.order_id]);
      await connection.commit();
      return payment.order_id;
    }

    const draft = typeof payment.draft === 'string'
      ? JSON.parse(payment.draft) as ChatDraft
      : payment.draft;
    const [result] = await connection.execute<ResultSetHeader>(
      'INSERT INTO orders (user_id, flavour_id, frosting_id, weight, payment_type, format, price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [payment.user_id, draft.flavourId!, draft.frostingId ?? null, draft.weight!, 'card', draft.format!, payment.amount / 100, 'pending'],
    );

    for (const fillingId of draft.fillingIds!) {
      await connection.execute(
        'INSERT INTO order_fillings (order_id, filling_id) VALUES (?, ?)',
        [result.insertId, fillingId],
      );
    }

    await connection.execute('UPDATE payments SET order_id = ? WHERE id = ?', [result.insertId, intent.id]);
    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const flavours = new MysqlFlavourRepository();
const fillings = new MysqlFillingRepository();
const frostings = new MysqlFrostingRepository();
const pricing = new MysqlCakePricingRepository();

function createPaymentRouter(chat: ChatService, auth: Auth) {
  const router = express.Router();
  const customerOnly = requireRoles(auth.authorizeUser, auth.authCookie, ['customer', 'staff', 'admin']);

  router.get('/:id', customerOnly, async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      const [rows] = await pool.execute<PaymentRow[]>(
        'SELECT order_id FROM payments WHERE id = ? AND user_id = ?',
        [request.params.id as string, response.locals.authenticatedUser.id as number],
      );
      if (!rows[0]) { response.sendStatus(404); return; }
      const intent = await getStripeClient().paymentIntents.retrieve(request.params.id as string);
      let orderId = rows[0].order_id;
      if (intent.status === 'succeeded') {
        orderId = await createOrderForSuccessfulPayment(intent);
      }
      response.json({ orderId: intent.status === 'succeeded' ? orderId : null, paymentStatus: intent.status });
    } catch (error) {
      console.error('Payment status check failed:', error instanceof Error ? error.message : 'Unknown error');
      response.status(503).json({ message: 'NÃ£o foi possÃ­vel consultar a encomenda.' });
    }
  });

  router.post('/orders/:orderId', customerOnly, async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    const orderId = Number(request.params.orderId);
    if (!Number.isSafeInteger(orderId) || orderId < 1) { response.sendStatus(400); return; }
    try {
      const userId = response.locals.authenticatedUser.id as number;
      const [orders] = await pool.execute<RowDataPacket[]>('SELECT * FROM orders WHERE id = ? AND user_id = ?', [orderId, userId]);
      const order = orders[0];
      if (!order) { response.sendStatus(404); return; }
      if (order.status !== 'accepted') {
        response.status(409).json({ message: 'A encomenda deve estar aceite para efetuar o pagamento.' }); return;
      }
      const amount = Math.round(Number(order.price) * 100);
      if (!Number.isSafeInteger(amount) || amount < 50 || amount > 99999999) { response.sendStatus(400); return; }
      const createdIntent = await getStripeClient().paymentIntents.create(
        { amount, currency: 'eur', payment_method_types: ['card'] },
        { idempotencyKey: 'order-' + orderId + '-' + amount },
      );
      // An idempotent creation response can describe the intent before it was paid.
      const intent = await getStripeClient().paymentIntents.retrieve(createdIntent.id);
      await pool.execute('INSERT IGNORE INTO payments (id, user_id, draft, amount, order_id) VALUES (?, ?, ?, ?, ?)',
        [intent.id, userId, '{}', amount, orderId]);
      if (intent.status === 'succeeded') {
        await createOrderForSuccessfulPayment(intent);
        response.status(409).json({ message: 'Esta encomenda já se encontra paga. Consulte os detalhes no seu perfil.' });
        return;
      }
      if (intent.status === 'canceled') {
        response.status(409).json({ message: 'Este pagamento foi cancelado. Contacte a pastelaria.' });
        return;
      }
      response.json({ clientSecret: intent.client_secret, paymentIntentId: intent.id, amount });
    } catch (error) {
      console.error('Order payment preparation failed:', error instanceof Error ? error.message : 'Unknown error');
      response.status(503).json({ message: 'N?o foi poss?vel preparar o pagamento.' });
    }
  });

  router.post('/', customerOnly, async (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');

    try {
      const userId = response.locals.authenticatedUser.id as number;
      const { state, draft } = await chat.current(userId);

      if (state !== 'ready') {
        response.status(400).json({ message: 'Complete as especificaÃ§Ãµes do bolo antes de pagar.' });
        return;
      }

      const flavour = await flavours.findById(draft.flavourId!);
      const selectedFillings = await Promise.all(draft.fillingIds!.map(id => fillings.findById(id)));
      const frosting = draft.frostingId === null ? null : await frostings.findById(draft.frostingId!);

      if (!flavour || selectedFillings.some(item => !item) || (draft.frostingId !== null && !frosting)) {
        response.status(400).json({ message: 'Um artigo selecionado jÃ¡ nÃ£o estÃ¡ disponÃ­vel.' });
        return;
      }

      const pricePerKg = await pricing.getPricePerKg();
      const addOnPrices = [flavour, ...selectedFillings, frosting]
        .reduce((total, item) => total + Math.round((item?.price ?? 0) * 100), 0);
      const weightPrice = Math.round(Math.round(draft.weight! * 100) * Math.round(pricePerKg * 100) / 100);
      const amount = weightPrice + addOnPrices;

      if (amount < 50 || amount > 99999999) {
        response.status(400).json({ message: 'O total deve estar entre 0,50 â‚¬ e 999 999,99 â‚¬.' });
        return;
      }

      // Stripe reuses the PaymentIntent if this request is retried.
      const idempotencyKey = createHash('sha256')
        .update(JSON.stringify({ userId, draft, amount }))
        .digest('hex');
      const intent = await getStripeClient().paymentIntents.create(
        { amount, currency: 'eur', payment_method_types: ['card'] },
        { idempotencyKey },
      );

      await pool.execute(
        'INSERT IGNORE INTO payments (id, user_id, draft, amount) VALUES (?, ?, ?, ?)',
        [intent.id, userId, JSON.stringify(draft), amount],
      );

      response.status(201).json({
        clientSecret: intent.client_secret,
        paymentIntentId: intent.id,
        amount,
        currency: 'eur',
      });
    } catch (error) {
      console.error('Payment creation failed:', error instanceof Error ? error.message : 'Unknown error');
      response.status(503).json({ message: 'NÃ£o foi possÃ­vel preparar o pagamento.' });
    }
  });

  return router;
}

function createWebhookRouter() {
  const router = express.Router();

  router.post('/', express.raw({ type: 'application/json', limit: '1mb' }), async (request, response) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

    if (!secret) {
      response.sendStatus(503);
      return;
    }

    let event: Stripe.Event;
    try {
      event = getStripeClient().webhooks.constructEvent(
        request.body,
        request.get('stripe-signature') ?? '',
        secret,
      );
    } catch {
      response.status(400).json({ message: 'Assinatura Stripe invÃ¡lida.' });
      return;
    }

    if (event.livemode) {
      response.sendStatus(400);
      return;
    }

    if (event.type !== 'payment_intent.succeeded') {
      response.sendStatus(200);
      return;
    }

    const intent = event.data.object;
    try {
      await createOrderForSuccessfulPayment(intent);
      response.sendStatus(200);
    } catch (error) {
      console.error('Stripe fulfillment failed:', error instanceof Error ? error.message : 'Unknown error');
      response.sendStatus(500);
    }
  });

  return router;
}

export function createPaymentModule(chat: ChatService, auth: Auth) {
  return {
    router: createPaymentRouter(chat, auth),
    webhook: createWebhookRouter(),
  };
}

