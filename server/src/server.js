import { app } from './app.js';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { migrate } from './db/migrate.js';
import { seed } from './db/seed.js';

async function main() {
  if (!config.isProduction && !config.admin.password) {
    console.warn('[boot] ADMIN_PASSWORD is empty: no admin account will be created');
  }
  if (config.jwtSecret === 'dev-only-secret-change-me') {
    console.warn('[boot] JWT_SECRET is the development default; set a strong secret in production');
  }

  await migrate();
  if (config.seedOnBoot) await seed();

  const server = app.listen(config.port, () => {
    console.log(`[boot] دلّة API listening on port ${config.port} (${config.env})`);
  });

  const shutdown = async (signal) => {
    console.log(`[boot] ${signal} received, closing`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('[boot] failed:', err);
  process.exit(1);
});
