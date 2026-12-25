import type { Database, Transaction } from '../../../shared/database/database.js';
import type { PageRequest } from '../../../shared/http/paging.js';
import type { JobInput, JobScope, JobStatus } from './jobs.types.js';

const JOB_COLUMNS = `j.id, j.title, j.employment_type AS "employmentType", j.workplace_type AS "workplaceType", j.location,
  j.headcount, j.salary_min AS "salaryMin", j.salary_max AS "salaryMax", j.description,
  j.salary_currency AS "salaryCurrency", j.status, j.opened_at AS "openedAt", j.closed_at AS "closedAt",
  j.cancelled_at AS "cancelledAt", j.version, j.created_at AS "createdAt", j.updated_at AS "updatedAt"`;

/** A `jobs` row without assignees. */
export interface JobRow extends JobInput {
  id: string;
  salaryCurrency: 'VND';
  status: JobStatus;
  openedAt: Date | null;
  closedAt: Date | null;
  cancelledAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface JobListRow extends JobRow {
  activeByStage: { stageId: string; count: number }[];
  hiredCount: number;
}

export interface JobFilter {
  q?: string | undefined;
  status?: JobStatus | undefined;
  workplaceType?: JobInput['workplaceType'] | undefined;
  assignedTo?: string | undefined;
}

/**
 * The scope rule as SQL on `j` (T5-2). $SCOPE_KIND and $SCOPE_MEMBER are the parameter numbers.
 * Interviewer scope reads interviews and interview_participants (READ-03).
 */
export function scopeCondition(kind: number, member: number): string {
  return `($${kind}::text = 'all'
    OR ($${kind}::text = 'assigned' AND EXISTS (
      SELECT 1 FROM job_assignments sa
      WHERE sa.organization_id = j.organization_id AND sa.job_id = j.id AND sa.membership_id = $${member}::uuid AND sa.revoked_at IS NULL))
    OR ($${kind}::text = 'interviews' AND EXISTS (
      SELECT 1 FROM interview_participants ip
      JOIN interviews i ON i.organization_id = ip.organization_id AND i.id = ip.interview_id
      JOIN applications sa ON sa.organization_id = i.organization_id AND sa.id = i.application_id
      WHERE ip.organization_id = j.organization_id AND ip.membership_id = $${member}::uuid AND ip.revoked_at IS NULL
        AND sa.job_id = j.id)))`;
}

function scopeParams(scope: JobScope): [string, string | null] {
  return scope.kind === 'all' ? ['all', null] : [scope.kind, scope.membershipId];
}

function likePattern(text: string): string {
  // Escape LIKE wildcards so that a search for "a_b" matches only that text.
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** JB-01: newest first (T5-4), with active applications per stage and hired count (T5-3). */
export async function listJobs(db: Database, organizationId: string, scope: JobScope, filter: JobFilter, page: PageRequest): Promise<JobListRow[]> {
  const result = await db.query<JobListRow>(
    `SELECT ${JOB_COLUMNS},
       COALESCE((SELECT json_agg(json_build_object('stageId', c.stage_id, 'count', c.count) ORDER BY ps.position)
                 FROM (SELECT a.stage_id, count(*)::int AS count FROM applications a
                       WHERE a.organization_id = j.organization_id AND a.job_id = j.id AND a.status = 'active'
                       GROUP BY a.stage_id) c
                 JOIN pipeline_stages ps ON ps.organization_id = j.organization_id AND ps.id = c.stage_id), '[]'::json) AS "activeByStage",
       (SELECT count(*)::int FROM applications a
        WHERE a.organization_id = j.organization_id AND a.job_id = j.id AND a.status = 'hired') AS "hiredCount"
     FROM jobs j
     WHERE j.organization_id = $1
       AND ${scopeCondition(2, 3)}
       AND ($4::text IS NULL OR j.title ILIKE $4::text)
       AND ($5::text IS NULL OR j.status = $5::text)
       AND ($6::text IS NULL OR j.workplace_type = $6::text)
       AND ($7::uuid IS NULL OR EXISTS (
         SELECT 1 FROM job_assignments fa
         WHERE fa.organization_id = j.organization_id AND fa.job_id = j.id AND fa.membership_id = $7::uuid AND fa.revoked_at IS NULL))
       AND ($8::timestamptz IS NULL OR (date_trunc('milliseconds', j.created_at), j.id) < ($8::timestamptz, $9::uuid))
     ORDER BY date_trunc('milliseconds', j.created_at) DESC, j.id DESC
     LIMIT $10`,
    [organizationId, ...scopeParams(scope), filter.q ? likePattern(filter.q) : null, filter.status ?? null,
      filter.workplaceType ?? null, filter.assignedTo ?? null, page.after?.createdAt ?? null, page.after?.id ?? null, page.limit + 1],
  );
  return result.rows;
}

/** One job within the scope; with `lock`, the row is locked for the rest of the transaction. */
export async function findJob(db: Database, organizationId: string, scope: JobScope, jobId: string, lock = false): Promise<JobRow | null> {
  const result = await db.query<JobRow>(
    `SELECT ${JOB_COLUMNS} FROM jobs j
     WHERE j.organization_id = $1 AND j.id = $4 AND ${scopeCondition(2, 3)}
     ${lock ? 'FOR UPDATE OF j' : ''}`,
    [organizationId, ...scopeParams(scope), jobId],
  );
  return result.rows[0] ?? null;
}

export async function countOpenJobs(transaction: Transaction, organizationId: string): Promise<number> {
  const result = await transaction.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM jobs WHERE organization_id = $1 AND status = 'open'`,
    [organizationId],
  );
  return result.rows[0]!.count;
}

export async function insertJob(
  transaction: Transaction, organizationId: string, membershipId: string, input: JobInput, status: 'draft' | 'open',
): Promise<string> {
  const result = await transaction.query<{ id: string }>(
    `INSERT INTO jobs (organization_id, title, employment_type, workplace_type, location, headcount, salary_min, salary_max,
                       description, status, opened_at, created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::text, CASE WHEN $10::text = 'open' THEN now() END, $11, $11)
     RETURNING id`,
    [organizationId, input.title, input.employmentType, input.workplaceType, input.location, input.headcount,
      input.salaryMin, input.salaryMax, input.description, status, membershipId],
  );
  return result.rows[0]!.id;
}

const UPDATABLE: Record<keyof JobInput, string> = {
  title: 'title', employmentType: 'employment_type', workplaceType: 'workplace_type', location: 'location',
  headcount: 'headcount', salaryMin: 'salary_min', salaryMax: 'salary_max', description: 'description',
};

/** JB-04: only the changed fields; the caller has locked the row and checked `version`. */
export async function updateJobFields(
  transaction: Transaction, organizationId: string, jobId: string, membershipId: string, changes: Partial<JobInput>,
): Promise<void> {
  const keys = Object.keys(changes) as (keyof JobInput)[];
  const sets = keys.map((key, i) => `${UPDATABLE[key]} = $${i + 4}`);
  await transaction.query(
    `UPDATE jobs SET ${sets.join(', ')}, version = version + 1, updated_by_membership_id = $3, updated_at = now()
     WHERE organization_id = $1 AND id = $2`,
    [organizationId, jobId, membershipId, ...keys.map((key) => changes[key])],
  );
}

/**
 * JB-05 and JB-07: the new status and its time column. `opened_at` keeps the first opening (T5-6); reopening clears
 * `closed_at` and `cancelled_at` (T5-19d).
 */
export async function updateJobStatus(
  transaction: Transaction, organizationId: string, jobId: string, membershipId: string, status: JobStatus,
): Promise<void> {
  await transaction.query(
    `UPDATE jobs
     SET status = $4::text,
         opened_at = CASE WHEN $4::text = 'open' THEN COALESCE(opened_at, now()) ELSE opened_at END,
         closed_at = CASE WHEN $4::text = 'closed' THEN now() WHEN $4::text IN ('draft', 'paused') THEN NULL ELSE closed_at END,
         cancelled_at = CASE WHEN $4::text = 'cancelled' THEN now() WHEN $4::text IN ('draft', 'paused') THEN NULL ELSE cancelled_at END,
         version = version + 1, updated_by_membership_id = $3, updated_at = now()
     WHERE organization_id = $1 AND id = $2`,
    [organizationId, jobId, membershipId, status],
  );
}

/** Active assignments of the given jobs, oldest first. */
export async function listActiveAssignments(db: Database, organizationId: string, jobIds: string[]): Promise<{ jobId: string; membershipId: string }[]> {
  if (jobIds.length === 0) return [];
  const result = await db.query<{ jobId: string; membershipId: string }>(
    `SELECT job_id AS "jobId", membership_id AS "membershipId" FROM job_assignments
     WHERE organization_id = $1 AND job_id = ANY($2::uuid[]) AND revoked_at IS NULL
     ORDER BY assigned_at, id`,
    [organizationId, jobIds],
  );
  return result.rows;
}

export async function insertAssignments(
  transaction: Transaction, organizationId: string, jobId: string, membershipIds: string[], assignedBy: string,
): Promise<void> {
  if (membershipIds.length === 0) return;
  await transaction.query(
    `INSERT INTO job_assignments (organization_id, job_id, membership_id, assigned_by_membership_id)
     SELECT $1, $2, m, $4 FROM unnest($3::uuid[]) AS m`,
    [organizationId, jobId, membershipIds, assignedBy],
  );
}

export async function revokeAssignments(transaction: Transaction, organizationId: string, jobId: string, membershipIds: string[]): Promise<void> {
  if (membershipIds.length === 0) return;
  await transaction.query(
    `UPDATE job_assignments SET revoked_at = now()
     WHERE organization_id = $1 AND job_id = $2 AND membership_id = ANY($3::uuid[]) AND revoked_at IS NULL`,
    [organizationId, jobId, membershipIds],
  );
}

/** The organization's stage of the given terminal type (unique since migration 007). */
export async function findStageIdByType(db: Database, organizationId: string, stageType: 'rejected'): Promise<string> {
  const result = await db.query<{ id: string }>(
    'SELECT id FROM pipeline_stages WHERE organization_id = $1 AND stage_type = $2',
    [organizationId, stageType],
  );
  if (!result.rows[0]) throw new Error(`The organization has no ${stageType} stage`);
  return result.rows[0].id;
}

/**
 * T5-20, T5-21: moves every active application of the job to the rejected stage and adds one history row each,
 * with the fixed reason. Returns the IDs of the applications that were closed.
 */
export async function closeActiveApplications(
  transaction: Transaction, organizationId: string, jobId: string, rejectedStageId: string, membershipId: string,
  reason: 'job_closed' | 'job_cancelled',
): Promise<string[]> {
  const result = await transaction.query<{ applicationId: string }>(
    `WITH target AS (
       SELECT id, stage_id FROM applications
       WHERE organization_id = $1 AND job_id = $2 AND status = 'active'
       ORDER BY id
       FOR UPDATE
     ), moved AS (
       UPDATE applications a
       SET stage_id = $3, status = 'rejected', version = a.version + 1, updated_by_membership_id = $4, updated_at = now()
       FROM target t WHERE a.id = t.id
       RETURNING a.id, t.stage_id AS from_stage_id
     )
     INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id, reason)
     SELECT $1, m.id, m.from_stage_id, $3, $4, $5 FROM moved m
     RETURNING application_id AS "applicationId"`,
    [organizationId, jobId, rejectedStageId, membershipId, reason],
  );
  return result.rows.map((row) => row.applicationId).sort();
}

/** T5-19c: applications of the job whose latest history row closed them with `job_closed` or `job_cancelled`. */
const CLOSED_BY_JOB = `WITH latest AS (
       SELECT DISTINCT ON (h.application_id) h.application_id, h.from_stage_id, h.to_stage_id, h.reason
       FROM application_stage_history h
       JOIN applications a ON a.organization_id = h.organization_id AND a.id = h.application_id
       WHERE h.organization_id = $1 AND a.job_id = $2
       ORDER BY h.application_id, h.changed_at DESC, h.id DESC
     )`;
const CLOSED_BY_JOB_MATCH = `a.organization_id = $1 AND a.status = 'rejected' AND a.stage_id = l.to_stage_id
         AND l.reason IN ('job_closed', 'job_cancelled') AND l.from_stage_id IS NOT NULL`;

/**
 * T5-19c, T6-17, T7-4: those applications go back to the stage of that row (the default stage if that one is
 * disabled now; it is locked in share mode so PL-03 cannot disable it meanwhile), with a history row `job_reopened`,
 * only when their candidate is `active`. The candidate rows are locked in share mode, so CD-05 (which locks the candidate
 * before counting active applications) cannot archive one meanwhile. Returns the restored IDs.
 */
export async function restoreClosedApplications(
  transaction: Transaction, organizationId: string, jobId: string, membershipId: string,
): Promise<string[]> {
  const result = await transaction.query<{ applicationId: string }>(
    `${CLOSED_BY_JOB}, target AS (
       SELECT a.id, a.stage_id,
              CASE WHEN fs.is_active AND fs.stage_type = 'active' THEN l.from_stage_id
                   ELSE (SELECT d.id FROM pipeline_stages d WHERE d.organization_id = $1 AND d.is_default) END AS back_to
       FROM applications a
       JOIN latest l ON l.application_id = a.id
       JOIN candidates c ON c.organization_id = a.organization_id AND c.id = a.candidate_id
       JOIN pipeline_stages fs ON fs.organization_id = a.organization_id AND fs.id = l.from_stage_id
       WHERE ${CLOSED_BY_JOB_MATCH} AND c.status = 'active'
       ORDER BY a.id
       FOR UPDATE OF a FOR SHARE OF c, fs
     ), moved AS (
       UPDATE applications a
       SET stage_id = t.back_to, status = 'active', version = a.version + 1, updated_by_membership_id = $3, updated_at = now()
       FROM target t WHERE a.id = t.id
       RETURNING a.id, t.stage_id AS from_stage_id, t.back_to
     )
     INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id, reason)
     SELECT $1, m.id, m.from_stage_id, m.back_to, $3, 'job_reopened' FROM moved m
     RETURNING application_id AS "applicationId"`,
    [organizationId, jobId, membershipId],
  );
  return result.rows.map((row) => row.applicationId).sort();
}

/** T6-17: after restoring, the applications still closed by the job are those of archived candidates. */
export async function listStillClosedByJob(transaction: Transaction, organizationId: string, jobId: string): Promise<string[]> {
  const result = await transaction.query<{ applicationId: string }>(
    `${CLOSED_BY_JOB}
     SELECT a.id AS "applicationId" FROM applications a JOIN latest l ON l.application_id = a.id
     WHERE ${CLOSED_BY_JOB_MATCH}`,
    [organizationId, jobId],
  );
  return result.rows.map((row) => row.applicationId).sort();
}
