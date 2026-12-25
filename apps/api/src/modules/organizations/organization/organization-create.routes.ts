import { Router } from 'express';
import { requireSession } from '../../auth/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { createOrganizationHandler, registerHandler } from './organization.controller.js';
import type { OrganizationCreateParticipants } from './organization.types.js';

/**
 * Mounted at /api/v1/organizations. Endpoints: OR-01 (public), OR-02 (signed in) (task T3).
 * `participants` comes from app.ts: the default pipeline stages of `recruitment` (ARCHITECTURE §2).
 */
export function createOrganizationCreateRouter(dependencies: Dependencies, participants: OrganizationCreateParticipants): Router {
  const router = Router();
  router.post('/register', registerHandler(dependencies, participants));
  router.post('/', requireSession(dependencies), createOrganizationHandler(dependencies, participants));
  return router;
}
