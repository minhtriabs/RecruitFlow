import type { Transaction } from '../../../shared/database/database.js';

// The same seven stages as database/seeds/002_organization_pipeline_provisioning.sql. Change both together.
const DEFAULT_STAGES = [
  { key: 'new', name: 'New', position: 10, type: 'active', isDefault: true },
  { key: 'screening', name: 'Screening', position: 20, type: 'active', isDefault: false },
  { key: 'interview', name: 'Interview', position: 30, type: 'active', isDefault: false },
  { key: 'offer', name: 'Offer', position: 40, type: 'active', isDefault: false },
  { key: 'hired', name: 'Hired', position: 50, type: 'hired', isDefault: false },
  { key: 'rejected', name: 'Rejected', position: 60, type: 'rejected', isDefault: false },
  { key: 'withdrawn', name: 'Withdrawn', position: 70, type: 'withdrawn', isDefault: false },
] as const;

/**
 * Gives a new organization its pipeline, inside the transaction that creates the organization (OR-01, OR-02).
 * `organizations` receives this function from app.ts instead of importing `recruitment` (ARCHITECTURE §2).
 */
export async function provisionDefaultStages(transaction: Transaction, organizationId: string): Promise<void> {
  await transaction.query(
    `INSERT INTO pipeline_stages (organization_id, stage_key, name, position, stage_type, is_default, is_active)
     SELECT $1, s.key, s.name, s.position, s.type, s.is_default, TRUE
     FROM unnest($2::text[], $3::text[], $4::int[], $5::text[], $6::boolean[]) AS s(key, name, position, type, is_default)`,
    [
      organizationId,
      DEFAULT_STAGES.map((stage) => stage.key),
      DEFAULT_STAGES.map((stage) => stage.name),
      DEFAULT_STAGES.map((stage) => stage.position),
      DEFAULT_STAGES.map((stage) => stage.type),
      DEFAULT_STAGES.map((stage) => stage.isDefault),
    ],
  );
}
