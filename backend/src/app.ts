import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { router } from './routes';
import { errorHandler, notFoundHandler } from './middleware/error';
import { stripeWebhook } from './controllers/payment.controller';
import { openApiSpec } from './docs/swagger';

export function createApp(): express.Express {
  const app = express();

  /* ---- Security middleware ---- */
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    })
  );
  app.use(
    rateLimit({
      windowMs: env.rateLimitWindowMs,
      max: env.rateLimitMax,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  /* ---- Stripe webhook needs the RAW body for signature verification,
         so it is mounted before express.json() ---- */
  app.post(
    `${env.apiPrefix}/payments/webhook/stripe`,
    express.raw({ type: 'application/json' }),
    stripeWebhook
  );

  app.use(express.json({ limit: '1mb' }));

  /* ---- Health & docs ---- */
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec as never));

  /* ---- API ---- */
  app.use(env.apiPrefix, router);

  /* ---- Errors ---- */
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
