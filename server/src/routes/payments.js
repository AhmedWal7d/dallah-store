import { Router } from 'express';
import { query } from '../db/pool.js';
import { config, isPaymobConfigured } from '../config.js';
import { asyncHandler, publicOrigin } from '../utils/http.js';
import { clearCart } from '../services/cart.js';
import { hmacFromCallback, hmacFromRedirect, safeEqual } from '../services/paymob.js';

const router = Router();

const findOrder = async (reference) => {
  if (!reference) return null;
  const { rows } = await query('SELECT * FROM orders WHERE reference = $1', [reference]);
  return rows[0] || null;
};

/**
 * Records the gateway outcome. An order is marked paid only by a verified Paymob
 * signature, and only once; a paid order is never downgraded by a late callback.
 */
async function applyOutcome(order, { success, transactionId, kind, payload }) {
  await query(
    'INSERT INTO payment_events (order_id, kind, hmac_verified, payload) VALUES ($1, $2, true, $3)',
    [order.id, kind, JSON.stringify(payload ?? {})],
  );

  if (order.status === 'paid') return order;

  if (success) {
    const { rows } = await query(
      `UPDATE orders
       SET status = 'paid', paid_at = now(), paymob_transaction_id = coalesce($1, paymob_transaction_id),
           updated_at = now()
       WHERE id = $2 AND status <> 'paid'
       RETURNING *`,
      [transactionId ? String(transactionId) : null, order.id],
    );
    if (order.user_id) await clearCart(order.user_id);
    return rows[0] || order;
  }

  const { rows } = await query(
    `UPDATE orders SET status = 'failed', paymob_transaction_id = coalesce($1, paymob_transaction_id),
            updated_at = now()
     WHERE id = $2 AND status = 'pending'
     RETURNING *`,
    [transactionId ? String(transactionId) : null, order.id],
  );
  return rows[0] || order;
}

/** Paymob redirects the customer here after the hosted checkout. */
router.get(
  '/paymob/return',
  asyncHandler(async (req, res) => {
    const reference = String(req.query.ref || req.query.merchant_order_id || '');
    const order = await findOrder(reference);
    const back = (status) =>
      res.redirect(302, `${publicOrigin(req)}/checkout/result?ref=${encodeURIComponent(reference)}&state=${status}`);

    if (!order) return back('unknown');
    if (order.status === 'paid') return back('paid');
    if (!isPaymobConfigured() || !config.paymob.hmacSecret) return back('unverified');

    const received = String(req.query.hmac || '');
    if (!safeEqual(hmacFromRedirect(req.query), received)) {
      console.warn('[paymob] redirect HMAC mismatch for', reference);
      return back('unverified');
    }

    const success = String(req.query.success || '').toLowerCase() === 'true';
    await applyOutcome(order, {
      success,
      transactionId: req.query.id,
      kind: 'redirect-return',
      payload: req.query,
    });
    return back(success ? 'paid' : 'failed');
  }),
);

/** Paymob transaction callback. Nothing is trusted without the HMAC. */
router.post(
  '/paymob/webhook',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const transaction = body.obj && typeof body.obj === 'object' ? body.obj : body;

    if (!config.paymob.hmacSecret) {
      console.warn('[paymob] webhook ignored: HMAC secret not configured');
      return res.status(503).json({ ok: false });
    }

    const received = String(req.query.hmac || body.hmac || '');
    if (!safeEqual(hmacFromCallback(transaction), received)) {
      console.warn('[paymob] webhook rejected: HMAC mismatch');
      return res.status(401).json({ ok: false });
    }

    const reference = transaction?.order?.merchant_order_id || transaction?.special_reference || '';
    let order = await findOrder(reference);
    if (!order && transaction?.order?.id) {
      const { rows } = await query('SELECT * FROM orders WHERE paymob_order_id = $1', [
        String(transaction.order.id),
      ]);
      order = rows[0] || null;
    }
    if (!order) {
      console.warn('[paymob] webhook for unknown order', reference);
      return res.json({ ok: true, ignored: true });
    }
    if (transaction.pending === true) {
      return res.json({ ok: true, pending: true });
    }

    await applyOutcome(order, {
      success: transaction.success === true,
      transactionId: transaction.id,
      kind: 'transaction-callback',
      payload: body,
    });
    return res.json({ ok: true });
  }),
);

export default router;
