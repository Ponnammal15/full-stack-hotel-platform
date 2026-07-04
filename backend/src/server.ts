import { createApp } from './app';
import { env } from './config/env';
import { pool } from './config/db';

async function main() {
  // fail fast if the database is unreachable
  await pool.query('SELECT 1');
  console.log('[db] connected to PostgreSQL');

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[api] StayHub API listening on http://localhost:${env.port}${env.apiPrefix}`);
    console.log(`[api] Swagger docs at http://localhost:${env.port}/api/docs`);
  });

  /* graceful shutdown */
  const shutdown = async (signal: string) => {
    console.log(`\n[api] ${signal} received, shutting down…`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[api] failed to start:', err);
  process.exit(1);
});
