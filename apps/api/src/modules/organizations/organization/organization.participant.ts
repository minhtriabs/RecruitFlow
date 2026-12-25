import type { Transaction } from '../../../shared/database/database.js';
import { lockOrganization } from './organization.repository.js';

/**
 * Locks the organization row in the caller's transaction (`SELECT ... FOR UPDATE`), so that limit checks of one
 * organization run one after another (T4-4 for members, T5-1 for open jobs). Lock it before any other row.
 */
export async function lockOrganizationRow(transaction: Transaction, organizationId: string): Promise<void> {
  if (!(await lockOrganization(transaction, organizationId))) throw new Error('The organization of the membership check was not found');
}
