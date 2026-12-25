import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { requireOwner, requirePermission } from '../access/access.middleware.js';
import { listMembersHandler, transferOwnershipHandler, updateMemberHandler } from './members.controller.js';

/** Mounted at /api/v1/orgs/:orgSlug (zone C3). Endpoints: MB-01, MB-02, MB-04 (task T4; MB-03 removed by T4-2a). */
export function createMembersRouter(dependencies: Dependencies): Router {
  const router = Router({ mergeParams: true });
  router.get('/members', requirePermission('membership.view'), listMembersHandler(dependencies));
  router.patch('/members/:membershipId', requirePermission('membership.manage'), updateMemberHandler(dependencies));
  router.post('/ownership-transfer', requireOwner, transferOwnershipHandler(dependencies));
  return router;
}
