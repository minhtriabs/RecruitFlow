import type { Database } from '../../../shared/database/database.js';
import { findMemberSummaries as findSummaryRows } from './members.repository.js';
import type { MembershipStatus } from './members.types.js';

export interface MemberSummary {
  membershipId: string;
  displayName: string;
  status: MembershipStatus;
}

/**
 * For `recruitment` (T5: job assignees, JB-01 to JB-07). Names and statuses of the given memberships of one
 * organization; IDs of another organization or unknown IDs are left out.
 */
export async function findMemberSummaries(db: Database, organizationId: string, membershipIds: string[]): Promise<MemberSummary[]> {
  return findSummaryRows(db, organizationId, [...new Set(membershipIds)]);
}
