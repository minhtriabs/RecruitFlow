import type { Database } from '../../../shared/database/database.js';
import { getUserProfile, type UserProfile } from '../../auth/index.js';
import { findOrganizationLinks, type OrganizationLink } from './me.repository.js';

export interface Me {
  user: UserProfile;
  organizations: OrganizationLink[];
}

/** ID-03. The user's own data only, found by the user ID of the session. */
export async function getMe(db: Database, userId: string): Promise<Me> {
  const user = await getUserProfile(db, userId);
  const organizations = await findOrganizationLinks(db, userId);
  return { user, organizations };
}
