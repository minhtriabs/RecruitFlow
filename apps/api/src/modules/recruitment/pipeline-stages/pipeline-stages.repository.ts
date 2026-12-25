import type { Database, Transaction } from '../../../shared/database/database.js';
import type { StageType } from './pipeline-stages.types.js';

export interface StageRow {
  id: string;
  stageKey: string;
  name: string;
  position: number;
  stageType: StageType;
  isDefault: boolean;
  isActive: boolean;
}

const STAGE_COLUMNS = `s.id, s.stage_key AS "stageKey", s.name, s.position, s.stage_type AS "stageType",
  s.is_default AS "isDefault", s.is_active AS "isActive"`;

const USED = `(EXISTS (SELECT 1 FROM applications a WHERE a.organization_id = s.organization_id AND a.stage_id = s.id)
  OR EXISTS (SELECT 1 FROM application_stage_history h
             WHERE h.organization_id = s.organization_id AND (h.to_stage_id = s.id OR h.from_stage_id = s.id)))`;

/** PL-01: every stage in position order, with whether it was ever used. */
export async function listStages(db: Database, organizationId: string): Promise<(StageRow & { used: boolean })[]> {
  const result = await db.query<StageRow & { used: boolean }>(
    `SELECT ${STAGE_COLUMNS}, ${USED} AS used FROM pipeline_stages s WHERE s.organization_id = $1 ORDER BY s.position`,
    [organizationId],
  );
  return result.rows;
}

/** Locks every stage of the organization in position order (PL-02, PL-04). */
export async function lockAllStages(transaction: Transaction, organizationId: string): Promise<StageRow[]> {
  const result = await transaction.query<StageRow>(
    `SELECT ${STAGE_COLUMNS} FROM pipeline_stages s WHERE s.organization_id = $1 ORDER BY s.position FOR UPDATE`,
    [organizationId],
  );
  return result.rows;
}

export async function lockStage(transaction: Transaction, organizationId: string, stageId: string): Promise<(StageRow & { used: boolean }) | null> {
  const locked = await transaction.query<StageRow>(
    `SELECT ${STAGE_COLUMNS} FROM pipeline_stages s WHERE s.organization_id = $1 AND s.id = $2 FOR UPDATE`,
    [organizationId, stageId],
  );
  if (!locked.rows[0]) return null;
  const used = await transaction.query<{ used: boolean }>(
    `SELECT ${USED} AS used FROM pipeline_stages s WHERE s.organization_id = $1 AND s.id = $2`,
    [organizationId, stageId],
  );
  return { ...locked.rows[0], used: used.rows[0]!.used };
}

export async function findStage(db: Database, organizationId: string, stageId: string): Promise<(StageRow & { used: boolean }) | null> {
  const result = await db.query<StageRow & { used: boolean }>(
    `SELECT ${STAGE_COLUMNS}, ${USED} AS used FROM pipeline_stages s WHERE s.organization_id = $1 AND s.id = $2`,
    [organizationId, stageId],
  );
  return result.rows[0] ?? null;
}

export async function countActiveApplications(transaction: Transaction, organizationId: string, stageId: string): Promise<number> {
  const result = await transaction.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM applications WHERE organization_id = $1 AND stage_id = $2 AND status = 'active'`,
    [organizationId, stageId],
  );
  return result.rows[0]!.count;
}

/**
 * Gives every stage its final position (10, 20, ...) in the given order. Positions are unique and never negative,
 * so the rows first move above every value in use, then to the final values (contract 04 PL-04).
 */
export async function renumberStages(transaction: Transaction, organizationId: string, orderedIds: string[]): Promise<void> {
  await transaction.query(
    `UPDATE pipeline_stages SET position = position + 1000000, updated_at = now() WHERE organization_id = $1`,
    [organizationId],
  );
  await transaction.query(
    `UPDATE pipeline_stages s SET position = o.ord * 10
     FROM unnest($2::uuid[]) WITH ORDINALITY AS o(id, ord)
     WHERE s.organization_id = $1 AND s.id = o.id`,
    [organizationId, orderedIds],
  );
}

/** PL-02: inserted at a free high position; renumberStages then places it. */
export async function insertStage(transaction: Transaction, organizationId: string, stageKey: string, name: string): Promise<string> {
  const result = await transaction.query<{ id: string }>(
    `INSERT INTO pipeline_stages (organization_id, stage_key, name, position, stage_type, is_default, is_active)
     SELECT $1, $2, $3, COALESCE(max(position), 0) + 1, 'active', FALSE, TRUE FROM pipeline_stages WHERE organization_id = $1
     RETURNING id`,
    [organizationId, stageKey, name],
  );
  return result.rows[0]!.id;
}

export async function updateStage(
  transaction: Transaction, organizationId: string, stageId: string, changes: { name?: string; isActive?: boolean },
): Promise<void> {
  await transaction.query(
    `UPDATE pipeline_stages SET name = COALESCE($3::text, name), is_active = COALESCE($4::boolean, is_active), updated_at = now()
     WHERE organization_id = $1 AND id = $2`,
    [organizationId, stageId, changes.name ?? null, changes.isActive ?? null],
  );
}

export async function deleteStage(transaction: Transaction, organizationId: string, stageId: string): Promise<void> {
  await transaction.query('DELETE FROM pipeline_stages WHERE organization_id = $1 AND id = $2', [organizationId, stageId]);
}

