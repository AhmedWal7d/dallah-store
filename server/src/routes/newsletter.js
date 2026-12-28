import { Router } from 'express';
import { query } from '../db/pool.js';
import { ApiError, asyncHandler } from '../utils/http.js';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

router.post(
  '/newsletter',
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw ApiError.badRequest('أدخل بريداً إلكترونياً صحيحاً');
    const source = String(req.body?.source ?? 'home').slice(0, 40);

    await query(
      `INSERT INTO newsletter_subscribers (email, source) VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING`,
      [email, source],
    );
    res.status(201).json({
      subscribed: true,
      message: 'تم الاشتراك. أول رسالة توصلك مع تحميصة الثلاثاء.',
    });
  }),
);

export default router;
