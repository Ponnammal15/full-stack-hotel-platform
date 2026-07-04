import dotenv from 'dotenv';

dotenv.config();

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

export const env = {
  nodeEnv: required('NODE_ENV', 'development'),
  port: Number(required('PORT', '4000')),
  apiPrefix: required('API_PREFIX', '/api/v1'),
  corsOrigin: required('CORS_ORIGIN', 'http://localhost:5173'),

  databaseUrl: required('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/stayhub'),
  pgPoolMax: Number(required('PG_POOL_MAX', '20')),

  jwtAccessSecret: required('JWT_ACCESS_SECRET', 'dev-access-secret-change-in-production'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-in-production'),
  jwtAccessTtl: required('JWT_ACCESS_TTL', '15m'),
  jwtRefreshTtl: required('JWT_REFRESH_TTL', '7d'),
  bcryptRounds: Number(required('BCRYPT_ROUNDS', '12')),

  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? '',

  rateLimitWindowMs: Number(required('RATE_LIMIT_WINDOW_MS', '900000')),
  rateLimitMax: Number(required('RATE_LIMIT_MAX', '300')),

  isProd: (process.env.NODE_ENV ?? 'development') === 'production',
};
