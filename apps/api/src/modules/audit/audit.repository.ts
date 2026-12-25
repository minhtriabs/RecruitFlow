import type { Transaction } from '../../shared/database/database.js';

export interface AuditLogRow {
  organizationId: string | null;
  actorType: 'customer_user' | 'system';
  actorUserId: string | null;
  action: string;
  resource?: { type: string; id: string };
  metadata: Record<string, unknown>;
  requestId: string | null;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

export async function insertAuditLog(transaction: Transaction, row: AuditLogRow): Promise<void> {
  await transaction.query(
    `INSERT INTO audit_logs (organization_id, actor_type, actor_id, action, resource_type, resource_id,
                             metadata, correlation_id, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      row.organizationId,
      row.actorType,
      row.actorUserId,
      row.action,
      row.resource?.type ?? null,
      row.resource?.id ?? null,
      JSON.stringify(row.metadata),
      row.requestId,
      row.ipAddress ?? null,
      row.userAgent ?? null,
    ],
  );
}
