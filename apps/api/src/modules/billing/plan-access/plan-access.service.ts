import type { Database } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { findPlanState, type PlanState } from './plan-access.repository.js';

const FIRST_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Decides by time, not only by the stored status, because the timed job that updates the status may run late.
 * A trial ends without grace. The first overdue period gets 3 days, later ones none (Owner decision, 2026-12-04).
 */
export function hasPlanAccess(state: PlanState | null): boolean {
  if (!state) return false;
  if (state.status === 'grace') return state.graceEndsAt !== null && state.now < state.graceEndsAt;
  if (state.currentPeriodEnd === null) return false;
  if (state.now < state.currentPeriodEnd) return true;
  if (state.status === 'trialing' || state.cancellationDue || state.graceUsed) return false;
  return state.now.getTime() < state.currentPeriodEnd.getTime() + FIRST_GRACE_MS;
}

export async function assertPlanAccess(db: Database, organizationId: string): Promise<void> {
  if (!hasPlanAccess(await findPlanState(db, organizationId))) throw new AppError('SUBSCRIPTION_REQUIRED');
}
