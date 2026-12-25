import type { Database } from '../../../shared/database/database.js';
import type { Role } from './access.types.js';

export interface AccessRow {
  organizationId: string;
  organizationSlug: string;
  organizationStatus: 'active' | 'suspended';
  membershipId: string;
  role: Role;
  rank: number;
  permissions: string[];
}

/** One query answers: which organization, is the user an active member, and what may this member do. */
export async function findAccess(db: Database, organizationSlug: string, userId: string): Promise<AccessRow | null> {
  const result = await db.query<AccessRow>(
    `SELECT o.id AS "organizationId", o.slug AS "organizationSlug", o.status AS "organizationStatus",
            m.id AS "membershipId", m.role, r.rank,
            ARRAY(SELECT rp.permission_key::text FROM role_permissions rp WHERE rp.role = m.role) AS permissions
     FROM organizations o
     JOIN organization_memberships m ON m.organization_id = o.id AND m.user_id = $2 AND m.status = 'active'
     JOIN organization_roles r ON r.role = m.role
     WHERE o.slug = $1 AND o.status <> 'terminated'`,
    [organizationSlug, userId],
  );
  return result.rows[0] ?? null;
}
