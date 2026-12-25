import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { requirePermission } from '../access/access.middleware.js';
import { createInvitationHandler, listInvitationsHandler, revokeInvitationHandler } from './invitations.controller.js';
import type { InvitationParticipants } from './invitations.types.js';

/**
 * Mounted at /api/v1/orgs/:orgSlug/invitations (zone C3). Endpoints: IV-01 to IV-03 (task T4).
 * `participants` comes from app.ts: the member capacity of `billing` (T4-3, ARCHITECTURE §2).
 */
export function createInvitationsRouter(dependencies: Dependencies, participants: InvitationParticipants): Router {
  const router = Router({ mergeParams: true });
  router.get('/', requirePermission('membership.view'), listInvitationsHandler(dependencies));
  router.post('/', requirePermission('membership.invite'), createInvitationHandler(dependencies, participants));
  router.post('/:id/revoke', requirePermission('membership.invite'), revokeInvitationHandler(dependencies));
  return router;
}
