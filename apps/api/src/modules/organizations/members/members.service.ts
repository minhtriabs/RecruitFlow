import type pg from 'pg';
import { recordAudit } from '../../audit/index.js';
import { withTransaction, type Database } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { toPage, type Page, type PageRequest } from '../../../shared/http/paging.js';
import type { Access } from '../access/access.types.js';
import type { RequestMeta } from '../organization/organization.types.js';
import {
  findMember, listMembers as listMemberRows, lockMembers, roleRank, updateMembership, type MemberFilter, type MemberRow,
} from './members.repository.js';
import type { InviteRole, Member, MembershipStatus } from './members.types.js';

function toMember({ membershipId, displayName, email, role, status, joinedAt }: MemberRow): Member {
  return { membershipId, displayName, email, role, status, joinedAt };
}

/** MB-01. */
export async function listMembers(db: Database, access: Access, filter: MemberFilter, page: PageRequest): Promise<Page<Member>> {
  const rows = await listMemberRows(db, access.organizationId, filter, page);
  const result = toPage(rows, page.limit, (row) => ({ createdAt: row.createdAt, id: row.membershipId }));
  return { items: result.items.map(toMember), nextCursor: result.nextCursor };
}

async function readMember(db: Database, organizationId: string, membershipId: string): Promise<Member> {
  const member = await findMember(db, organizationId, membershipId);
  if (!member) throw new Error('A membership changed in this transaction was not found');
  return member;
}

/**
 * MB-02. Rules: never the Owner or oneself, never a removed member (T4-5); only members of a lower rank, and only
 * to a role below one's own rank (T4-6), so only the Owner appoints, demotes, suspends or removes an Admin.
 * Equal values change nothing and are not audited (contracts/01 §7).
 */
export async function updateMember(
  pool: pg.Pool, access: Access, actorUserId: string, targetId: string,
  input: { role?: InviteRole; status?: MembershipStatus }, meta: RequestMeta,
): Promise<Member> {
  return withTransaction(pool, async (transaction) => {
    const locked = await lockMembers(transaction, access.organizationId, [access.membershipId, targetId]);
    const actor = locked.find((m) => m.membershipId === access.membershipId);
    const target = locked.find((m) => m.membershipId === targetId);
    if (!target) throw new AppError('NOT_FOUND');
    // The caller's own row, re-read under lock: a demotion committed a moment ago counts.
    if (!actor || actor.status !== 'active') throw new AppError('PERMISSION_DENIED');
    if (target.membershipId === actor.membershipId || target.role === 'owner' || target.status === 'removed') {
      throw new AppError('INVALID_STATE');
    }
    if (target.rank >= actor.rank) throw new AppError('PERMISSION_DENIED');
    if (input.role !== undefined && (await roleRank(transaction, input.role)) >= actor.rank) {
      throw new AppError('PERMISSION_DENIED');
    }

    const changes: { role?: InviteRole; status?: MembershipStatus } = {};
    const audited: Record<string, { from: string; to: string }> = {};
    if (input.role !== undefined && input.role !== target.role) {
      changes.role = input.role;
      audited.role = { from: target.role, to: input.role };
    }
    if (input.status !== undefined && input.status !== target.status) {
      changes.status = input.status;
      audited.status = { from: target.status, to: input.status };
    }
    if (Object.keys(changes).length === 0) return toMember(target);

    await updateMembership(transaction, target.membershipId, changes);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId,
      action: 'membership.updated',
      resource: { type: 'membership', id: target.membershipId },
      metadata: { changes: audited },
      ...meta,
    });
    return readMember(transaction, access.organizationId, target.membershipId);
  });
}

/**
 * MB-04 (T4-2b). Only to an active Admin. Both rows are locked in ID order; the Owner becomes `admin` first,
 * because the database allows one active Owner only, then the target becomes `owner`.
 */
export async function transferOwnership(
  pool: pg.Pool, access: Access, actorUserId: string, toMembershipId: string, meta: RequestMeta,
): Promise<{ owner: Member; previousOwner: Member }> {
  return withTransaction(pool, async (transaction) => {
    const locked = await lockMembers(transaction, access.organizationId, [access.membershipId, toMembershipId]);
    const owner = locked.find((m) => m.membershipId === access.membershipId);
    const target = locked.find((m) => m.membershipId === toMembershipId);
    if (!target) throw new AppError('NOT_FOUND');
    if (!owner || owner.role !== 'owner' || owner.status !== 'active') throw new AppError('PERMISSION_DENIED');
    if (target.membershipId === owner.membershipId || target.role !== 'admin' || target.status !== 'active') {
      throw new AppError('INVALID_STATE');
    }
    await updateMembership(transaction, owner.membershipId, { role: 'admin' });
    await updateMembership(transaction, target.membershipId, { role: 'owner' });
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId,
      action: 'organization.ownership_transferred',
      resource: { type: 'organization', id: access.organizationId },
      metadata: { fromMembershipId: owner.membershipId, toMembershipId: target.membershipId },
      ...meta,
    });
    return {
      owner: await readMember(transaction, access.organizationId, target.membershipId),
      previousOwner: await readMember(transaction, access.organizationId, owner.membershipId),
    };
  });
}
