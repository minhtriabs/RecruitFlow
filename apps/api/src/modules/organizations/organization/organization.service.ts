import type pg from 'pg';
import { recordAudit } from '../../audit/index.js';
import { createSession, createUserAccount, hashPassword, type UserProfile } from '../../auth/index.js';
import { withTransaction, type Database, type Transaction } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import type { Access } from '../access/access.types.js';
import {
  findOpenSuspension,
  findOrganization,
  insertOrganization,
  insertOwnerMembership,
  isKnownTimezone,
  lockOrganization,
  updateOrganizationFields,
  type OrganizationFields,
} from './organization.repository.js';
import type {
  Organization,
  OrganizationCreateParticipants,
  OrganizationMe,
  RequestMeta,
  SuspensionNotice,
} from './organization.types.js';

export interface RegisterInput {
  displayName: string;
  email: string;
  password: string;
  organizationName: string;
  slug: string;
  timezone: string;
}

export interface RegisterResult {
  token: string;
  user: UserProfile;
  organization: Organization;
}

export interface NewOrganization {
  name: string;
  slug: string;
  timezone: string;
}

// The unique rules whose violation the client can fix, with the field it names.
const DUPLICATE_FIELDS: Record<string, string> = { uq_users_email: 'email', uq_organizations_slug: 'slug' };

/** Called after the transaction has rolled back, so the error has already done its work (TX-04). */
function nameDuplicateField(error: unknown): unknown {
  const { code, constraint } = (error ?? {}) as { code?: unknown; constraint?: unknown };
  const field = code === '23505' && typeof constraint === 'string' ? DUPLICATE_FIELDS[constraint] : undefined;
  return field ? new AppError('DUPLICATE', { fields: { [field]: 'DUPLICATE' }, cause: error }) : error;
}

async function requireKnownTimezone(db: Database, timezone: string): Promise<void> {
  if (!(await isKnownTimezone(db, timezone))) throw new AppError('VALIDATION_FAILED', { fields: { timezone: 'INVALID' } });
}

/** The shared part of OR-01 and OR-02: organization, its Owner, its stages and the audit row, in the caller's transaction. */
async function addOrganization(
  transaction: Transaction,
  participants: OrganizationCreateParticipants,
  input: NewOrganization,
  ownerUserId: string,
  via: 'register' | 'create',
  meta: RequestMeta,
): Promise<Organization> {
  const organization = await insertOrganization(transaction, input);
  await insertOwnerMembership(transaction, organization.id, ownerUserId);
  await participants.provisionDefaultStages(transaction, organization.id);
  await recordAudit(transaction, {
    organizationId: organization.id,
    actorUserId: ownerUserId,
    action: 'organization.created',
    resource: { type: 'organization', id: organization.id },
    metadata: { via, slug: organization.slug },
    ...meta,
  });
  return organization;
}

/** OR-01. A new account, its organization and a session, all or nothing. No trial is started (T3-5). */
export async function registerOrganization(
  pool: pg.Pool, participants: OrganizationCreateParticipants, input: RegisterInput, meta: RequestMeta,
): Promise<RegisterResult> {
  await requireKnownTimezone(pool, input.timezone);
  // Before the transaction: hashing takes time and must not hold a database connection.
  const passwordHash = await hashPassword(input.password);
  try {
    return await withTransaction(pool, async (transaction) => {
      const user = await createUserAccount(transaction, { email: input.email, displayName: input.displayName, passwordHash });
      const organization = await addOrganization(
        transaction, participants, { name: input.organizationName, slug: input.slug, timezone: input.timezone }, user.id, 'register', meta,
      );
      const token = await createSession(transaction, user.id);
      return { token, user, organization };
    });
  } catch (error) {
    throw nameDuplicateField(error);
  }
}

/** OR-02. A signed-in user creates another organization and becomes its Owner. */
export async function createOrganization(
  pool: pg.Pool, participants: OrganizationCreateParticipants, userId: string, input: NewOrganization, meta: RequestMeta,
): Promise<Organization> {
  await requireKnownTimezone(pool, input.timezone);
  try {
    return await withTransaction(pool, (transaction) => addOrganization(transaction, participants, input, userId, 'create', meta));
  } catch (error) {
    throw nameDuplicateField(error);
  }
}

async function readOrganization(db: Database, organizationId: string): Promise<Organization> {
  const organization = await findOrganization(db, organizationId);
  // The membership check has just found it, so a missing row is a fault, not a client error.
  if (!organization) throw new Error('The organization of the membership check was not found');
  return organization;
}

/** OR-03. Role and permissions come from the membership check of this request. */
export async function getOrganizationMe(db: Database, access: Access): Promise<OrganizationMe> {
  return {
    membershipId: access.membershipId,
    role: access.role,
    permissions: [...access.permissions].sort(),
    organization: await readOrganization(db, access.organizationId),
  };
}

/** OR-04. */
export function getOrganization(db: Database, organizationId: string): Promise<Organization> {
  return readOrganization(db, organizationId);
}

/**
 * OR-05. Only `name` and `timezone`. Values equal to the stored ones change nothing and are not audited
 * (contracts/01 §7, U-2 to U-4).
 */
export async function updateOrganization(
  pool: pg.Pool, access: Access, actorUserId: string, input: Partial<OrganizationFields>, meta: RequestMeta,
): Promise<Organization> {
  if (input.timezone !== undefined) await requireKnownTimezone(pool, input.timezone);
  return withTransaction(pool, async (transaction) => {
    const current = await lockOrganization(transaction, access.organizationId);
    if (!current) throw new Error('The organization of the membership check was not found');

    const changes: Partial<OrganizationFields> = {};
    const audited: Record<string, { from: string; to: string }> = {};
    for (const field of ['name', 'timezone'] as const) {
      const value = input[field];
      if (value !== undefined && value !== current[field]) {
        changes[field] = value;
        audited[field] = { from: current[field], to: value };
      }
    }
    if (Object.keys(changes).length === 0) return current;

    const updated = await updateOrganizationFields(transaction, access.organizationId, changes);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId,
      action: 'organization.updated',
      resource: { type: 'organization', id: access.organizationId },
      metadata: { changes: audited },
      ...meta,
    });
    return updated;
  });
}

/**
 * OR-06 (T3-2). The Owner sees the notice while the organization is suspended, otherwise null.
 * Other members learn only that it is suspended, or that the page is not theirs.
 */
export async function getSuspensionNotice(db: Database, access: Access, supportContact: string): Promise<SuspensionNotice | null> {
  const suspended = access.organizationStatus === 'suspended';
  if (access.role !== 'owner') throw new AppError(suspended ? 'ORGANIZATION_SUSPENDED' : 'PERMISSION_DENIED');
  if (!suspended) return null;
  const suspension = await findOpenSuspension(db, access.organizationId);
  return suspension ? { ...suspension, supportContact } : null;
}
