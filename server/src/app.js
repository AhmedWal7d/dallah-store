import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, isPaymobConfigured } from './config.js';
import { query } from './db/pool.js';
import { optionalAuth } from './middleware/auth.js';
import { ApiError } from './utils/http.js';
import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import cartRoutes from './routes/cart.js';
import favoritesRoutes from './routes/favorites.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import adminRoutes from './routes/admin.js';
import newsletterRoutes from './routes/newsletter.js';

const here = dirname(fileURLToPath(import.meta.url));

/** Works for a plain Node process and for a serverless bundle (Vercel). */
const resolveWebDist = () => {
  const candidates = [
    join(here, '../../web/dist'),
    join(process.cwd(), 'web/dist'),
    join(process.cwd(), 'dist'),
  ];
  return candidates.find((candidate) => existsSync(join(candidate, 'index.html'))) || candidates[0];
};

const webDist = resolveWebDist();

export const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(express.json({ limit: '200kb' }));
app.use(optionalAuth);

app.get('/api/health', async (_req, res) => {
  const started = Date.now();
  const { rows } = await query('SELECT now() AS now');
  res.json({
    status: 'ok',
    database: 'connected',
    latencyMs: Date.now() - started,
    paymob: isPaymobConfigured() ? 'configured' : 'missing-keys',
    now: rows[0].now,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', newsletterRoutes);
app.use('/api', orderRoutes);
app.use('/api', catalogRoutes);

app.use('/api', (_req, _res, next) => next(ApiError.notFound('المسار غير موجود')));

app.use(
  express.static(webDist, {
    index: false,
    setHeaders: (res, path) => {
      if (path.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
      else res.setHeader('Cache-Control', 'public, max-age=3600');
    },
  }),
);

// SPA fallback: every non-API route renders the React app.
app.get(/^\/(?!api\/).*/, (_req, res, next) => {
  res.sendFile(join(webDist, 'index.html'), (err) => (err ? next(err) : undefined));
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status && Number.isInteger(err.status) ? err.status : 500;
  if (status >= 500) console.error('[api] error', err);
  res.status(status).json({
    error: status >= 500 ? 'حدث خطأ غير متوقع، حاول مرة أخرى' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
});

export default app;
