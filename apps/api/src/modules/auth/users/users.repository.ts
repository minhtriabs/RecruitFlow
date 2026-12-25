import type { Database } from '../../../shared/database/database.js';
import type { UserProfile } from './users.types.js';

/** Only for the sign-in check inside `auth`; never leaves the module. */
export interface UserCredentials extends UserProfile {
  passwordHash: string;
  status: 'active' | 'suspended';
}

const PROFILE_COLUMNS = `id, email, email_verified_at IS NOT NULL AS "emailVerified", display_name AS "displayName"`;

/** The email must already be trimmed and in lower case, as the database stores it. */
export async function findUserCredentialsByEmail(db: Database, email: string): Promise<UserCredentials | null> {
  const result = await db.query<UserCredentials>(
    `SELECT ${PROFILE_COLUMNS}, password_hash AS "passwordHash", status FROM users WHERE email = $1`,
    [email],
  );
  return result.rows[0] ?? null;
}

export async function insertUser(
  db: Database, user: { email: string; displayName: string; passwordHash: string },
): Promise<UserProfile> {
  const result = await db.query<UserProfile>(
    `INSERT INTO users (email, display_name, password_hash) VALUES ($1, $2, $3) RETURNING ${PROFILE_COLUMNS}`,
    [user.email, user.displayName, user.passwordHash],
  );
  return result.rows[0]!;
}

export async function findUserProfileById(db: Database, userId: string): Promise<UserProfile | null> {
  const result = await db.query<UserProfile>(`SELECT ${PROFILE_COLUMNS} FROM users WHERE id = $1`, [userId]);
  return result.rows[0] ?? null;
}

export async function setEmailVerified(db: Database, userId: string): Promise<void> {
  await db.query('UPDATE users SET email_verified_at = now(), updated_at = now() WHERE id = $1 AND email_verified_at IS NULL', [userId]);
}

/** For the invitation flow: whether an account exists for this email, and its ID. */
export async function findUserIdByEmail(db: Database, email: string): Promise<string | null> {
  const result = await db.query<{ id: string }>('SELECT id FROM users WHERE email = $1', [email]);
  return result.rows[0]?.id ?? null;
}
