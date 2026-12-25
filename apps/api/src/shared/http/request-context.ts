import { randomUUID } from 'node:crypto';
import type { RequestHandler, Response } from 'express';
import { logInfo } from '../logger.js';

export function getRequestId(res: Response): string {
  return res.locals.requestId as string;
}

/** Gives the request an ID, forbids caching, and logs the result without query string or body. */
export const requestContext: RequestHandler = (req, res, next) => {
  const requestId = randomUUID();
  const startedAt = performance.now();
  const path = req.path;
  res.locals.requestId = requestId;
  res.set('X-Request-Id', requestId);
  res.set('Cache-Control', 'no-store');
  res.on('finish', () => logInfo('request', {
    requestId, method: req.method, path, status: res.statusCode, ms: Math.round(performance.now() - startedAt),
  }));
  next();
};
