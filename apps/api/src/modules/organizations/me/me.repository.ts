import type { Database } from '../../../shared/database/database.js';
import type { Role } from '../access/access.types.js';

export interface OrganizationLink {
  slug: string;
  name: string;
  role: Role;
  status: 'active' | 'suspended';
}

/** Organizations where the user is an active member. Terminated organizations are left out. */
export async function findOrganizationLinks(db: Database, userId: string): Promise<OrganizationLink[]> {
  const result = await db.query<OrganizationLink>(
    `SELECT o.slug, o.name, m.role, o.status
     FROM organization_memberships m
     JOIN organizations o ON o.id = m.organization_id
     WHERE m.user_id = $1 AND m.status = 'active' AND o.status IN ('active', 'suspended')
     ORDER BY o.name, o.slug`,
    [userId],
  );
  return result.rows;
}
