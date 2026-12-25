import type { Request } from 'express';
import { z } from 'zod';
import { AppError, type FieldErrors } from '../errors.js';

function valueAt(input: unknown, path: readonly PropertyKey[]): unknown {
  return path.reduce<unknown>(
    (value, key) => (typeof value === 'object' && value !== null ? (value as Record<PropertyKey, unknown>)[key] : undefined),
    input,
  );
}

function fieldCode(issue: z.core.$ZodIssue, input: unknown): string {
  const value = valueAt(input, issue.path);
  if (value === undefined || value === null || value === '') return 'REQUIRED';
  // Texts and lists have a length, numbers have a size.
  const hasLength = typeof value === 'string' || Array.isArray(value);
  if (issue.code === 'too_small') return hasLength ? 'TOO_SHORT' : 'TOO_SMALL';
  if (issue.code === 'too_big') return hasLength ? 'TOO_LONG' : 'TOO_LARGE';
  return 'INVALID';
}

function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields: FieldErrors = {};
  for (const issue of result.error.issues) fields[issue.path.map(String).join('.') || 'request'] ??= fieldCode(issue, input);
  throw new AppError('VALIDATION_FAILED', { fields });
}

/** A body was sent but not read, because only JSON is read. */
function hasUnreadBody(req: Request): boolean {
  if (req.body !== undefined) return false;
  return Number(req.get('content-length') ?? 0) > 0 || req.get('transfer-encoding') !== undefined;
}

// Express 5 leaves req.body undefined when no JSON was sent, and req.query cannot be replaced.
// Controllers use the returned values and never read req.body, req.query or req.params themselves.
export function parseBody<S extends z.ZodType>(req: Request, schema: S): z.output<S> {
  // A body in another format is a malformed request, not missing fields (contract 01, decision of 2026-12-09).
  if (hasUnreadBody(req)) throw new AppError('MALFORMED_REQUEST', { message: 'Send the request body as JSON.' });
  return parse(schema, req.body ?? {});
}

export function parseQuery<S extends z.ZodType>(req: Request, schema: S): z.output<S> {
  return parse(schema, req.query);
}

/** An ID that is not a UUID cannot exist, so the answer is the same as for an unknown ID. */
export function parseId(req: Request, name = 'id'): string {
  const result = z.uuid().safeParse(req.params[name]);
  if (!result.success) throw new AppError('NOT_FOUND');
  return result.data;
}
