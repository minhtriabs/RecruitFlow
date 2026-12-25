import type { Access } from '../../organizations/index.js';
import type { Database } from '../../../shared/database/database.js';
import { candidateScopeOf } from '../candidates/candidates.service.js';
import { countActiveByStage, countOpenJobs, listUpcomingInterviews } from './dashboard.repository.js';

/** DB-01 (T7-11): read only, no cache (S4-5), everything inside the caller's scope. */
export async function getDashboard(db: Database, access: Access) {
  const scope = candidateScopeOf(access);
  const [openJobs, activeByStage, upcomingInterviews] = await Promise.all([
    countOpenJobs(db, access.organizationId, scope),
    countActiveByStage(db, access.organizationId, scope),
    listUpcomingInterviews(db, access.organizationId, scope),
  ]);
  return { openJobs, activeByStage, upcomingInterviews };
}
