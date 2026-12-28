import { Router } from 'express';
import { query } from '../db/pool.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { PRODUCT_SELECT, toProduct } from '../utils/serialize.js';

const router = Router();

const SORTS = {
  newest: 'p.created_at DESC, p.id DESC',
  'price-asc': 'p.price_cents ASC',
  'price-desc': 'p.price_cents DESC',
  rating: 'p.rating DESC, p.review_count DESC',
  discount: '(p.compare_at_cents - p.price_cents) DESC NULLS LAST',
  name: 'p.name_ar ASC',
};

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const { rows } = await query(`
      SELECT c.id, c.slug, c.name_ar, c.description_ar, c.image_url, c.sort_order,
             count(p.id) FILTER (WHERE p.is_active) AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      WHERE c.is_active
      GROUP BY c.id
      ORDER BY c.sort_order, c.id
    `);
    res.json({
      categories: rows.map((row) => ({
        id: Number(row.id),
        slug: row.slug,
        nameAr: row.name_ar,
        descriptionAr: row.description_ar,
        imageUrl: row.image_url,
        productCount: Number(row.product_count),
      })),
    });
  }),
);

router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const { category, q, minPrice, maxPrice, minRating, roast, featured, sort = 'newest' } = req.query;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    const conditions = ['p.is_active'];
    const params = [];

    if (category) {
      params.push(category);
      conditions.push(`c.slug = $${params.length}`);
    }
    if (q) {
      params.push(`%${String(q).trim()}%`);
      conditions.push(
        `(p.name_ar ILIKE $${params.length} OR p.description_ar ILIKE $${params.length}
          OR coalesce(p.origin, '') ILIKE $${params.length})`,
      );
    }
    if (minPrice) {
      params.push(Math.round(Number(minPrice) * 100));
      conditions.push(`p.price_cents >= $${params.length}`);
    }
    if (maxPrice) {
      params.push(Math.round(Number(maxPrice) * 100));
      conditions.push(`p.price_cents <= $${params.length}`);
    }
    if (minRating) {
      params.push(Number(minRating));
      conditions.push(`p.rating >= $${params.length}`);
    }
    if (roast) {
      params.push(String(roast));
      conditions.push(`p.roast_level = $${params.length}`);
    }
    if (featured === 'true') conditions.push('p.is_featured');

    const where = `WHERE ${conditions.join(' AND ')}`;
    const orderBy = SORTS[String(sort)] || SORTS.newest;

    const [listResult, countResult] = await Promise.all([
      query(
        `${PRODUCT_SELECT} ${where} ORDER BY ${orderBy} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      query(
        `SELECT count(*) AS total FROM products p LEFT JOIN categories c ON c.id = p.category_id ${where}`,
        params,
      ),
    ]);

    const total = Number(countResult.rows[0].total);
    res.json({
      items: listResult.rows.map(toProduct),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  }),
);

router.get(
  '/products/facets',
  asyncHandler(async (_req, res) => {
    const [price, categories, roasts] = await Promise.all([
      query('SELECT min(price_cents) AS min, max(price_cents) AS max FROM products WHERE is_active'),
      query(`
        SELECT c.slug, c.name_ar, count(p.id) AS product_count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id AND p.is_active
        WHERE c.is_active
        GROUP BY c.slug, c.name_ar, c.sort_order
        ORDER BY c.sort_order
      `),
      query(`
        SELECT roast_level, count(*) AS product_count
        FROM products
        WHERE is_active AND roast_level IS NOT NULL
        GROUP BY roast_level
        ORDER BY count(*) DESC
      `),
    ]);

    res.json({
      priceRange: {
        minCents: price.rows[0].min ? Number(price.rows[0].min) : 0,
        maxCents: price.rows[0].max ? Number(price.rows[0].max) : 0,
      },
      categories: categories.rows.map((row) => ({
        slug: row.slug,
        nameAr: row.name_ar,
        productCount: Number(row.product_count),
      })),
      roasts: roasts.rows.map((row) => ({
        value: row.roast_level,
        productCount: Number(row.product_count),
      })),
    });
  }),
);

router.get(
  '/products/:slug',
  asyncHandler(async (req, res) => {
    const { rows } = await query(`${PRODUCT_SELECT} WHERE p.slug = $1 AND p.is_active`, [req.params.slug]);
    const product = rows[0];
    if (!product) throw ApiError.notFound('المنتج غير موجود');

    const related = await query(
      `${PRODUCT_SELECT}
       WHERE p.is_active AND p.id <> $1 AND p.category_id = $2
       ORDER BY p.rating DESC, p.id DESC LIMIT 4`,
      [product.id, product.category_id],
    );

    res.json({ product: toProduct(product), related: related.rows.map(toProduct) });
  }),
);

export default router;
