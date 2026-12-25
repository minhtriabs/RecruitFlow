import type { Database, Transaction } from '../../../shared/database/database.js';
import type { PageRequest } from '../../../shared/http/paging.js';
import { applicationInScope, scopeParams } from '../candidates/candidates.repository.js';
import type { StageType } from '../pipeline-stages/pipeline-stages.types.js';
import type { ApplicationScope, ApplicationStatus, StageRef } from './applications.types.js';

/** An application with job, candidate, stage and the next interview columns, before the service shapes it. */
export interface ApplicationRow {
  id: string;
  jobId: string;
  jobTitle: string;
  candidateId: string;
  candidateName: string;
  stageId: string;
  stageName: string;
  stageType: StageType;
  status: ApplicationStatus;
  source: string | null;
  appliedAt: Date;
  version: number;
  createdAt: Date;
  nextInterviewId: string | null;
  nextInterviewStart: Date | null;
}

/**
 * T7-6, T7-10: the earliest scheduled interview from now of an active application `a`, inside the caller's interview
 * scope. A Hiring Manager sees every interview of an application already in scope (its job is assigned); an
 * Interviewer only those with an active participation (READ-03).
 */
function nextInterviewJoin(kind: number, member: number): string {
  return `LEFT JOIN LATERAL (
       SELECT i.id, i.scheduled_start FROM interviews i
       WHERE a.status = 'active' AND i.organization_id = a.organization_id AND i.application_id = a.id
         AND i.status = 'scheduled' AND i.scheduled_start >= now()
         AND ($${kind}::text <> 'interviews' OR EXISTS (
           SELECT 1 FROM interview_participants np
           WHERE np.organization_id = i.organization_id AND np.interview_id = i.id AND np.membership_id = $${member}::uuid
             AND np.revoked_at IS NULL))
       ORDER BY i.scheduled_start, i.id LIMIT 1) ni ON TRUE`;
}

function selectApplications(kind: number, member: number): string {
  return `SELECT a.id, j.id AS "jobId", j.title AS "jobTitle", c.id AS "candidateId", c.full_name AS "candidateName",
       ps.id AS "stageId", ps.name AS "stageName", ps.stage_type AS "stageType", a.status, a.source,
       a.applied_at AS "appliedAt", a.version, a.created_at AS "createdAt",
       ni.id AS "nextInterviewId", ni.scheduled_start AS "nextInterviewStart"
     FROM applications a
     JOIN jobs j ON j.organization_id = a.organization_id AND j.id = a.job_id
     JOIN candidates c ON c.organization_id = a.organization_id AND c.id = a.candidate_id
     JOIN pipeline_stages ps ON ps.organization_id = a.organization_id AND ps.id = a.stage_id
     ${nextInterviewJoin(kind, member)}`;
}

export interface ApplicationFilter {
  jobId?: string | undefined;
  candidateId?: string | undefined;
  status?: ApplicationStatus | undefined;
}

/** AP-01 (T7-9): newest first, inside the scope. */
export async function listApplications(
  db: Database, organizationId: string, scope: ApplicationScope, filter: ApplicationFilter, page: PageRequest,
): Promise<ApplicationRow[]> {
  const result = await db.query<ApplicationRow>(
    `${selectApplications(2, 3)}
     WHERE a.organization_id = $1 AND ${applicationInScope(2, 3)}
       AND ($4::uuid IS NULL OR a.job_id = $4::uuid)
       AND ($5::uuid IS NULL OR a.candidate_id = $5::uuid)
       AND ($6::text IS NULL OR a.status = $6::text)
       AND ($7::timestamptz IS NULL OR (date_trunc('milliseconds', a.created_at), a.id) < ($7::timestamptz, $8::uuid))
     ORDER BY date_trunc('milliseconds', a.created_at) DESC, a.id DESC
     LIMIT $9`,
    [organizationId, ...scopeParams(scope), filter.jobId ?? null, filter.candidateId ?? null, filter.status ?? null,
      page.after?.createdAt ?? null, page.after?.id ?? null, page.limit + 1],
  );
  return result.rows;
}

/** One application within the scope, with its answer columns. */
export async function readApplicationRow(db: Database, organizationId: string, scope: ApplicationScope, applicationId: string): Promise<ApplicationRow | null> {
  const result = await db.query<ApplicationRow>(
    `${selectApplications(2, 3)} WHERE a.organization_id = $1 AND a.id = $4 AND ${applicationInScope(2, 3)}`,
    [organizationId, ...scopeParams(scope), applicationId],
  );
  return result.rows[0] ?? null;
}

export interface LockedApplication {
  id: string;
  jobId: string;
  candidateId: string;
  stageId: string;
  status: ApplicationStatus;
  source: string | null;
  version: number;
}

/** The application row within the scope; `lock` locks it for the rest of the transaction. */
export async function findApplication(
  db: Database, organizationId: string, scope: ApplicationScope, applicationId: string, lock = false,
): Promise<LockedApplication | null> {
  const result = await db.query<LockedApplication>(
    `SELECT a.id, a.job_id AS "jobId", a.candidate_id AS "candidateId", a.stage_id AS "stageId", a.status, a.source, a.version
     FROM applications a
     WHERE a.organization_id = $1 AND a.id = $4 AND ${applicationInScope(2, 3)}
     ${lock ? 'FOR UPDATE OF a' : ''}`,
    [organizationId, ...scopeParams(scope), applicationId],
  );
  return result.rows[0] ?? null;
}

/** AP-02, AP-08: the job's status, the row locked in share mode so JB-05 and JB-07 wait for this transaction. */
export async function lockJobShare(transaction: Transaction, organizationId: string, jobId: string): Promise<{ status: string } | null> {
  const result = await transaction.query<{ status: string }>(
    'SELECT status FROM jobs WHERE organization_id = $1 AND id = $2 FOR SHARE',
    [organizationId, jobId],
  );
  return result.rows[0] ?? null;
}

/** AP-02, AP-08: the candidate's status, locked in share mode so CD-05 waits for this transaction (U-17). */
export async function lockCandidateShare(transaction: Transaction, organizationId: string, candidateId: string): Promise<{ status: string } | null> {
  const result = await transaction.query<{ status: string }>(
    'SELECT status FROM candidates WHERE organization_id = $1 AND id = $2 FOR SHARE',
    [organizationId, candidateId],
  );
  return result.rows[0] ?? null;
}

export interface StageState {
  id: string;
  stageType: StageType;
  isActive: boolean;
  isDefault: boolean;
}

/** A stage locked in share mode, so PL-03 cannot disable it before this transaction ends. */
export async function lockStageShare(transaction: Transaction, organizationId: string, stageId: string): Promise<StageState | null> {
  const result = await transaction.query<StageState>(
    `SELECT id, stage_type AS "stageType", is_active AS "isActive", is_default AS "isDefault"
     FROM pipeline_stages WHERE organization_id = $1 AND id = $2 FOR SHARE`,
    [organizationId, stageId],
  );
  return result.rows[0] ?? null;
}

/** The default stage, or the single stage of a terminal type (unique since migration 007), locked in share mode. */
export async function lockStageOf(transaction: Transaction, organizationId: string, which: 'default' | Exclude<StageType, 'active'>): Promise<StageState> {
  const result = await transaction.query<StageState>(
    `SELECT id, stage_type AS "stageType", is_active AS "isActive", is_default AS "isDefault"
     FROM pipeline_stages WHERE organization_id = $1 AND (CASE WHEN $2::text = 'default' THEN is_default ELSE stage_type = $2::text END)
     FOR SHARE`,
    [organizationId, which],
  );
  if (!result.rows[0]) throw new Error(`The organization has no ${which} stage`);
  return result.rows[0];
}

export async function insertApplication(
  transaction: Transaction, organizationId: string, input: { jobId: string; candidateId: string; stageId: string; source: string | null },
  membershipId: string,
): Promise<string> {
  const result = await transaction.query<{ id: string }>(
    `INSERT INTO applications (organization_id, job_id, candidate_id, stage_id, status, source, created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $4, 'active', $5, $6, $6) RETURNING id`,
    [organizationId, input.jobId, input.candidateId, input.stageId, input.source, membershipId],
  );
  return result.rows[0]!.id;
}

/** `stage_id` and `status` change together (fk_applications_stage_status, migration 007). */
export async function updateApplicationStage(
  transaction: Transaction, organizationId: string, applicationId: string, stageId: string, status: ApplicationStatus, membershipId: string,
): Promise<void> {
  await transaction.query(
    `UPDATE applications SET stage_id = $3, status = $4, version = version + 1, updated_by_membership_id = $5, updated_at = now()
     WHERE organization_id = $1 AND id = $2`,
    [organizationId, applicationId, stageId, status, membershipId],
  );
}

export async function updateApplicationSource(
  transaction: Transaction, organizationId: string, applicationId: string, source: string | null, membershipId: string,
): Promise<void> {
  await transaction.query(
    `UPDATE applications SET source = $3, version = version + 1, updated_by_membership_id = $4, updated_at = now()
     WHERE organization_id = $1 AND id = $2`,
    [organizationId, applicationId, source, membershipId],
  );
}

export async function insertHistory(
  transaction: Transaction, organizationId: string, applicationId: string,
  move: { fromStageId: string | null; toStageId: string; reason: string | null }, membershipId: string,
): Promise<void> {
  await transaction.query(
    `INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [organizationId, applicationId, move.fromStageId, move.toStageId, membershipId, move.reason],
  );
}

/** AP-08: the latest history row, the one that ended the application. */
export async function findLastHistory(db: Database, organizationId: string, applicationId: string): Promise<{ fromStageId: string | null } | null> {
  const result = await db.query<{ fromStageId: string | null }>(
    `SELECT from_stage_id AS "fromStageId" FROM application_stage_history
     WHERE organization_id = $1 AND application_id = $2 ORDER BY changed_at DESC, id DESC LIMIT 1`,
    [organizationId, applicationId],
  );
  return result.rows[0] ?? null;
}

export interface HistoryRow {
  id: string;
  fromStage: StageRef | null;
  toStage: StageRef;
  changedByMembershipId: string;
  reason: string | null;
  changedAt: Date;
}

/** AP-03 (T7-9): newest first; the cursor uses `changedAt` in place of `createdAt`. */
export async function listHistory(db: Database, organizationId: string, applicationId: string, page: PageRequest): Promise<HistoryRow[]> {
  const result = await db.query<HistoryRow>(
    `SELECT h.id,
       CASE WHEN f.id IS NULL THEN NULL ELSE json_build_object('id', f.id, 'name', f.name, 'stageType', f.stage_type) END AS "fromStage",
       json_build_object('id', t.id, 'name', t.name, 'stageType', t.stage_type) AS "toStage",
       h.changed_by_membership_id AS "changedByMembershipId", h.reason, h.changed_at AS "changedAt"
     FROM application_stage_history h
     LEFT JOIN pipeline_stages f ON f.organization_id = h.organization_id AND f.id = h.from_stage_id
     JOIN pipeline_stages t ON t.organization_id = h.organization_id AND t.id = h.to_stage_id
     WHERE h.organization_id = $1 AND h.application_id = $2
       AND ($3::timestamptz IS NULL OR (date_trunc('milliseconds', h.changed_at), h.id) < ($3::timestamptz, $4::uuid))
     ORDER BY date_trunc('milliseconds', h.changed_at) DESC, h.id DESC
     LIMIT $5`,
    [organizationId, applicationId, page.after?.createdAt ?? null, page.after?.id ?? null, page.limit + 1],
  );
  return result.rows;
}
