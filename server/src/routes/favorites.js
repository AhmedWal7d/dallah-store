import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';
import { PRODUCT_SELECT, toProduct } from '../utils/serialize.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `${PRODUCT_SELECT}
       JOIN favorites f ON f.product_id = p.id AND f.user_id = $1
       ORDER BY f.created_at DESC`,
      [req.user.id],
    );
    res.json({ items: rows.map(toProduct) });
  }),
);

router.post(
  '/:productId',
  asyncHandler(async (req, res) => {
    await query(
      `INSERT INTO favorites (user_id, product_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [req.user.id, Number(req.params.productId)],
    );
    res.status(201).json({ ok: true });
  }),
);

router.delete(
  '/:productId',
  asyncHandler(async (req, res) => {
    await query('DELETE FROM favorites WHERE user_id = $1 AND product_id = $2', [
      req.user.id,
      Number(req.params.productId),
    ]);
    res.json({ ok: true });
  }),
);

export default router;
