import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

/** Validates and sanitizes req.body / req.query / req.params against a Zod schema. */
export function validate(schema: ZodType, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(result.error);
      return;
    }
    if (source === 'body') {
      req.body = result.data;
    } else {
      // query/params are getter-only in Express 5-style typings; stash parsed values
      (req as Request & { validated?: unknown }).validated = result.data;
    }
    next();
  };
}
