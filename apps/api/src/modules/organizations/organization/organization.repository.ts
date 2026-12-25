import type { Database, Transaction } from '../../../shared/database/database.js';
import type { Organization } from './organization.types.js';

const COLUMNS = `id, name, slug, timezone, status, created_at AS "createdAt"`;

export interface OrganizationFields {
  name: string;
  timezone: string;
}

/** A slug that is taken fails with PostgreSQL 23505 on uq_organizations_slug. */
export async function insertOrganization(
  transaction: Transaction, organization: OrganizationFields & { slug: string },
): Promise<Organization> {
  const result = await transaction.query<Organization>(
    `INSERT INTO organizations (name, slug, timezone) VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
    [organization.name, organization.slug, organization.timezone],
  );
  return result.rows[0]!;
}

export async function insertOwnerMembership(transaction: Transaction, organizationId: string, userId: string): Promise<void> {
  await transaction.query(
    `INSERT INTO organization_memberships (organization_id, user_id, role) VALUES ($1, $2, 'owner')`,
    [organizationId, userId],
  );
}

export async function findOrganization(db: Database, organizationId: string): Promise<Organization | null> {
  const result = await db.query<Organization>(`SELECT ${COLUMNS} FROM organizations WHERE id = $1`, [organizationId]);
  return result.rows[0] ?? null;
}

/** Reads the row and keeps it locked until the transaction ends, so two saves are applied one after the other. */
export async function lockOrganization(transaction: Transaction, organizationId: string): Promise<Organization | null> {
  const result = await transaction.query<Organization>(
    `SELECT ${COLUMNS} FROM organizations WHERE id = $1 FOR UPDATE`,
    [organizationId],
  );
  return result.rows[0] ?? null;
}

/** Changes only the given fields; the slug cannot be changed (OR-05). */
export async function updateOrganizationFields(
  transaction: Transaction, organizationId: string, changes: Partial<OrganizationFields>,
): Promise<Organization> {
  const result = await transaction.query<Organization>(
    `UPDATE organizations
     SET name = COALESCE($2, name), timezone = COALESCE($3, timezone), updated_at = now()
     WHERE id = $1
     RETURNING ${COLUMNS}`,
    [organizationId, changes.name ?? null, changes.timezone ?? null],
  );
  return result.rows[0]!;
}

export interface OpenSuspension {
  reasonCode: string;
  message: string;
  suspendedAt: Date;
}

export async function findOpenSuspension(db: Database, organizationId: string): Promise<OpenSuspension | null> {
  const result = await db.query<OpenSuspension>(
    `SELECT reason_code AS "reasonCode", owner_message AS "message", suspended_at AS "suspendedAt"
     FROM organization_suspensions
     WHERE organization_id = $1 AND lifted_at IS NULL`,
    [organizationId],
  );
  return result.rows[0] ?? null;
}

/** PostgreSQL's own list, with exact case; the time zone is later used by PostgreSQL date functions. */
export async function isKnownTimezone(db: Database, timezone: string): Promise<boolean> {
  const result = await db.query<{ known: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = $1) AS known',
    [timezone],
  );
  return result.rows[0]!.known;
}
