import { z } from 'zod';
import { AppError } from '../errors.js';

/**
 * Cursor paging of contract 01 §3: `limit` (default 25, max 100) and an opaque `cursor`; answers
 * `{ data, page: { nextCursor } }`. Lists are ordered by (createdAt, id); the cursor is the last row's pair.
 * JavaScript dates keep milliseconds only, so repositories order and compare on date_trunc('milliseconds', created_at).
 * Used by every list endpoint from T4 on (T4-10, Project Owner 2026-12-15).
 */
export const DEFAULT_LIMIT = 25;
export const MAX_LIMIT = 100;

export interface PageRequest {
  limit: number;
  /** Rows after this point; undefined for the first page. */
  after: { createdAt: Date; id: string } | undefined;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

const cursorShape = z.object({ t: z.iso.datetime(), id: z.uuid() });

/** Query fields to merge into a list endpoint's query schema. */
export const pagingQuery = {
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).optional(),
  cursor: z.string().max(200).optional(),
};

export function readPage(query: { limit?: number | undefined; cursor?: string | undefined }): PageRequest {
  if (query.cursor === undefined) return { limit: query.limit ?? DEFAULT_LIMIT, after: undefined };
  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(query.cursor, 'base64url').toString('utf8'));
  } catch {
    decoded = undefined;
  }
  const parsed = cursorShape.safeParse(decoded);
  if (!parsed.success) throw new AppError('VALIDATION_FAILED', { fields: { cursor: 'INVALID' } });
  return { limit: query.limit ?? DEFAULT_LIMIT, after: { createdAt: new Date(parsed.data.t), id: parsed.data.id } };
}

/** `rows` were read with `limit + 1`; the extra row only tells that another page exists. */
export function toPage<T>(rows: T[], limit: number, keyOf: (row: T) => { createdAt: Date; id: string }): Page<T> {
  const items = rows.slice(0, limit);
  const last = items[items.length - 1];
  if (rows.length <= limit || !last) return { items, nextCursor: null };
  const key = keyOf(last);
  const nextCursor = Buffer.from(JSON.stringify({ t: key.createdAt.toISOString(), id: key.id }), 'utf8').toString('base64url');
  return { items, nextCursor };
}
