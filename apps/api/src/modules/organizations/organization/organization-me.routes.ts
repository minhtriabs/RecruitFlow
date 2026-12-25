import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { getOrganizationMeHandler } from './organization.controller.js';

/** Mounted at /api/v1/orgs/:orgSlug/me (zone C2). Endpoint: OR-03 (task T3). Every member may call it. */
export function createOrganizationMeRouter(dependencies: Dependencies): Router {
  const router = Router();
  router.get('/', getOrganizationMeHandler(dependencies));
  return router;
}
