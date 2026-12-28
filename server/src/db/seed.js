import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool, withTransaction } from './pool.js';
import { config } from '../config.js';
import { categories, products } from '../data/catalogue.js';

/**
 * Idempotent seed: categories and products are inserted once (ON CONFLICT DO NOTHING),
 * so edits made from the admin area are never overwritten by a redeploy.
 */
export async function seed({ log = console.log } = {}) {
  await withTransaction(async (client) => {
    for (const category of categories) {
      await client.query(
        `INSERT INTO categories (slug, name_ar, description_ar, image_url, sort_order)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (slug) DO NOTHING`,
        [category.slug, category.nameAr, category.descriptionAr, category.imageUrl, category.sortOrder],
      );
    }

    const { rows: categoryRows } = await client.query('SELECT id, slug FROM categories');
    const categoryIds = new Map(categoryRows.map((row) => [row.slug, row.id]));

    for (const product of products) {
      await client.query(
        `INSERT INTO products
           (sku, slug, category_id, name_ar, description_ar, price_cents, compare_at_cents,
            image_url, rating, review_count, roast_level, origin, weight_grams, stock, is_featured)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         ON CONFLICT (sku) DO NOTHING`,
        [
          product.sku,
          product.slug,
          categoryIds.get(product.categorySlug) ?? null,
          product.nameAr,
          product.descriptionAr,
          product.priceCents,
          product.compareAtCents,
          product.imageUrl,
          product.rating,
          product.reviewCount,
          product.roastLevel,
          product.origin,
          product.weightGrams,
          product.stock,
          product.isFeatured,
        ],
      );
    }
  });

  if (config.admin.password) {
    const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', [config.admin.email]);
    if (rows.length === 0) {
      const hash = await bcrypt.hash(config.admin.password, 10);
      await pool.query(
        `INSERT INTO users (email, password_hash, full_name, role)
         VALUES ($1, $2, $3, 'admin')`,
        [config.admin.email, hash, config.admin.name],
      );
      log(`[seed] admin account created for ${config.admin.email}`);
    }
  }

  const { rows: counts } = await pool.query(
    'SELECT (SELECT count(*) FROM categories) AS categories, (SELECT count(*) FROM products) AS products',
  );
  log(`[seed] catalogue: ${counts[0].categories} categories, ${counts[0].products} products`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seed()
    .then(() => pool.end())
    .catch((err) => {
      console.error('[seed] failed:', err.message);
      process.exit(1);
    });
}
