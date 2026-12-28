import { query } from '../db/pool.js';
import { config } from '../config.js';

const CART_ROWS = `
  SELECT ci.product_id, ci.quantity,
         p.slug, p.name_ar, p.price_cents, p.image_url, p.stock, p.is_active
  FROM cart_items ci
  JOIN products p ON p.id = ci.product_id
  WHERE ci.user_id = $1
  ORDER BY ci.created_at
`;

export function totalsFor(subtotalCents) {
  const shippingCents =
    subtotalCents === 0 || subtotalCents >= config.shipping.freeOverCents ? 0 : config.shipping.flatCents;
  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingOverCents: config.shipping.freeOverCents,
  };
}

export async function readCart(userId) {
  const { rows } = await query(CART_ROWS, [userId]);
  const items = rows.map((row) => ({
    productId: Number(row.product_id),
    slug: row.slug,
    nameAr: row.name_ar,
    priceCents: row.price_cents,
    imageUrl: row.image_url,
    quantity: row.quantity,
    stock: row.stock,
    isActive: row.is_active,
    lineTotalCents: row.price_cents * row.quantity,
  }));
  const subtotalCents = items
    .filter((item) => item.isActive)
    .reduce((sum, item) => sum + item.lineTotalCents, 0);
  return { items, ...totalsFor(subtotalCents) };
}

export async function setItem(userId, productId, quantity) {
  if (quantity <= 0) {
    await query('DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2', [userId, productId]);
    return;
  }
  await query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, product_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
    [userId, productId, Math.min(99, quantity)],
  );
}

export async function clearCart(userId) {
  await query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
}

export async function mergeItems(userId, items) {
  for (const item of items) {
    if (!item?.productId || !item?.quantity) continue;
    await query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET quantity = LEAST(99, cart_items.quantity + EXCLUDED.quantity)`,
      [userId, item.productId, Math.min(99, Math.max(1, Number(item.quantity)))],
    );
  }
}
