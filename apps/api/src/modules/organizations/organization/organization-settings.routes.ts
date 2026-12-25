import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { requirePermission } from '../access/access.middleware.js';
import { getOrganizationHandler, updateOrganizationHandler } from './organization.controller.js';

/** Mounted at /api/v1/orgs/:orgSlug (zone C3). Endpoints: OR-04, OR-05 (task T3). */
export function createOrganizationSettingsRouter(dependencies: Dependencies): Router {
  const router = Router();
  router.get('/', requirePermission('organization.view'), getOrganizationHandler(dependencies));
  router.patch('/', requirePermission('organization.update'), updateOrganizationHandler(dependencies));
  return router;
}
