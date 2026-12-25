import { createHash, randomBytes } from 'node:crypto';
import type { Database } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { findActiveSession, insertSession, refreshSession, revokeSessionByTokenHash } from './session.repository.js';

export const SESSION_IDLE_HOURS = 8;
export const SESSION_MAX_DAYS = 7;
// Avoids one database write per request.
const REFRESH_AFTER_MINUTES = 5;
// 32 random bytes in base64url.
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;

export interface Session {
  sessionId: string;
  userId: string;
}

/** The database stores only this digest, so a copy of the database cannot be used to sign in. */
export function hashSessionToken(token: string): Buffer {
  return createHash('sha256').update(token).digest();
}

/** Starts a new session and returns its token; other sessions of the user stay valid (T2-3). */
export async function createSession(db: Database, userId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await insertSession(db, userId, hashSessionToken(token), SESSION_IDLE_HOURS, SESSION_MAX_DAYS);
  return token;
}

/** Ends the session the token names, if any. A missing or malformed token is not an error (T2-1). */
export async function revokeSession(db: Database, token: string | undefined): Promise<void> {
  if (token === undefined || !TOKEN_FORMAT.test(token)) return;
  await revokeSessionByTokenHash(db, hashSessionToken(token));
}

export async function authenticate(db: Database, token: string | undefined): Promise<Session> {
  if (token === undefined || !TOKEN_FORMAT.test(token)) throw new AppError('UNAUTHENTICATED');
  const session = await findActiveSession(db, hashSessionToken(token), REFRESH_AFTER_MINUTES);
  if (!session) throw new AppError('UNAUTHENTICATED');
  if (session.needsRefresh) await refreshSession(db, session.sessionId, SESSION_IDLE_HOURS);
  return { sessionId: session.sessionId, userId: session.userId };
}
