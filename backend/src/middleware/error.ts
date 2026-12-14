import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { ZodError } from 'zod';

export class HttpError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;

  constructor(status: ContentfulStatusCode, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function ok<T>(c: Context, data: T, meta?: Record<string, unknown>, status: ContentfulStatusCode = 200) {
  return c.json(meta ? { ok: true, data, meta } : { ok: true, data }, status);
}

export function handleAppError(err: unknown, c: Context) {
  if (err instanceof HttpError) {
    return c.json({ ok: false, error: { code: err.code, message: err.message } }, err.status);
  }
  if (err instanceof ZodError) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: err.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; '),
        },
      },
      400,
    );
  }
  console.error('[API Error]', err);
  return c.json(
    { ok: false, error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan internal server.' } },
    500,
  );
}
