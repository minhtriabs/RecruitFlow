import type pg from 'pg';
import { recordAudit } from '../../audit/index.js';
import type { Access } from '../../organizations/index.js';
import { withTransaction, type Database } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import {
  countActiveApplications, deleteStage, findStage, insertStage, listStages as listStageRows, lockAllStages, lockStage,
  renumberStages, updateStage, type StageRow,
} from './pipeline-stages.repository.js';
import type { RequestMeta, Stage } from './pipeline-stages.types.js';

/** At most 20 stages per organization (T5-10). */
const MAX_STAGES = 20;
const KEY_MAX = 60;

interface Actor {
  access: Access;
  userId: string;
  meta: RequestMeta;
}

function isLocked(row: StageRow): boolean {
  return row.isDefault || row.stageType !== 'active';
}

function toStage(row: StageRow & { used: boolean }): Stage {
  const locked = isLocked(row);
  return {
    id: row.id, name: row.name, position: row.position, stageType: row.stageType, isDefault: row.isDefault,
    isActive: row.isActive, locked, used: row.used, canDelete: !locked && !row.used,
  };
}

/**
 * T5-10: the key comes from the name, lowercase with `_` (Vietnamese marks removed, đ → d); a short suffix is added
 * when the key is taken. Names may repeat.
 */
export function stageKeyFor(name: string, taken: ReadonlySet<string>): string {
  const base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, KEY_MAX - 4) || 'stage';
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const key = `${base}_${n}`;
    if (!taken.has(key)) return key;
  }
}

/** The middle stages: `active` and not the default (New). */
function middleOf(rows: StageRow[]): StageRow[] {
  return rows.filter((row) => !isLocked(row));
}

/** Default first, then the middle stages in the given order, then the end stages in their current order. */
function finalOrder(rows: StageRow[], middleIds: string[]): string[] {
  return [
    ...rows.filter((row) => row.isDefault).map((row) => row.id),
    ...middleIds,
    ...rows.filter((row) => !row.isDefault && row.stageType !== 'active').map((row) => row.id),
  ];
}

async function readStages(db: Database, organizationId: string): Promise<Stage[]> {
  return (await listStageRows(db, organizationId)).map(toStage);
}

/** PL-01: position order, no paging. */
export async function listStages(db: Database, access: Access): Promise<Stage[]> {
  return readStages(db, access.organizationId);
}

/** PL-02: a new `active` stage just before Hired, then every position is renumbered. Answers the full list. */
export async function createStage(pool: pg.Pool, { access, userId, meta }: Actor, name: string): Promise<Stage[]> {
  return withTransaction(pool, async (transaction) => {
    const rows = await lockAllStages(transaction, access.organizationId);
    if (rows.length >= MAX_STAGES) throw new AppError('INVALID_STATE', { message: `An organization has at most ${MAX_STAGES} stages.` });
    const stageKey = stageKeyFor(name, new Set(rows.map((row) => row.stageKey)));
    const id = await insertStage(transaction, access.organizationId, stageKey, name);
    await renumberStages(transaction, access.organizationId, finalOrder(rows, [...middleOf(rows).map((row) => row.id), id]));
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'pipeline_stage.created',
      resource: { type: 'pipeline_stage', id },
      metadata: { name, stageKey },
      ...meta,
    });
    return readStages(transaction, access.organizationId);
  });
}

/** PL-03: `name`, `isActive`; never a locked stage; a stage with active applications cannot be disabled. */
export async function changeStage(
  pool: pg.Pool, { access, userId, meta }: Actor, stageId: string, input: { name?: string; isActive?: boolean },
): Promise<Stage> {
  return withTransaction(pool, async (transaction) => {
    const stage = await lockStage(transaction, access.organizationId, stageId);
    if (!stage) throw new AppError('NOT_FOUND');
    if (isLocked(stage)) throw new AppError('INVALID_STATE');

    const changes: { name?: string; isActive?: boolean } = {};
    const audited: Record<string, { from: unknown; to: unknown }> = {};
    if (input.name !== undefined && input.name !== stage.name) {
      changes.name = input.name;
      audited.name = { from: stage.name, to: input.name };
    }
    if (input.isActive !== undefined && input.isActive !== stage.isActive) {
      changes.isActive = input.isActive;
      audited.isActive = { from: stage.isActive, to: input.isActive };
    }
    if (Object.keys(changes).length === 0) return toStage(stage);
    if (changes.isActive === false && (await countActiveApplications(transaction, access.organizationId, stageId)) > 0) {
      throw new AppError('INVALID_STATE', { message: 'Move the applications out of this stage before disabling it.' });
    }

    await updateStage(transaction, access.organizationId, stageId, changes);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'pipeline_stage.updated',
      resource: { type: 'pipeline_stage', id: stageId },
      metadata: { changes: audited },
      ...meta,
    });
    return toStage((await findStage(transaction, access.organizationId, stageId))!);
  });
}

/** PL-04: all middle stages, each once; an outdated list is INVALID_STATE. The same order changes nothing (U-3). */
export async function reorderStages(pool: pg.Pool, { access, userId, meta }: Actor, stageIds: string[]): Promise<Stage[]> {
  return withTransaction(pool, async (transaction) => {
    const rows = await lockAllStages(transaction, access.organizationId);
    const current = middleOf(rows).map((row) => row.id);
    const sameSet = stageIds.length === current.length && new Set(stageIds).size === stageIds.length
      && stageIds.every((id) => current.includes(id));
    if (!sameSet) throw new AppError('INVALID_STATE', { message: 'The list of stages is out of date. Reload and try again.' });
    if (stageIds.every((id, i) => id === current[i])) return readStages(transaction, access.organizationId);

    await renumberStages(transaction, access.organizationId, finalOrder(rows, stageIds));
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'pipeline_stages.reordered',
      resource: { type: 'organization', id: access.organizationId },
      metadata: { from: current, to: stageIds },
      ...meta,
    });
    return readStages(transaction, access.organizationId);
  });
}

/** PL-05: only a middle stage that was never used. A use committed meanwhile is caught by the foreign key (23503). */
export async function removeStage(pool: pg.Pool, { access, userId, meta }: Actor, stageId: string): Promise<void> {
  await withTransaction(pool, async (transaction) => {
    const stage = await lockStage(transaction, access.organizationId, stageId);
    if (!stage) throw new AppError('NOT_FOUND');
    if (isLocked(stage) || stage.used) throw new AppError('INVALID_STATE');
    try {
      await deleteStage(transaction, access.organizationId, stageId);
    } catch (error) {
      // The transaction is rolled back because the error is thrown on (TX-04).
      if ((error as { code?: unknown }).code === '23503') throw new AppError('INVALID_STATE', { cause: error });
      throw error;
    }
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'pipeline_stage.deleted',
      resource: { type: 'pipeline_stage', id: stageId },
      metadata: { name: stage.name, stageKey: stage.stageKey },
      ...meta,
    });
  });
}
