import type pg from 'pg';
import { recordAudit } from '../../audit/index.js';
import { getOpenJobLimit } from '../../billing/index.js';
import { findMemberSummaries, lockOrganizationRow, type Access } from '../../organizations/index.js';
import { withTransaction, type Database, type Transaction } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { toPage, type Page, type PageRequest } from '../../../shared/http/paging.js';
import {
  closeActiveApplications, countOpenJobs, findJob, findStageIdByType, insertAssignments, insertJob, listActiveAssignments,
  listJobs as listJobRows, listStillClosedByJob, restoreClosedApplications, revokeAssignments, updateJobFields, updateJobStatus,
  type JobFilter, type JobRow,
} from './jobs.repository.js';
import type { Job, JobInput, JobListItem, JobScope, JobStatus, JobWarning, RequestMeta } from './jobs.types.js';

/** Contract 04 State transitions (T5-5). `closed` and `cancelled` leave only through JB-07. */
const TRANSITIONS: Record<JobStatus, readonly JobStatus[]> = {
  draft: ['open', 'cancelled'],
  open: ['paused', 'closed', 'cancelled'],
  paused: ['open', 'closed', 'cancelled'],
  closed: [],
  cancelled: [],
};
const TERMINAL: readonly JobStatus[] = ['closed', 'cancelled'];

interface Actor {
  access: Access;
  userId: string;
  meta: RequestMeta;
}

/** Contract 02 §3, T5-2. Owner, Admin, Recruiter and Viewer see the whole organization. */
export function jobScopeOf(access: Access): JobScope {
  if (access.role === 'hiring_manager') return { kind: 'assigned', membershipId: access.membershipId };
  if (access.role === 'interviewer') return { kind: 'interviews', membershipId: access.membershipId };
  return { kind: 'all' };
}

/** Adds active assignees with their names; assignees who are no longer active are left out (T5-8). */
async function withAssignees<T extends JobRow>(db: Database, organizationId: string, rows: T[]): Promise<(T & { assignees: Job['assignees'] })[]> {
  const assignments = await listActiveAssignments(db, organizationId, rows.map((row) => row.id));
  const summaries = await findMemberSummaries(db, organizationId, assignments.map((a) => a.membershipId));
  const active = new Map(summaries.filter((s) => s.status === 'active').map((s) => [s.membershipId, s.displayName]));
  return rows.map((row) => ({
    ...row,
    assignees: assignments
      .filter((a) => a.jobId === row.id && active.has(a.membershipId))
      .map((a) => ({ membershipId: a.membershipId, displayName: active.get(a.membershipId)! })),
  }));
}

async function readJob(db: Database, organizationId: string, jobId: string): Promise<Job> {
  const row = await findJob(db, organizationId, { kind: 'all' }, jobId);
  if (!row) throw new Error('A job changed in this transaction was not found');
  return (await withAssignees(db, organizationId, [row]))[0]!;
}

async function lockJobInScope(transaction: Transaction, access: Access, jobId: string): Promise<JobRow> {
  const job = await findJob(transaction, access.organizationId, jobScopeOf(access), jobId, true);
  if (!job) throw new AppError('NOT_FOUND');
  return job;
}

/** JB-02, JB-06 (T5-7): every ID must be an active member of this organization, whatever the role. */
async function assertActiveMembers(db: Database, organizationId: string, membershipIds: string[]): Promise<void> {
  const summaries = await findMemberSummaries(db, organizationId, membershipIds);
  const active = new Set(summaries.filter((s) => s.status === 'active').map((s) => s.membershipId));
  if (membershipIds.some((id) => !active.has(id))) throw new AppError('VALIDATION_FAILED', { fields: { membershipIds: 'INVALID' } });
}

/** `jobs.open.max` (T5-1): the organization row must already be locked, so two openings cannot both pass. */
async function openSlotAvailable(transaction: Transaction, organizationId: string): Promise<boolean> {
  const limit = await getOpenJobLimit(transaction, organizationId);
  return limit === null || (await countOpenJobs(transaction, organizationId)) < limit;
}

/** JB-01. */
export async function listJobs(db: Database, access: Access, filter: JobFilter, page: PageRequest): Promise<Page<JobListItem>> {
  const rows = await listJobRows(db, access.organizationId, jobScopeOf(access), filter, page);
  const result = toPage(rows, page.limit, (row) => ({ createdAt: row.createdAt, id: row.id }));
  return { items: await withAssignees(db, access.organizationId, result.items), nextCursor: result.nextCursor };
}

/** JB-03. */
export async function getJob(db: Database, access: Access, jobId: string): Promise<Job> {
  const row = await findJob(db, access.organizationId, jobScopeOf(access), jobId);
  if (!row) throw new AppError('NOT_FOUND');
  return (await withAssignees(db, access.organizationId, [row]))[0]!;
}

/**
 * JB-02. Asking `open` while the open jobs already reach `jobs.open.max` saves a draft with a warning (T5-17).
 * The organization row is locked first, before anything else, as in T4-4.
 */
export async function createJob(
  pool: pg.Pool, { access, userId, meta }: Actor, input: JobInput, status: 'draft' | 'open', membershipIds: string[],
): Promise<{ job: Job; warnings: JobWarning[] }> {
  return withTransaction(pool, async (transaction) => {
    let saved: 'draft' | 'open' = status;
    if (status === 'open') {
      await lockOrganizationRow(transaction, access.organizationId);
      if (!(await openSlotAvailable(transaction, access.organizationId))) saved = 'draft';
    }
    await assertActiveMembers(transaction, access.organizationId, membershipIds);
    const jobId = await insertJob(transaction, access.organizationId, access.membershipId, input, saved);
    await insertAssignments(transaction, access.organizationId, jobId, membershipIds, access.membershipId);
    const savedAsDraft = status === 'open' && saved === 'draft';
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'job.created',
      resource: { type: 'job', id: jobId },
      metadata: {
        status: saved,
        assignees: membershipIds,
        ...(savedAsDraft && { requestedStatus: 'open', savedAs: 'draft', reason: 'jobs.open.max' }),
      },
      ...meta,
    });
    const warnings: JobWarning[] = savedAsDraft ? [{ code: 'JOB_SAVED_AS_DRAFT', reason: 'ENTITLEMENT_REQUIRED' }] : [];
    return { job: await readJob(transaction, access.organizationId, jobId), warnings };
  });
}

/** JB-04 (U-1..U-6): `version` first, then the status rule, then only changed fields are written and audited. */
export async function updateJob(pool: pg.Pool, { access, userId, meta }: Actor, jobId: string, version: number, input: Partial<JobInput>): Promise<Job> {
  return withTransaction(pool, async (transaction) => {
    const job = await lockJobInScope(transaction, access, jobId);
    if (job.version !== version) throw new AppError('VERSION_CONFLICT');
    if (TERMINAL.includes(job.status)) throw new AppError('INVALID_STATE');

    const changes: Partial<JobInput> = {};
    const audited: Record<string, { from: unknown; to: unknown }> = {};
    for (const key of Object.keys(input) as (keyof JobInput)[]) {
      const value = input[key];
      if (value === undefined || value === job[key]) continue;
      (changes as Record<string, unknown>)[key] = value;
      audited[key] = { from: job[key], to: value };
    }
    const salaryMin = changes.salaryMin !== undefined ? changes.salaryMin : job.salaryMin;
    const salaryMax = changes.salaryMax !== undefined ? changes.salaryMax : job.salaryMax;
    if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
      throw new AppError('VALIDATION_FAILED', { fields: { [changes.salaryMax !== undefined ? 'salaryMax' : 'salaryMin']: 'INVALID' } });
    }
    if (Object.keys(changes).length === 0) return readJob(transaction, access.organizationId, jobId);

    await updateJobFields(transaction, access.organizationId, jobId, access.membershipId, changes);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'job.updated',
      resource: { type: 'job', id: jobId },
      metadata: { changes: audited },
      ...meta,
    });
    return readJob(transaction, access.organizationId, jobId);
  });
}

/**
 * JB-05. Check order (T5-16): scope 404, `version` 409, same status 200 without writing (T5-15), transition 409,
 * plan limit 403 when opening (T5-17). Closing or cancelling closes the active applications (T5-20, T5-21).
 * When the target is `open`, the organization row is locked before the job row, the same order as JB-02.
 */
export async function changeJobStatus(
  pool: pg.Pool, { access, userId, meta }: Actor, jobId: string,
  input: { version: number; status: Exclude<JobStatus, 'draft'>; reason?: string | undefined },
): Promise<Job> {
  return withTransaction(pool, async (transaction) => {
    if (input.status === 'open') await lockOrganizationRow(transaction, access.organizationId);
    const job = await lockJobInScope(transaction, access, jobId);
    if (job.version !== input.version) throw new AppError('VERSION_CONFLICT');
    if (job.status === input.status) return readJob(transaction, access.organizationId, jobId);
    if (!TRANSITIONS[job.status].includes(input.status)) throw new AppError('INVALID_STATE');
    if (input.status === 'open' && !(await openSlotAvailable(transaction, access.organizationId))) {
      throw new AppError('ENTITLEMENT_REQUIRED');
    }

    let closedApplicationIds: string[] = [];
    if (input.status === 'closed' || input.status === 'cancelled') {
      const rejectedStageId = await findStageIdByType(transaction, access.organizationId, 'rejected');
      closedApplicationIds = await closeActiveApplications(
        transaction, access.organizationId, jobId, rejectedStageId, access.membershipId,
        input.status === 'closed' ? 'job_closed' : 'job_cancelled',
      );
    }
    await updateJobStatus(transaction, access.organizationId, jobId, access.membershipId, input.status);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'job.status_changed',
      resource: { type: 'job', id: jobId },
      metadata: {
        from: job.status,
        to: input.status,
        ...(input.reason !== undefined && { reason: input.reason }),
        ...(closedApplicationIds.length > 0 && { applicationIds: closedApplicationIds }),
      },
      ...meta,
    });
    return readJob(transaction, access.organizationId, jobId);
  });
}

/** JB-06: the full list; new people are inserted, missing ones get `revoked_at`. No change → no audit (U-3). */
export async function replaceAssignments(pool: pg.Pool, { access, userId, meta }: Actor, jobId: string, membershipIds: string[]): Promise<Job> {
  return withTransaction(pool, async (transaction) => {
    await lockJobInScope(transaction, access, jobId);
    const wanted = [...new Set(membershipIds)];
    const current = (await listActiveAssignments(transaction, access.organizationId, [jobId])).map((a) => a.membershipId);
    const added = wanted.filter((id) => !current.includes(id));
    const removed = current.filter((id) => !wanted.includes(id));
    if (added.length === 0 && removed.length === 0) return readJob(transaction, access.organizationId, jobId);

    await assertActiveMembers(transaction, access.organizationId, added);
    await revokeAssignments(transaction, access.organizationId, jobId, removed);
    await insertAssignments(transaction, access.organizationId, jobId, added, access.membershipId);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'job.assignments_changed',
      resource: { type: 'job', id: jobId },
      metadata: { added, removed },
      ...meta,
    });
    return readJob(transaction, access.organizationId, jobId);
  });
}

/**
 * JB-07 (T5-19). A closed or cancelled job goes to `paused` if it was ever opened, otherwise to `draft` (T5-19d);
 * no plan-limit check, the job is opened later through JB-05. Applications closed by that closing or cancellation
 * go back to their previous stage (T5-19c), except those of archived candidates, which stay closed and are listed
 * in the audit (T6-17).
 */
export async function reopenJob(pool: pg.Pool, { access, userId, meta }: Actor, jobId: string, version: number, reason: string): Promise<Job> {
  return withTransaction(pool, async (transaction) => {
    const job = await lockJobInScope(transaction, access, jobId);
    if (job.version !== version) throw new AppError('VERSION_CONFLICT');
    if (!TERMINAL.includes(job.status)) throw new AppError('INVALID_STATE');
    const target: JobStatus = job.openedAt !== null ? 'paused' : 'draft';
    const restoredApplicationIds = await restoreClosedApplications(transaction, access.organizationId, jobId, access.membershipId);
    const skippedApplicationIds = await listStillClosedByJob(transaction, access.organizationId, jobId);
    await updateJobStatus(transaction, access.organizationId, jobId, access.membershipId, target);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'job.reopened',
      resource: { type: 'job', id: jobId },
      metadata: {
        from: job.status,
        to: target,
        reason,
        ...(restoredApplicationIds.length > 0 && { applicationIds: restoredApplicationIds }),
        ...(skippedApplicationIds.length > 0 && { skippedApplicationIds }),
      },
      ...meta,
    });
    return readJob(transaction, access.organizationId, jobId);
  });
}
