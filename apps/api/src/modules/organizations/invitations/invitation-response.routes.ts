import { Router } from 'express';
import { readOptionalSession } from '../../auth/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { acceptInvitationHandler, declineInvitationHandler, lookupInvitationHandler } from './invitations.controller.js';
import type { InvitationParticipants } from './invitations.types.js';

/**
 * Mounted at /api/v1/invitations (zone A, public). Endpoints: IV-04 to IV-06 (task T4).
 * IV-05 reads the session when there is one (an existing account must be signed in, T4-16).
 */
export function createInvitationResponseRouter(dependencies: Dependencies, participants: InvitationParticipants): Router {
  const router = Router();
  router.post('/lookup', lookupInvitationHandler(dependencies));
  router.post('/accept', readOptionalSession(dependencies), acceptInvitationHandler(dependencies, participants));
  router.post('/decline', declineInvitationHandler(dependencies));
  return router;
}
