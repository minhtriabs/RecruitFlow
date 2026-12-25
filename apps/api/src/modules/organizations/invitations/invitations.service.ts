import { createHash, randomBytes } from 'node:crypto';
import type pg from 'pg';
import { recordAudit } from '../../audit/index.js';
import {
  createSession, createUserAccount, findAccountIdByEmail, hashPassword, markEmailVerified,
} from '../../auth/index.js';
import { withTransaction, type Database, type Transaction } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { logError } from '../../../shared/logger.js';
import { toPage, type Page, type PageRequest } from '../../../shared/http/paging.js';
import type { Access } from '../access/access.types.js';
import type { InviteRole } from '../members/members.types.js';
import type { OrganizationLink } from '../me/me.repository.js';
import { lockOrganization } from '../organization/organization.repository.js';
import type { RequestMeta } from '../organization/organization.types.js';
import {
  countSeats, declinePending, expireOverdue, findByTokenHash, findEmailConflict, findInvitation, findMembership,
  insertInvitation, insertMembership, listInvitations as listInvitationRows, markAccepted, reactivateMembership,
  revokePending,
} from './invitations.repository.js';
import type { Invitation, InvitationMailer, InvitationParticipants, InvitationStatus } from './invitations.types.js';

const VALID_DAYS = 7;
const DISPLAY_NAME_MAX = 150;

function tokenHash(token: string): Buffer {
  return createHash('sha256').update(token).digest();
}

/** Checks `members.max` for one more seat; the organization row must already be locked (T4-4). */
async function assertSeatAvailable(
  transaction: Transaction, participants: InvitationParticipants, organizationId: string, seatsNeeded: number,
): Promise<{ planActive: boolean }> {
  const capacity = await participants.getMemberCapacity(transaction, organizationId);
  if (capacity.memberLimit !== null && (await countSeats(transaction, organizationId)) + seatsNeeded > capacity.memberLimit) {
    throw new AppError('ENTITLEMENT_REQUIRED');
  }
  return { planActive: capacity.planActive };
}

/** IV-01. */
export async function listInvitations(
  db: Database, access: Access, status: InvitationStatus | undefined, page: PageRequest,
): Promise<Page<Invitation>> {
  const rows = await listInvitationRows(db, access.organizationId, status, page);
  return toPage(rows, page.limit, (row) => ({ createdAt: row.createdAt, id: row.id }));
}

/**
 * IV-02. Only the Owner invites an Admin (Q-10, checked by the controller). Seats are counted after locking the
 * organization, so two invitations at once cannot both pass the limit. The email is sent after COMMIT (TX-05);
 * a failed send leaves the invitation in place (EXT-01).
 */
export async function createInvitation(
  pool: pg.Pool, participants: InvitationParticipants, mailer: InvitationMailer, acceptUrl: string,
  access: Access, actorUserId: string, input: { email: string; role: InviteRole }, meta: RequestMeta,
): Promise<Invitation> {
  const token = randomBytes(32).toString('base64url');
  const { invitation, organizationName } = await withTransaction(pool, async (transaction) => {
    const organization = await lockOrganization(transaction, access.organizationId);
    if (!organization) throw new Error('The organization of the membership check was not found');
    await expireOverdue(transaction, access.organizationId);
    if (await findEmailConflict(transaction, access.organizationId, input.email)) {
      throw new AppError('DUPLICATE', { fields: { email: 'DUPLICATE' } });
    }
    await assertSeatAvailable(transaction, participants, access.organizationId, 1);
    const id = await insertInvitation(transaction, {
      organizationId: access.organizationId, email: input.email, role: input.role, tokenHash: tokenHash(token),
      invitedBy: access.membershipId, validDays: VALID_DAYS,
    });
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId,
      action: 'invitation.created',
      resource: { type: 'invitation', id },
      metadata: { email: input.email, role: input.role },
      ...meta,
    });
    return { invitation: (await findInvitation(transaction, access.organizationId, id))!, organizationName: organization.name };
  });

  try {
    await mailer.sendInvitation({
      to: invitation.email, organizationName, inviterName: invitation.invitedBy.displayName, role: invitation.role,
      link: `${acceptUrl}#token=${token}`, expiresAt: invitation.expiresAt,
    });
  } catch (error) {
    logError('invitation_mail_failed', error, { requestId: meta.requestId });
  }
  return invitation;
}

/** IV-03. Pending invitations only. */
export async function revokeInvitation(
  pool: pg.Pool, access: Access, actorUserId: string, invitationId: string, meta: RequestMeta,
): Promise<Invitation> {
  return withTransaction(pool, async (transaction) => {
    if (!(await findInvitation(transaction, access.organizationId, invitationId))) throw new AppError('NOT_FOUND');
    if (!(await revokePending(transaction, access.organizationId, invitationId))) throw new AppError('INVALID_STATE');
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId,
      action: 'invitation.revoked',
      resource: { type: 'invitation', id: invitationId },
      ...meta,
    });
    return (await findInvitation(transaction, access.organizationId, invitationId))!;
  });
}

/** A usable invitation of an active organization, or 410 (T4-8: suspended or terminated organizations too). */
async function usableInvitation(db: Database, token: string, lock = false) {
  const invitation = await findByTokenHash(db, tokenHash(token), lock);
  if (!invitation || !invitation.usable || invitation.organizationStatus !== 'active') {
    throw new AppError('INVITATION_UNAVAILABLE');
  }
  return invitation;
}

export interface InvitationLookup {
  organizationName: string;
  inviterName: string;
  email: string;
  role: InviteRole;
  expiresAt: Date;
  accountExists: boolean;
}

/** IV-04. */
export async function lookupInvitation(db: Database, token: string): Promise<InvitationLookup> {
  const invitation = await usableInvitation(db, token);
  return {
    organizationName: invitation.organizationName,
    inviterName: invitation.inviterName,
    email: invitation.email,
    role: invitation.role,
    expiresAt: invitation.expiresAt,
    accountExists: (await findAccountIdByEmail(db, invitation.email)) !== null,
  };
}

export interface AcceptInput {
  token: string;
  password?: string | undefined;
  displayName?: string | undefined;
}

export interface AcceptResult {
  organization: OrganizationLink;
  /** Set only when a new account was created; it is signed in at once (T4-15). */
  sessionToken: string | undefined;
}

/** The display name of a new account: the given one, or the invited email (T4-14). */
function defaultDisplayName(email: string): string {
  return email.length <= DISPLAY_NAME_MAX ? email : email.slice(0, email.indexOf('@')).slice(0, DISPLAY_NAME_MAX);
}

/**
 * IV-05. Locks the invitation and the organization; checks again that a plan is in force and a seat is free
 * (T4-4). An existing account must be signed in with the invited email (T4-16); a new one is created and signed in
 * (T4-15). A removed member's row is reactivated. Accepting verifies the email (T4-17).
 */
export async function acceptInvitation(
  pool: pg.Pool, participants: InvitationParticipants, callerUserId: string | undefined, input: AcceptInput, meta: RequestMeta,
): Promise<AcceptResult> {
  // Before the transaction: hashing takes time and must not hold a connection.
  const passwordHash = input.password === undefined ? undefined : await hashPassword(input.password);
  return withTransaction(pool, async (transaction) => {
    const invitation = await usableInvitation(transaction, input.token, true);
    await lockOrganization(transaction, invitation.organizationId);
    // The invitation being accepted already holds a seat, so no extra seat is needed (0).
    const { planActive } = await assertSeatAvailable(transaction, participants, invitation.organizationId, 0);
    if (!planActive) throw new AppError('SUBSCRIPTION_REQUIRED');

    let userId = await findAccountIdByEmail(transaction, invitation.email);
    let sessionToken: string | undefined;
    if (userId !== null) {
      if (callerUserId === undefined) throw new AppError('UNAUTHENTICATED');
      if (callerUserId !== userId) throw new AppError('PERMISSION_DENIED');
    } else {
      if (passwordHash === undefined) throw new AppError('VALIDATION_FAILED', { fields: { password: 'REQUIRED' } });
      const user = await createUserAccount(transaction, {
        email: invitation.email, displayName: input.displayName ?? defaultDisplayName(invitation.email), passwordHash,
      });
      userId = user.id;
      sessionToken = await createSession(transaction, userId);
    }

    const existing = await findMembership(transaction, invitation.organizationId, userId);
    let membershipId: string;
    if (!existing) {
      membershipId = await insertMembership(transaction, invitation.organizationId, userId, invitation.role);
    } else if (existing.status === 'removed') {
      membershipId = existing.id;
      await reactivateMembership(transaction, membershipId, invitation.role);
    } else {
      // Already a member (it became one after the invitation was sent).
      throw new AppError('INVALID_STATE');
    }
    await markAccepted(transaction, invitation.id, userId);
    await markEmailVerified(transaction, userId);
    await recordAudit(transaction, {
      organizationId: invitation.organizationId,
      actorUserId: userId,
      action: 'invitation.accepted',
      resource: { type: 'invitation', id: invitation.id },
      metadata: { membershipId, role: invitation.role, newAccount: sessionToken !== undefined },
      ...meta,
    });
    return {
      organization: { slug: invitation.organizationSlug, name: invitation.organizationName, role: invitation.role, status: 'active' },
      sessionToken,
    };
  });
}

/** IV-06. */
export async function declineInvitation(db: Database, token: string): Promise<void> {
  if (!(await declinePending(db, tokenHash(token)))) throw new AppError('INVITATION_UNAVAILABLE');
}
