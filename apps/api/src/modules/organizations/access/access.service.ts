import type { Database } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { findAccess } from './access.repository.js';
import type { Access } from './access.types.js';

/**
 * Permissions come from the role only (seed 001). Billing is managed by the Organization Owner alone;
 * Admins never receive billing permissions (T4-2a, Project Owner, 2026-12-15).
 */
export async function resolveAccess(db: Database, organizationSlug: string, userId: string): Promise<Access> {
  const row = await findAccess(db, organizationSlug, userId);
  // The same answer for "does not exist" and "not a member", so that outsiders cannot discover organizations.
  if (!row) throw new AppError('NOT_FOUND');
  const { permissions, ...access } = row;
  return { ...access, permissions: new Set(permissions) };
}
