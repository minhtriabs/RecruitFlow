import type { Database, Transaction } from '../../../shared/database/database.js';
import type { PageRequest } from '../../../shared/http/paging.js';
import type { Role } from '../access/access.types.js';
import type { Member, MembershipStatus } from './members.types.js';

// users is read for name and email only (READ-01).
const MEMBER_COLUMNS = `m.id AS "membershipId", u.display_name AS "displayName", u.email, m.role, m.status,
  m.joined_at AS "joinedAt"`;

export interface MemberRow extends Member {
  rank: number;
  createdAt: Date;
}

export interface MemberFilter {
  status?: MembershipStatus | undefined;
  role?: Role | undefined;
  q?: string | undefined;
}

function likePattern(text: string): string {
  // Escape LIKE wildcards so that a search for "a_b" matches only that text.
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export async function listMembers(db: Database, organizationId: string, filter: MemberFilter, page: PageRequest): Promise<MemberRow[]> {
  const result = await db.query<MemberRow>(
    `SELECT ${MEMBER_COLUMNS}, r.rank, m.created_at AS "createdAt"
     FROM organization_memberships m
     JOIN users u ON u.id = m.user_id
     JOIN organization_roles r ON r.role = m.role
     WHERE m.organization_id = $1
       AND (CASE WHEN $2::text IS NULL THEN m.status IN ('active', 'suspended') ELSE m.status = $2::text END)
       AND ($3::text IS NULL OR m.role = $3::text)
       AND ($4::text IS NULL OR u.display_name ILIKE $4::text OR u.email ILIKE $4::text)
       AND ($5::timestamptz IS NULL OR (date_trunc('milliseconds', m.created_at), m.id) > ($5::timestamptz, $6::uuid))
     ORDER BY date_trunc('milliseconds', m.created_at), m.id
     LIMIT $7`,
    [organizationId, filter.status ?? null, filter.role ?? null, filter.q ? likePattern(filter.q) : null,
      page.after?.createdAt ?? null, page.after?.id ?? null, page.limit + 1],
  );
  return result.rows;
}

/** Locks the given memberships of one organization in ID order, so that two operations never deadlock (contract 08). */
export async function lockMembers(transaction: Transaction, organizationId: string, membershipIds: string[]): Promise<MemberRow[]> {
  const result = await transaction.query<MemberRow>(
    `SELECT ${MEMBER_COLUMNS}, r.rank, m.created_at AS "createdAt"
     FROM organization_memberships m
     JOIN users u ON u.id = m.user_id
     JOIN organization_roles r ON r.role = m.role
     WHERE m.organization_id = $1 AND m.id = ANY($2::uuid[])
     ORDER BY m.id
     FOR UPDATE OF m`,
    [organizationId, membershipIds],
  );
  return result.rows;
}

export async function roleRank(db: Database, role: Role): Promise<number> {
  const result = await db.query<{ rank: number }>('SELECT rank FROM organization_roles WHERE role = $1', [role]);
  return result.rows[0]!.rank;
}

export async function updateMembership(
  transaction: Transaction, membershipId: string, changes: { role?: Role; status?: MembershipStatus },
): Promise<void> {
  await transaction.query(
    `UPDATE organization_memberships
     SET role = COALESCE($2::text, role),
         status = COALESCE($3::text, status),
         removed_at = CASE WHEN $3::text IS NULL THEN removed_at WHEN $3::text = 'removed' THEN now() ELSE NULL END,
         updated_at = now()
     WHERE id = $1`,
    [membershipId, changes.role ?? null, changes.status ?? null],
  );
}

export async function findMember(db: Database, organizationId: string, membershipId: string): Promise<Member | null> {
  const result = await db.query<Member>(
    `SELECT ${MEMBER_COLUMNS} FROM organization_memberships m JOIN users u ON u.id = m.user_id
     WHERE m.organization_id = $1 AND m.id = $2`,
    [organizationId, membershipId],
  );
  return result.rows[0] ?? null;
}

export async function findMemberSummaries(
  db: Database, organizationId: string, membershipIds: string[],
): Promise<{ membershipId: string; displayName: string; status: MembershipStatus }[]> {
  if (membershipIds.length === 0) return [];
  const result = await db.query<{ membershipId: string; displayName: string; status: MembershipStatus }>(
    `SELECT m.id AS "membershipId", u.display_name AS "displayName", m.status
     FROM organization_memberships m JOIN users u ON u.id = m.user_id
     WHERE m.organization_id = $1 AND m.id = ANY($2::uuid[])`,
    [organizationId, membershipIds],
  );
  return result.rows;
}
