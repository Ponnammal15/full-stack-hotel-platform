import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ success: false, message: 'Route not found' });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({ success: false, message: err.message, details: err.details });
    return;
  }

  // Postgres exclusion-constraint violation → room double-booking race
  const pgErr = err as { code?: string; message?: string };
  if (pgErr.code === '23P01') {
    res.status(409).json({ success: false, message: 'Room is no longer available for these dates' });
    return;
  }

  console.error('[unhandled]', err);
  res.status(500).json({
    success: false,
    message: env.isProd ? 'Internal server error' : (pgErr.message ?? 'Internal server error'),
  });
}
