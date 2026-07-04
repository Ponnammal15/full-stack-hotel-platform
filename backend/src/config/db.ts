import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { env } from './env';

/**
 * Connection pool — all queries are parameterized ($1, $2, …) which,
 * combined with pg's protocol-level binding, prevents SQL injection.
 */
export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: env.pgPoolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (err) => {
  console.error('[pg] idle client error', err);
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const start = Date.now();
  const res = await pool.query<T>(text, params as never[]);
  if (!env.isProd && Date.now() - start > 200) {
    console.warn(`[pg] slow query (${Date.now() - start}ms): ${text.slice(0, 80)}`);
  }
  return res.rows;
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/** Run a set of statements inside a transaction. */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
