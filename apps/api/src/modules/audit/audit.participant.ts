import type { Transaction } from '../../shared/database/database.js';
import { insertAuditLog } from './audit.repository.js';

export interface AuditEntry {
  organizationId: string | null;
  /** users.id for a customer; null for the system. */
  actorUserId: string | null;
  action: string;
  resource?: { type: string; id: string };
  /** Never passwords, tokens, file contents or provider payloads. */
  metadata?: Record<string, unknown>;
  requestId: string | null;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

/** The calling use case decides when and what to record; the change and its audit row are saved together. */
export async function recordAudit(transaction: Transaction, entry: AuditEntry): Promise<void> {
  await insertAuditLog(transaction, {
    ...entry,
    actorType: entry.actorUserId === null ? 'system' : 'customer_user',
    metadata: entry.metadata ?? {},
  });
}
