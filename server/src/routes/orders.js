import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { config } from '../config.js';
import { ApiError, asyncHandler, publicOrigin } from '../utils/http.js';
import { toOrder } from '../utils/serialize.js';
import { readCart, totalsFor } from '../services/cart.js';
import { createIntention } from '../services/paymob.js';

const router = Router();

const checkoutSchema = z.object({
  customerName: z.string().trim().min(3, 'الاسم مطلوب').max(120),
  customerPhone: z.string().trim().min(8, 'رقم الهاتف مطلوب').max(20),
  addressLine: z.string().trim().min(6, 'العنوان مطلوب').max(300),
  city: z.string().trim().min(2, 'المدينة مطلوبة').max(80),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

const newReference = () =>
  `DL-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

router.post(
  '/checkout',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      throw ApiError.badRequest(parsed.error.issues[0]?.message || 'بيانات الشحن غير مكتملة');
    }
    const data = parsed.data;

    const cart = await readCart(req.user.id);
    const lines = cart.items.filter((item) => item.isActive && item.quantity > 0);
    if (lines.length === 0) throw ApiError.badRequest('سلتك فارغة');

    const shortLine = lines.find((line) => line.quantity > line.stock);
    if (shortLine) throw ApiError.badRequest(`الكمية المتاحة من «${shortLine.nameAr}» هي ${shortLine.stock} فقط`);

    const totals = totalsFor(lines.reduce((sum, line) => sum + line.lineTotalCents, 0));
    const reference = newReference();

    const order = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO orders
           (reference, user_id, status, subtotal_cents, shipping_cents, total_cents,
            customer_name, customer_phone, address_line, city, notes)
         VALUES ($1, $2, 'pending', $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          reference,
          req.user.id,
          totals.subtotalCents,
          totals.shippingCents,
          totals.totalCents,
          data.customerName,
          data.customerPhone,
          data.addressLine,
          data.city,
          data.notes || null,
        ],
      );
      const orderRow = rows[0];

      for (const line of lines) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, name_ar, unit_price_cents, quantity)
           VALUES ($1, $2, $3, $4, $5)`,
          [orderRow.id, line.productId, line.nameAr, line.priceCents, line.quantity],
        );
      }

      const { rows: itemRows } = await client.query(
        'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id',
        [orderRow.id],
      );
      return { row: orderRow, items: itemRows };
    });

    let intention;
    try {
      intention = await createIntention({
        order: order.row,
        user: req.user,
        returnUrl: publicOrigin(req),
        notificationUrl: publicOrigin(req),
      });
    } catch (err) {
      await query(`UPDATE orders SET status = 'failed', updated_at = now() WHERE id = $1`, [order.row.id]);
      throw err;
    }

    await query(
      `UPDATE orders SET paymob_intention_id = $1, paymob_order_id = $2, updated_at = now() WHERE id = $3`,
      [intention.intentionId, intention.paymobOrderId, order.row.id],
    );

    res.status(201).json({
      order: toOrder(order.row, order.items),
      checkoutUrl: intention.checkoutUrl,
    });
  }),
);

router.get(
  '/orders',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
      [req.user.id],
    );
    if (rows.length === 0) return res.json({ orders: [] });

    const { rows: itemRows } = await query(
      'SELECT * FROM order_items WHERE order_id = ANY($1::bigint[]) ORDER BY id',
      [rows.map((row) => row.id)],
    );
    const byOrder = new Map();
    for (const item of itemRows) {
      const key = String(item.order_id);
      const list = byOrder.get(key) || [];
      list.push(item);
      byOrder.set(key, list);
    }
    res.json({ orders: rows.map((row) => toOrder(row, byOrder.get(String(row.id)) || [])) });
  }),
);

router.get(
  '/orders/:reference',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT * FROM orders WHERE reference = $1 AND user_id = $2', [
      req.params.reference,
      req.user.id,
    ]);
    const order = rows[0];
    if (!order) throw ApiError.notFound('الطلب غير موجود');
    const { rows: items } = await query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY id', [order.id]);
    res.json({ order: toOrder(order, items) });
  }),
);

export default router;
