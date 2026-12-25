import type { Database } from '../../../shared/database/database.js';
import { applicationInScope, scopeParams } from '../candidates/candidates.repository.js';
import type { CandidateScope } from '../candidates/candidates.types.js';
import { scopeCondition as jobInScope } from '../jobs/jobs.repository.js';
import type { StageType } from '../pipeline-stages/pipeline-stages.types.js';

/** DB-01 (T7-11): jobs with status `open` inside the job scope (T5-2). */
export async function countOpenJobs(db: Database, organizationId: string, scope: CandidateScope): Promise<number> {
  const result = await db.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM jobs j WHERE j.organization_id = $1 AND j.status = 'open' AND ${jobInScope(2, 3)}`,
    [organizationId, ...scopeParams(scope)],
  );
  return result.rows[0]!.count;
}

/** DB-01: every enabled stage of type `active`, in position order, with its active applications in scope; zeros kept. */
export async function countActiveByStage(
  db: Database, organizationId: string, scope: CandidateScope,
): Promise<{ stage: { id: string; name: string; stageType: StageType }; count: number }[]> {
  const result = await db.query<{ id: string; name: string; stageType: StageType; count: number }>(
    `SELECT s.id, s.name, s.stage_type AS "stageType",
       (SELECT count(*)::int FROM applications a
        WHERE a.organization_id = s.organization_id AND a.stage_id = s.id AND a.status = 'active' AND ${applicationInScope(2, 3)}) AS count
     FROM pipeline_stages s
     WHERE s.organization_id = $1 AND s.stage_type = 'active' AND s.is_active
     ORDER BY s.position`,
    [organizationId, ...scopeParams(scope)],
  );
  return result.rows.map(({ count, ...stage }) => ({ stage, count }));
}

/**
 * DB-01 (T7-6, T7-11): the next 10 scheduled interviews from now, of active applications only, inside the interview
 * scope of contract 02 §3: the whole organization; for a Hiring Manager interviews of assigned jobs or where the
 * manager takes part; for an Interviewer only interviews the member takes part in (READ-03).
 */
export async function listUpcomingInterviews(
  db: Database, organizationId: string, scope: CandidateScope,
): Promise<{ id: string; scheduledStart: Date; candidateName: string; jobTitle: string }[]> {
  const result = await db.query<{ id: string; scheduledStart: Date; candidateName: string; jobTitle: string }>(
    `SELECT i.id, i.scheduled_start AS "scheduledStart", c.full_name AS "candidateName", j.title AS "jobTitle"
     FROM interviews i
     JOIN applications a ON a.organization_id = i.organization_id AND a.id = i.application_id AND a.status = 'active'
     JOIN candidates c ON c.organization_id = a.organization_id AND c.id = a.candidate_id
     JOIN jobs j ON j.organization_id = a.organization_id AND j.id = a.job_id
     WHERE i.organization_id = $1 AND i.status = 'scheduled' AND i.scheduled_start >= now()
       AND ($2::text = 'all'
         OR ($2::text = 'assigned' AND EXISTS (
           SELECT 1 FROM job_assignments ja
           WHERE ja.organization_id = a.organization_id AND ja.job_id = a.job_id AND ja.membership_id = $3::uuid AND ja.revoked_at IS NULL))
         OR ($2::text IN ('assigned', 'interviews') AND EXISTS (
           SELECT 1 FROM interview_participants ip
           WHERE ip.organization_id = i.organization_id AND ip.interview_id = i.id AND ip.membership_id = $3::uuid AND ip.revoked_at IS NULL)))
     ORDER BY i.scheduled_start, i.id
     LIMIT 10`,
    [organizationId, ...scopeParams(scope)],
  );
  return result.rows;
}
