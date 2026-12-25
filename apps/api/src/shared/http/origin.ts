import type { RequestHandler } from 'express';
import { AppError } from '../errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Protects cookie sessions: a write is accepted only from the web application's own origin. */
export function checkOrigin(allowedOrigins: readonly string[]): RequestHandler {
  return (req, _res, next) => {
    const origin = req.get('origin');
    if (!SAFE_METHODS.has(req.method) && (origin === undefined || !allowedOrigins.includes(origin))) {
      throw new AppError('PERMISSION_DENIED', { message: 'Requests from this origin are not allowed.' });
    }
    next();
  };
}
