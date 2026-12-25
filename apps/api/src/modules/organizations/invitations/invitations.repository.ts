import type { Database, Transaction } from '../../../shared/database/database.js';
import type { PageRequest } from '../../../shared/http/paging.js';
import type { InviteRole } from '../members/members.types.js';
import type { Invitation, InvitationStatus } from './invitations.types.js';

// A pending invitation past its expiry is shown as `expired` (IV-01), whatever the stored value.
const INVITATION_COLUMNS = `i.id, i.email, i.role,
  CASE WHEN i.status = 'pending' AND i.expires_at <= now() THEN 'expired' ELSE i.status END AS status,
  json_build_object('membershipId', i.invited_by_membership_id, 'displayName', u.display_name) AS "invitedBy",
  i.expires_at AS "expiresAt", i.created_at AS "createdAt"`;
const INVITER_JOIN = `JOIN organization_memberships im ON im.id = i.invited_by_membership_id
  JOIN users u ON u.id = im.user_id`;

export async function listInvitations(
  db: Database, organizationId: string, status: InvitationStatus | undefined, page: PageRequest,
): Promise<Invitation[]> {
  const result = await db.query<Invitation>(
    `SELECT * FROM (
       SELECT ${INVITATION_COLUMNS} FROM invitations i ${INVITER_JOIN} WHERE i.organization_id = $1
     ) x
     WHERE ($2::text IS NULL OR x.status = $2::text)
       AND ($3::timestamptz IS NULL OR (date_trunc('milliseconds', x."createdAt"), x.id) > ($3::timestamptz, $4::uuid))
     ORDER BY date_trunc('milliseconds', x."createdAt"), x.id
     LIMIT $5`,
    [organizationId, status ?? null, page.after?.createdAt ?? null, page.after?.id ?? null, page.limit + 1],
  );
  return result.rows;
}

export async function findInvitation(db: Database, organizationId: string, invitationId: string): Promise<Invitation | null> {
  const result = await db.query<Invitation>(
    `SELECT ${INVITATION_COLUMNS} FROM invitations i ${INVITER_JOIN} WHERE i.organization_id = $1 AND i.id = $2`,
    [organizationId, invitationId],
  );
  return result.rows[0] ?? null;
}

/** Pending invitations past their expiry become `expired`, so that the unique rule allows inviting again (IV-02). */
export async function expireOverdue(transaction: Transaction, organizationId: string): Promise<void> {
  await transaction.query(
    `UPDATE invitations SET status = 'expired', updated_at = now()
     WHERE organization_id = $1 AND status = 'pending' AND expires_at <= now()`,
    [organizationId],
  );
}

/** Whether this email is already an active or suspended member, or has a pending invitation (IV-02). */
export async function findEmailConflict(transaction: Transaction, organizationId: string, email: string): Promise<boolean> {
  const result = await transaction.query<{ conflict: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM organization_memberships m JOIN users u ON u.id = m.user_id
       WHERE m.organization_id = $1 AND u.email = $2 AND m.status IN ('active', 'suspended')
     ) OR EXISTS (
       SELECT 1 FROM invitations WHERE organization_id = $1 AND email = $2 AND status = 'pending' AND expires_at > now()
     ) AS conflict`,
    [organizationId, email],
  );
  return result.rows[0]!.conflict;
}

/** Seats of `members.max` (T4-4): active and suspended members, Owner included, plus pending unexpired invitations. */
export async function countSeats(transaction: Transaction, organizationId: string): Promise<number> {
  const result = await transaction.query<{ seats: number }>(
    `SELECT (SELECT count(*) FROM organization_memberships WHERE organization_id = $1 AND status IN ('active', 'suspended'))
          + (SELECT count(*) FROM invitations WHERE organization_id = $1 AND status = 'pending' AND expires_at > now())
            AS seats`,
    [organizationId],
  );
  return Number(result.rows[0]!.seats);
}

export async function insertInvitation(
  transaction: Transaction,
  row: { organizationId: string; email: string; role: InviteRole; tokenHash: Buffer; invitedBy: string; validDays: number },
): Promise<string> {
  const result = await transaction.query<{ id: string }>(
    `INSERT INTO invitations (organization_id, email, role, token_hash, invited_by_membership_id, expires_at)
     VALUES ($1, $2, $3, $4, $5, now() + make_interval(days => $6))
     RETURNING id`,
    [row.organizationId, row.email, row.role, row.tokenHash, row.invitedBy, row.validDays],
  );
  return result.rows[0]!.id;
}

/** IV-03: only a pending, unexpired invitation is revoked; returns whether one was. */
export async function revokePending(transaction: Transaction, organizationId: string, invitationId: string): Promise<boolean> {
  const result = await transaction.query(
    `UPDATE invitations SET status = 'revoked', revoked_at = now(), updated_at = now()
     WHERE organization_id = $1 AND id = $2 AND status = 'pending' AND expires_at > now()`,
    [organizationId, invitationId],
  );
  return (result.rowCount ?? 0) === 1;
}

export interface InvitationByToken {
  id: string;
  organizationId: string;
  organizationSlug: string;
  organizationName: string;
  organizationStatus: 'active' | 'suspended' | 'terminated';
  email: string;
  role: InviteRole;
  usable: boolean;
  expiresAt: Date;
  inviterName: string;
}

/** IV-04 / IV-05. `lock` takes the invitation row lock for IV-05. `usable`: pending and not expired. */
export async function findByTokenHash(db: Database, tokenHash: Buffer, lock = false): Promise<InvitationByToken | null> {
  const result = await db.query<InvitationByToken>(
    `SELECT i.id, i.organization_id AS "organizationId", o.slug AS "organizationSlug", o.name AS "organizationName",
            o.status AS "organizationStatus", i.email, i.role,
            (i.status = 'pending' AND i.expires_at > now()) AS usable,
            i.expires_at AS "expiresAt", u.display_name AS "inviterName"
     FROM invitations i
     JOIN organizations o ON o.id = i.organization_id
     ${INVITER_JOIN}
     WHERE i.token_hash = $1
     ${lock ? 'FOR UPDATE OF i' : ''}`,
    [tokenHash],
  );
  return result.rows[0] ?? null;
}

export async function markAccepted(transaction: Transaction, invitationId: string, userId: string): Promise<void> {
  await transaction.query(
    `UPDATE invitations SET status = 'accepted', accepted_at = now(), accepted_by_user_id = $2, updated_at = now() WHERE id = $1`,
    [invitationId, userId],
  );
}

/** IV-06: returns whether a pending, unexpired invitation was declined. */
export async function declinePending(db: Database, tokenHash: Buffer): Promise<boolean> {
  const result = await db.query(
    `UPDATE invitations SET status = 'declined', declined_at = now(), updated_at = now()
     WHERE token_hash = $1 AND status = 'pending' AND expires_at > now()`,
    [tokenHash],
  );
  return (result.rowCount ?? 0) === 1;
}

export interface MembershipRef {
  id: string;
  status: 'active' | 'suspended' | 'removed';
}

export async function findMembership(transaction: Transaction, organizationId: string, userId: string): Promise<MembershipRef | null> {
  const result = await transaction.query<MembershipRef>(
    'SELECT id, status FROM organization_memberships WHERE organization_id = $1 AND user_id = $2 FOR UPDATE',
    [organizationId, userId],
  );
  return result.rows[0] ?? null;
}

export async function insertMembership(transaction: Transaction, organizationId: string, userId: string, role: InviteRole): Promise<string> {
  const result = await transaction.query<{ id: string }>(
    'INSERT INTO organization_memberships (organization_id, user_id, role) VALUES ($1, $2, $3) RETURNING id',
    [organizationId, userId, role],
  );
  return result.rows[0]!.id;
}

/** A removed member's row comes back with the invited role (one row per user and organization). */
export async function reactivateMembership(transaction: Transaction, membershipId: string, role: InviteRole): Promise<void> {
  await transaction.query(
    `UPDATE organization_memberships
     SET role = $2, status = 'active', removed_at = NULL, joined_at = now(), updated_at = now()
     WHERE id = $1`,
    [membershipId, role],
  );
}
