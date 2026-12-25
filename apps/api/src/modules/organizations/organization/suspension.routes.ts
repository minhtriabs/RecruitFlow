import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { getSuspensionHandler } from './organization.controller.js';

/**
 * Mounted at /api/v1/orgs/:orgSlug/suspension (zone C1, also while suspended). Endpoint: OR-06 (task T3).
 * The role check is in the service, because the answer to other members depends on the state (T3-2).
 */
export function createSuspensionRouter(dependencies: Dependencies): Router {
  const router = Router();
  router.get('/', getSuspensionHandler(dependencies));
  return router;
}
