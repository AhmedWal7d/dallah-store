import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { toUser } from '../utils/serialize.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'محاولات كثيرة، جرّب بعد ربع ساعة' },
});

const registerSchema = z.object({
  fullName: z.string().trim().min(3, 'الاسم قصير جدًا').max(120),
  email: z.string().trim().toLowerCase().email('بريد إلكتروني غير صحيح'),
  password: z.string().min(8, 'كلمة المرور 8 أحرف على الأقل').max(100),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('بريد إلكتروني غير صحيح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

const parse = (schema, body) => {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw ApiError.badRequest(result.error.issues[0]?.message || 'بيانات غير صحيحة', result.error.flatten());
  }
  return result.data;
};

router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = parse(registerSchema, req.body);
    const existing = await query('SELECT id FROM users WHERE email = $1', [data.email]);
    if (existing.rowCount > 0) throw ApiError.conflict('هذا البريد مسجّل بالفعل، جرّب تسجيل الدخول');

    const hash = await bcrypt.hash(data.password, 10);
    const { rows } = await query(
      `INSERT INTO users (email, password_hash, full_name, phone)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, full_name, phone, role, created_at`,
      [data.email, hash, data.fullName, data.phone || null],
    );
    const user = rows[0];
    res.status(201).json({ token: signToken(user), user: toUser(user) });
  }),
);

router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = parse(loginSchema, req.body);
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [data.email]);
    const user = rows[0];
    if (!user) throw ApiError.unauthorized('البريد أو كلمة المرور غير صحيحة');
    const ok = await bcrypt.compare(data.password, user.password_hash);
    if (!ok) throw ApiError.unauthorized('البريد أو كلمة المرور غير صحيحة');
    res.json({ token: signToken(user), user: toUser(user) });
  }),
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: toUser(req.user) });
});

export default router;
