import type { Database } from '../../../shared/database/database.js';

export interface PlanState {
  status: 'trialing' | 'active' | 'grace';
  currentPeriodEnd: Date | null;
  graceEndsAt: Date | null;
  graceUsed: boolean;
  cancellationDue: boolean;
  now: Date;
}

export async function findPlanState(db: Database, organizationId: string): Promise<PlanState | null> {
  const result = await db.query<PlanState>(
    `SELECT s.status, s.current_period_end AS "currentPeriodEnd", s.grace_ends_at AS "graceEndsAt",
            EXISTS (SELECT 1 FROM overdue_extensions e WHERE e.organization_id = s.organization_id) AS "graceUsed",
            EXISTS (SELECT 1 FROM subscription_changes c
                    WHERE c.organization_id = s.organization_id AND c.subscription_id = s.id AND c.status = 'pending'
                      AND c.change_type = 'cancellation' AND c.effective_at <= now()) AS "cancellationDue",
            now() AS now
     FROM subscriptions s
     WHERE s.organization_id = $1 AND s.status IN ('trialing', 'active', 'grace')`,
    [organizationId],
  );
  return result.rows[0] ?? null;
}
