import type { Database } from '../../../shared/database/database.js';

export interface SessionRow {
  sessionId: string;
  userId: string;
  needsRefresh: boolean;
}

export async function findActiveSession(db: Database, tokenHash: Buffer, refreshAfterMinutes: number): Promise<SessionRow | null> {
  const result = await db.query<SessionRow>(
    `SELECT s.id AS "sessionId", s.user_id AS "userId",
            s.last_seen_at < now() - make_interval(mins => $2) AS "needsRefresh"
     FROM user_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.revoked_at IS NULL
       AND s.idle_expires_at > now() AND s.absolute_expires_at > now()
       AND u.status = 'active'`,
    [tokenHash, refreshAfterMinutes],
  );
  return result.rows[0] ?? null;
}

export async function insertSession(
  db: Database, userId: string, tokenHash: Buffer, idleHours: number, maxDays: number,
): Promise<void> {
  await db.query(
    `INSERT INTO user_sessions (user_id, token_hash, idle_expires_at, absolute_expires_at)
     VALUES ($1, $2, now() + make_interval(hours => $3), now() + make_interval(days => $4))`,
    [userId, tokenHash, idleHours, maxDays],
  );
}

export async function revokeSessionByTokenHash(db: Database, tokenHash: Buffer): Promise<void> {
  await db.query('UPDATE user_sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL', [tokenHash]);
}

/** Extends the idle limit, never past the absolute limit. */
export async function refreshSession(db: Database, sessionId: string, idleHours: number): Promise<void> {
  await db.query(
    `UPDATE user_sessions
     SET last_seen_at = now(), idle_expires_at = LEAST(now() + make_interval(hours => $2), absolute_expires_at)
     WHERE id = $1 AND revoked_at IS NULL`,
    [sessionId, idleHours],
  );
}
