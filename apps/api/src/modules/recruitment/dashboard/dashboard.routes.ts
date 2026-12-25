import { Router, type RequestHandler } from 'express';
import { getAccess, requirePermission } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { getDashboard } from './dashboard.service.js';

/** DB-01 `GET /o/dashboard`. */
function dashboardHandler({ pool }: Dependencies): RequestHandler {
  return async (_req, res) => {
    res.json({ data: await getDashboard(pool, getAccess(res)) });
  };
}

/** Mounted at /api/v1/orgs/:orgSlug/dashboard (zone C3). Endpoint: DB-01 (task T7); needs the three view permissions. */
export function createDashboardRouter(dependencies: Dependencies): Router {
  const router = Router({ mergeParams: true });
  router.get('/', requirePermission('job.view'), requirePermission('application.view'), requirePermission('interview.view'), dashboardHandler(dependencies));
  return router;
}
