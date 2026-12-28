import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAdmin } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { PRODUCT_SELECT, toProduct, toOrder } from '../utils/serialize.js';

const router = Router();
router.use(requireAdmin);

const productSchema = z.object({
  sku: z.string().trim().min(2).max(40),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/, 'الرابط يجب أن يكون حروفًا إنجليزية وأرقامًا وشرطات'),
  nameAr: z.string().trim().min(3).max(200),
  descriptionAr: z.string().trim().min(10).max(2000),
  priceCents: z.coerce.number().int().min(0),
  compareAtCents: z.coerce.number().int().min(0).nullable().optional(),
  imageUrl: z.string().trim().min(1).max(500),
  rating: z.coerce.number().min(0).max(5).optional(),
  reviewCount: z.coerce.number().int().min(0).optional(),
  roastLevel: z.string().trim().max(40).nullable().optional(),
  origin: z.string().trim().max(80).nullable().optional(),
  weightGrams: z.coerce.number().int().min(0).nullable().optional(),
  stock: z.coerce.number().int().min(0),
  isFeatured: z.coerce.boolean().optional(),
  isActive: z.coerce.boolean().optional(),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
});

const categorySchema = z.object({
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/, 'الرابط يجب أن يكون حروفًا إنجليزية وأرقامًا وشرطات'),
  nameAr: z.string().trim().min(2).max(120),
  descriptionAr: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isActive: z.coerce.boolean().optional(),
});

const parse = (schema, body) => {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw ApiError.badRequest(result.error.issues[0]?.message || 'بيانات غير صحيحة', result.error.flatten());
  }
  return result.data;
};

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [orders, revenue, customers, products, recent] = await Promise.all([
      query(`SELECT count(*) AS total, count(*) FILTER (WHERE status = 'paid') AS paid,
                    count(*) FILTER (WHERE status = 'pending') AS pending FROM orders`),
      query(`SELECT coalesce(sum(total_cents), 0) AS revenue FROM orders WHERE status = 'paid'`),
      query(`SELECT count(*) AS total FROM users WHERE role = 'customer'`),
      query(`SELECT count(*) AS total, count(*) FILTER (WHERE stock <= 5) AS low_stock FROM products WHERE is_active`),
      query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 5'),
    ]);

    res.json({
      orders: {
        total: Number(orders.rows[0].total),
        paid: Number(orders.rows[0].paid),
        pending: Number(orders.rows[0].pending),
      },
      revenueCents: Number(revenue.rows[0].revenue),
      customers: Number(customers.rows[0].total),
      products: {
        total: Number(products.rows[0].total),
        lowStock: Number(products.rows[0].low_stock),
      },
      recentOrders: recent.rows.map((row) => toOrder(row)),
    });
  }),
);

router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const q = req.query.q ? `%${String(req.query.q).trim()}%` : null;
    const { rows } = await query(
      `${PRODUCT_SELECT}
       WHERE ($1::text IS NULL OR p.name_ar ILIKE $1 OR p.sku ILIKE $1)
       ORDER BY p.is_active DESC, p.id DESC`,
      [q],
    );
    res.json({ items: rows.map(toProduct) });
  }),
);

router.post(
  '/products',
  asyncHandler(async (req, res) => {
    const data = parse(productSchema, req.body);
    const { rows } = await query(
      `INSERT INTO products
         (sku, slug, category_id, name_ar, description_ar, price_cents, compare_at_cents, image_url,
          rating, review_count, roast_level, origin, weight_grams, stock, is_featured, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING id`,
      [
        data.sku, data.slug, data.categoryId ?? null, data.nameAr, data.descriptionAr,
        data.priceCents, data.compareAtCents ?? null, data.imageUrl,
        data.rating ?? 5, data.reviewCount ?? 0, data.roastLevel ?? null, data.origin ?? null,
        data.weightGrams ?? null, data.stock, data.isFeatured ?? false, data.isActive ?? true,
      ],
    );
    const created = await query(`${PRODUCT_SELECT} WHERE p.id = $1`, [rows[0].id]);
    res.status(201).json({ product: toProduct(created.rows[0]) });
  }),
);

router.put(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const data = parse(productSchema, req.body);
    const { rows } = await query(
      `UPDATE products SET
         sku = $1, slug = $2, category_id = $3, name_ar = $4, description_ar = $5, price_cents = $6,
         compare_at_cents = $7, image_url = $8, rating = $9, review_count = $10, roast_level = $11,
         origin = $12, weight_grams = $13, stock = $14, is_featured = $15, is_active = $16,
         updated_at = now()
       WHERE id = $17
       RETURNING id`,
      [
        data.sku, data.slug, data.categoryId ?? null, data.nameAr, data.descriptionAr,
        data.priceCents, data.compareAtCents ?? null, data.imageUrl,
        data.rating ?? 5, data.reviewCount ?? 0, data.roastLevel ?? null, data.origin ?? null,
        data.weightGrams ?? null, data.stock, data.isFeatured ?? false, data.isActive ?? true,
        Number(req.params.id),
      ],
    );
    if (rows.length === 0) throw ApiError.notFound('المنتج غير موجود');
    const updated = await query(`${PRODUCT_SELECT} WHERE p.id = $1`, [rows[0].id]);
    res.json({ product: toProduct(updated.rows[0]) });
  }),
);

router.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const { rowCount } = await query(
      'UPDATE products SET is_active = false, updated_at = now() WHERE id = $1',
      [Number(req.params.id)],
    );
    if (rowCount === 0) throw ApiError.notFound('المنتج غير موجود');
    res.json({ ok: true });
  }),
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const { rows } = await query(`
      SELECT c.*, count(p.id) FILTER (WHERE p.is_active) AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id ORDER BY c.sort_order, c.id
    `);
    res.json({
      items: rows.map((row) => ({
        id: Number(row.id),
        slug: row.slug,
        nameAr: row.name_ar,
        descriptionAr: row.description_ar,
        imageUrl: row.image_url,
        sortOrder: row.sort_order,
        isActive: row.is_active,
        productCount: Number(row.product_count),
      })),
    });
  }),
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const data = parse(categorySchema, req.body);
    const { rows } = await query(
      `INSERT INTO categories (slug, name_ar, description_ar, image_url, sort_order, is_active)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [data.slug, data.nameAr, data.descriptionAr ?? null, data.imageUrl ?? null, data.sortOrder ?? 0, data.isActive ?? true],
    );
    res.status(201).json({ id: Number(rows[0].id) });
  }),
);

router.put(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const data = parse(categorySchema, req.body);
    const { rowCount } = await query(
      `UPDATE categories SET slug = $1, name_ar = $2, description_ar = $3, image_url = $4,
              sort_order = $5, is_active = $6 WHERE id = $7`,
      [data.slug, data.nameAr, data.descriptionAr ?? null, data.imageUrl ?? null, data.sortOrder ?? 0, data.isActive ?? true, Number(req.params.id)],
    );
    if (rowCount === 0) throw ApiError.notFound('القسم غير موجود');
    res.json({ ok: true });
  }),
);

router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const status = req.query.status ? String(req.query.status) : null;
    const q = req.query.q ? `%${String(req.query.q).trim()}%` : null;
    const { rows } = await query(
      `SELECT * FROM orders
       WHERE ($1::text IS NULL OR status = $1)
         AND ($2::text IS NULL OR reference ILIKE $2 OR customer_name ILIKE $2 OR customer_phone ILIKE $2)
       ORDER BY created_at DESC LIMIT 200`,
      [status, q],
    );
    if (rows.length === 0) return res.json({ items: [] });

    const { rows: itemRows } = await query(
      'SELECT * FROM order_items WHERE order_id = ANY($1::bigint[]) ORDER BY id',
      [rows.map((row) => row.id)],
    );
    const byOrder = new Map();
    for (const item of itemRows) {
      const key = String(item.order_id);
      byOrder.set(key, [...(byOrder.get(key) || []), item]);
    }
    res.json({ items: rows.map((row) => toOrder(row, byOrder.get(String(row.id)) || [])) });
  }),
);

router.patch(
  '/orders/:id/status',
  asyncHandler(async (req, res) => {
    const status = String(req.body?.status || '');
    if (!['pending', 'paid', 'failed', 'cancelled'].includes(status)) {
      throw ApiError.badRequest('حالة غير معروفة');
    }
    const { rowCount } = await query(
      `UPDATE orders SET status = $1, updated_at = now(),
              paid_at = CASE WHEN $1 = 'paid' THEN coalesce(paid_at, now()) ELSE paid_at END
       WHERE id = $2`,
      [status, Number(req.params.id)],
    );
    if (rowCount === 0) throw ApiError.notFound('الطلب غير موجود');
    res.json({ ok: true, status });
  }),
);

export default router;
