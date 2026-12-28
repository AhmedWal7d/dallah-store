import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { readCart, setItem, clearCart, mergeItems } from '../services/cart.js';

const router = Router();
router.use(requireAuth);

const itemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(0).max(99),
});

router.get('/', asyncHandler(async (req, res) => {
  res.json(await readCart(req.user.id));
}));

router.post(
  '/items',
  asyncHandler(async (req, res) => {
    const parsed = itemSchema.safeParse(req.body);
    if (!parsed.success) throw ApiError.badRequest('بيانات غير صحيحة');
    const { productId, quantity } = parsed.data;

    const { rows } = await query('SELECT id, stock, is_active FROM products WHERE id = $1', [productId]);
    const product = rows[0];
    if (!product || !product.is_active) throw ApiError.notFound('المنتج غير موجود');
    if (quantity > product.stock) throw ApiError.badRequest('الكمية المتاحة أقل من المطلوبة');

    await setItem(req.user.id, productId, quantity);
    res.status(201).json(await readCart(req.user.id));
  }),
);

router.patch(
  '/items/:productId',
  asyncHandler(async (req, res) => {
    const productId = Number(req.params.productId);
    const quantity = Number(req.body?.quantity);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
      throw ApiError.badRequest('كمية غير صحيحة');
    }
    await setItem(req.user.id, productId, quantity);
    res.json(await readCart(req.user.id));
  }),
);

router.delete(
  '/items/:productId',
  asyncHandler(async (req, res) => {
    await setItem(req.user.id, Number(req.params.productId), 0);
    res.json(await readCart(req.user.id));
  }),
);

router.delete(
  '/',
  asyncHandler(async (req, res) => {
    await clearCart(req.user.id);
    res.json(await readCart(req.user.id));
  }),
);

router.post(
  '/merge',
  asyncHandler(async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    await mergeItems(req.user.id, items);
    res.json(await readCart(req.user.id));
  }),
);

export default router;
