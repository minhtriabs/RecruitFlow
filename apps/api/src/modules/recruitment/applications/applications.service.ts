import type pg from 'pg';
import { recordAudit } from '../../audit/index.js';
import { findMemberSummaries, type Access } from '../../organizations/index.js';
import { withTransaction, type Database, type Transaction } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { toPage, type Page, type PageRequest } from '../../../shared/http/paging.js';
import { candidateScopeOf } from '../candidates/candidates.service.js';
import {
  findApplication, findLastHistory, insertApplication, insertHistory, listApplications as listApplicationRows, listHistory,
  lockCandidateShare, lockJobShare, lockStageOf, lockStageShare, readApplicationRow, updateApplicationSource,
  updateApplicationStage, type ApplicationFilter, type ApplicationRow, type LockedApplication,
} from './applications.repository.js';
import type { Actor, Application, ApplicationScope, Ending, HistoryItem } from './applications.types.js';

/** Contract 02 §3: the same scope kinds as candidates (Hiring Manager: assigned jobs; Interviewer: own interviews). */
export function applicationScopeOf(access: Access): ApplicationScope {
  return candidateScopeOf(access);
}

function toApplication(row: ApplicationRow): Application {
  return {
    id: row.id,
    job: { id: row.jobId, title: row.jobTitle },
    candidate: { id: row.candidateId, fullName: row.candidateName },
    stage: { id: row.stageId, name: row.stageName, stageType: row.stageType },
    status: row.status,
    source: row.source,
    appliedAt: row.appliedAt,
    version: row.version,
    nextInterview: row.nextInterviewId === null ? null : { id: row.nextInterviewId, scheduledStart: row.nextInterviewStart! },
  };
}

async function readApplication(db: Database, access: Access, applicationId: string): Promise<Application> {
  const row = await readApplicationRow(db, access.organizationId, applicationScopeOf(access), applicationId);
  if (!row) throw new Error('An application changed in this transaction was not found');
  return toApplication(row);
}

async function lockInScope(transaction: Transaction, access: Access, applicationId: string): Promise<LockedApplication> {
  const row = await findApplication(transaction, access.organizationId, applicationScopeOf(access), applicationId, true);
  if (!row) throw new AppError('NOT_FOUND');
  return row;
}

async function audit(
  transaction: Transaction, { access, userId, meta }: Actor, action: string, applicationId: string, metadata: Record<string, unknown>,
): Promise<void> {
  await recordAudit(transaction, {
    organizationId: access.organizationId,
    actorUserId: userId,
    action,
    resource: { type: 'application', id: applicationId },
    metadata,
    ...meta,
  });
}

/** AP-01. */
export async function listApplications(db: Database, access: Access, filter: ApplicationFilter, page: PageRequest): Promise<Page<Application>> {
  const rows = await listApplicationRows(db, access.organizationId, applicationScopeOf(access), filter, page);
  const result = toPage(rows, page.limit, (row) => ({ createdAt: row.createdAt, id: row.id }));
  return { items: result.items.map(toApplication), nextCursor: result.nextCursor };
}

/** AP-03: names of the members who moved the application, also of members who left (`findMemberSummaries`). */
export async function getHistory(db: Database, access: Access, applicationId: string, page: PageRequest): Promise<Page<HistoryItem>> {
  if (!(await findApplication(db, access.organizationId, applicationScopeOf(access), applicationId))) throw new AppError('NOT_FOUND');
  const rows = await listHistory(db, access.organizationId, applicationId, page);
  const result = toPage(rows, page.limit, (row) => ({ createdAt: row.changedAt, id: row.id }));
  const names = new Map(
    (await findMemberSummaries(db, access.organizationId, result.items.map((row) => row.changedByMembershipId)))
      .map((s) => [s.membershipId, s.displayName]),
  );
  return {
    items: result.items.map(({ changedByMembershipId, ...row }) => ({
      ...row,
      changedBy: { membershipId: changedByMembershipId, displayName: names.get(changedByMembershipId) ?? '' },
    })),
    nextCursor: result.nextCursor,
  };
}

/**
 * AP-02. The job, then the candidate, are locked in share mode: closing the job (JB-05) or archiving the candidate
 * (CD-05) waits and then sees the new application. A second active application for the job hits
 * uq_applications_one_active (23505 → DUPLICATE). Other hired applications are not checked (Q-15).
 */
export async function createApplication(
  pool: pg.Pool, actor: Actor, input: { jobId: string; candidateId: string; source: string | null },
): Promise<Application> {
  const { access } = actor;
  return withTransaction(pool, async (transaction) => {
    const job = await lockJobShare(transaction, access.organizationId, input.jobId);
    if (!job) throw new AppError('VALIDATION_FAILED', { fields: { jobId: 'INVALID' } });
    const candidate = await lockCandidateShare(transaction, access.organizationId, input.candidateId);
    if (!candidate) throw new AppError('VALIDATION_FAILED', { fields: { candidateId: 'INVALID' } });
    if (job.status !== 'open') throw new AppError('INVALID_STATE', { message: 'The job is not open.' });
    if (candidate.status !== 'active') throw new AppError('INVALID_STATE', { message: 'The candidate is archived.' });
    const stage = await lockStageOf(transaction, access.organizationId, 'default');
    const applicationId = await insertApplication(transaction, access.organizationId, { ...input, stageId: stage.id }, access.membershipId);
    await insertHistory(transaction, access.organizationId, applicationId, { fromStageId: null, toStageId: stage.id, reason: null }, access.membershipId);
    await audit(transaction, actor, 'application.created', applicationId, { jobId: input.jobId, candidateId: input.candidateId, stageId: stage.id });
    return readApplication(transaction, access, applicationId);
  });
}

/**
 * AP-04 (T7-2, T7-5). Order: scope 404, `version` 409, application not active 409, unknown stage 422, same stage
 * 200 without writing, target disabled or not of type `active` 409. The target stage is locked in share mode.
 */
export async function moveApplication(
  pool: pg.Pool, actor: Actor, applicationId: string, input: { version: number; toStageId: string; reason?: string | undefined },
): Promise<Application> {
  const { access } = actor;
  return withTransaction(pool, async (transaction) => {
    const application = await lockInScope(transaction, access, applicationId);
    if (application.version !== input.version) throw new AppError('VERSION_CONFLICT');
    if (application.status !== 'active') throw new AppError('INVALID_STATE');
    const target = await lockStageShare(transaction, access.organizationId, input.toStageId);
    if (!target) throw new AppError('VALIDATION_FAILED', { fields: { toStageId: 'INVALID' } });
    if (target.id === application.stageId) return readApplication(transaction, access, applicationId);
    if (target.stageType !== 'active' || !target.isActive) throw new AppError('INVALID_STATE');
    await updateApplicationStage(transaction, access.organizationId, applicationId, target.id, 'active', access.membershipId);
    await insertHistory(transaction, access.organizationId, applicationId,
      { fromStageId: application.stageId, toStageId: target.id, reason: input.reason ?? null }, access.membershipId);
    await audit(transaction, actor, 'application.moved', applicationId, { fromStageId: application.stageId, toStageId: target.id });
    return readApplication(transaction, access, applicationId);
  });
}

/** AP-05 reject (reason required, T7-1), AP-06 withdraw, AP-09 hire (T7-2, T7-7). Only an active application ends. */
export async function endApplication(
  pool: pg.Pool, actor: Actor, applicationId: string, ending: Ending, input: { version: number; reason?: string | undefined },
): Promise<Application> {
  const { access } = actor;
  return withTransaction(pool, async (transaction) => {
    const application = await lockInScope(transaction, access, applicationId);
    if (application.version !== input.version) throw new AppError('VERSION_CONFLICT');
    if (application.status !== 'active') throw new AppError('INVALID_STATE');
    const target = await lockStageOf(transaction, access.organizationId, ending);
    await updateApplicationStage(transaction, access.organizationId, applicationId, target.id, ending, access.membershipId);
    await insertHistory(transaction, access.organizationId, applicationId,
      { fromStageId: application.stageId, toStageId: target.id, reason: input.reason ?? null }, access.membershipId);
    // T7-13: the reason stays in the history only.
    await audit(transaction, actor, `application.${ending}`, applicationId, { fromStageId: application.stageId, toStageId: target.id });
    return readApplication(transaction, access, applicationId);
  });
}

/** AP-07 (U-1..U-5): only `source`; the same value answers 200 without writing. */
export async function updateApplication(pool: pg.Pool, actor: Actor, applicationId: string, input: { version: number; source: string | null }): Promise<Application> {
  const { access } = actor;
  return withTransaction(pool, async (transaction) => {
    const application = await lockInScope(transaction, access, applicationId);
    if (application.version !== input.version) throw new AppError('VERSION_CONFLICT');
    if (application.source === input.source) return readApplication(transaction, access, applicationId);
    await updateApplicationSource(transaction, access.organizationId, applicationId, input.source, access.membershipId);
    await audit(transaction, actor, 'application.updated', applicationId, { fields: ['source'] });
    return readApplication(transaction, access, applicationId);
  });
}

/**
 * AP-08 (T5-19, C1, T7-4). Locks the job (share) first, the same order as JB-05 and JB-07 (job before applications),
 * then the application, then the candidate (share), as JB-07 does. Back to the stage before the ending; the default
 * stage if that stage is disabled now. A second active application for the job → DUPLICATE (23505).
 */
export async function restoreApplication(pool: pg.Pool, actor: Actor, applicationId: string, input: { version: number; reason: string }): Promise<Application> {
  const { access } = actor;
  const scope = applicationScopeOf(access);
  return withTransaction(pool, async (transaction) => {
    const found = await findApplication(transaction, access.organizationId, scope, applicationId);
    if (!found) throw new AppError('NOT_FOUND');
    const job = await lockJobShare(transaction, access.organizationId, found.jobId);
    const application = await lockInScope(transaction, access, applicationId);
    if (application.version !== input.version) throw new AppError('VERSION_CONFLICT');
    if (application.status === 'active') throw new AppError('INVALID_STATE');
    if (!job || !['open', 'paused'].includes(job.status)) throw new AppError('INVALID_STATE', { message: 'The job is not open or paused.' });
    const candidate = await lockCandidateShare(transaction, access.organizationId, application.candidateId);
    if (candidate?.status !== 'active') throw new AppError('INVALID_STATE', { message: 'The candidate is archived.' });

    const last = await findLastHistory(transaction, access.organizationId, applicationId);
    const previous = last?.fromStageId ? await lockStageShare(transaction, access.organizationId, last.fromStageId) : null;
    const target = previous && previous.stageType === 'active' && previous.isActive
      ? previous
      : await lockStageOf(transaction, access.organizationId, 'default');
    await updateApplicationStage(transaction, access.organizationId, applicationId, target.id, 'active', access.membershipId);
    await insertHistory(transaction, access.organizationId, applicationId,
      { fromStageId: application.stageId, toStageId: target.id, reason: input.reason }, access.membershipId);
    await audit(transaction, actor, 'application.restored', applicationId, {
      fromStageId: application.stageId, toStageId: target.id, ...(target !== previous && { previousStageId: last?.fromStageId ?? null }),
    });
    return readApplication(transaction, access, applicationId);
  });
}
