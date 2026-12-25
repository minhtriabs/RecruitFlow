import type { Database } from '../../../shared/database/database.js';
import { findPlanState } from './plan-access.repository.js';
import { hasPlanAccess } from './plan-access.service.js';

export interface MemberCapacity {
  /** A trial or plan is in force now (the same rule as zone C3, S4-4). */
  planActive: boolean;
  /** `members.max` of the current subscription; null means no limit. */
  memberLimit: number | null;
}

/**
 * For `organizations` (IV-02, IV-05), passed in by app.ts (T4-3, ARCHITECTURE §2). Reads billing's own tables:
 * the entitlement snapshot of the current subscription, or the plan's value when no snapshot was taken.
 * Call it inside the caller's transaction, after the organization row is locked.
 */
export async function getMemberCapacity(db: Database, organizationId: string): Promise<MemberCapacity> {
  const planActive = hasPlanAccess(await findPlanState(db, organizationId));
  return { planActive, memberLimit: await readEntitlementMax(db, organizationId, 'members.max') };
}

/**
 * For `recruitment` (JB-02, JB-05; T5-1, T5-1a): `jobs.open.max` of the current subscription; null means no limit.
 * Imported through billing's index.ts, which the module direction allows. Call it inside the caller's transaction,
 * after the organization row is locked.
 */
export async function getOpenJobLimit(db: Database, organizationId: string): Promise<number | null> {
  return readEntitlementMax(db, organizationId, 'jobs.open.max');
}

/**
 * For `recruitment` (CF-01; T6-9): `candidate_files.storage_mb` of the current subscription, in MB; null means no
 * limit. Imported through billing's index.ts (direct import, as T5-1a). Call it inside the caller's transaction,
 * after the organization row is locked.
 */
export async function getFileStorageLimit(db: Database, organizationId: string): Promise<number | null> {
  return readEntitlementMax(db, organizationId, 'candidate_files.storage_mb');
}

/** `{"max": n}` of one entitlement: the snapshot of the current subscription, or the plan's value when no snapshot was taken. */
async function readEntitlementMax(db: Database, organizationId: string, key: string): Promise<number | null> {
  const result = await db.query<{ limit: number | null; found: boolean }>(
    `SELECT COALESCE(se.entitlement_value, pe.entitlement_value)->'max' AS limit,
            (se.id IS NOT NULL OR pe.id IS NOT NULL) AS found
     FROM subscriptions s
     LEFT JOIN subscription_entitlements se
       ON se.subscription_id = s.id AND se.entitlement_key = $2
     LEFT JOIN plan_entitlements pe
       ON pe.plan_id = s.plan_id AND pe.entitlement_key = $2
     WHERE s.organization_id = $1 AND s.status IN ('trialing', 'pending_payment', 'active', 'past_due', 'grace')`,
    [organizationId, key],
  );
  const row = result.rows[0];
  // jsonb null comes back as null; a number as a number.
  return row?.found && typeof row.limit === 'number' ? row.limit : null;
}
