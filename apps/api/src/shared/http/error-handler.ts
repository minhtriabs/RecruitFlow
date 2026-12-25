import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors.js';
import { logError } from '../logger.js';
import { getRequestId } from './request-context.js';

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const { code, status } = (error ?? {}) as { code?: unknown; status?: unknown };
  if (code === '23505') return new AppError('DUPLICATE', { cause: error });
  if (code === '55000') return new AppError('INVALID_STATE', { cause: error });
  // Raised by Express while it reads the request: broken JSON, wrong encoding, body above the limit.
  if (status === 413) return new AppError('PAYLOAD_TOO_LARGE', { cause: error });
  if (typeof status === 'number' && status >= 400 && status < 500) return new AppError('MALFORMED_REQUEST', { cause: error });
  return new AppError('INTERNAL_ERROR', { cause: error });
}

export const notFound: RequestHandler = () => {
  throw new AppError('NOT_FOUND');
};

// Express recognizes an error handler by its four parameters.
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  const appError = toAppError(error);
  const requestId = getRequestId(res);
  if (appError.status >= 500) logError('request_failed', error, { requestId });
  if (res.headersSent) {
    next(error);
    return;
  }
  res.status(appError.status).json({
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.fields && { fields: appError.fields }),
      requestId,
    },
  });
};
