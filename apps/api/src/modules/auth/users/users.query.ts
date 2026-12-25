import type { Database } from '../../../shared/database/database.js';
import { findUserIdByEmail, findUserProfileById } from './users.repository.js';
import type { UserProfile } from './users.types.js';

/** For other modules, after the session check has confirmed that the user exists and is active. */
export async function getUserProfile(db: Database, userId: string): Promise<UserProfile> {
  const profile = await findUserProfileById(db, userId);
  if (!profile) throw new Error('The signed-in user was not found');
  return profile;
}

/** The account ID of an email (trimmed, lower case), or null. Used by invitations (IV-04, IV-05). */
export function findAccountIdByEmail(db: Database, email: string): Promise<string | null> {
  return findUserIdByEmail(db, email);
}
