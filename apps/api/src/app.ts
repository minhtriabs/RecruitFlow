import express, { Router, type Express } from 'express';
import { createAuthRouter, requireSession } from './modules/auth/index.js';
import { createBillingRouter, createWebhooksRouter, getMemberCapacity, requireTrialOrPlan } from './modules/billing/index.js';
import { createInterviewsRouter } from './modules/interviews/index.js';
import {
  createInvitationResponseRouter,
  createInvitationsRouter,
  createMeRouter,
  createMembersRouter,
  createOrganizationCreateRouter,
  createOrganizationMeRouter,
  createOrganizationSettingsRouter,
  createSuspensionRouter,
  requireMembership,
  requireOrganizationNotSuspended,
} from './modules/organizations/index.js';
import {
  createApplicationsRouter,
  createCandidatesRouter,
  createDashboardRouter,
  createJobsRouter,
  createPipelineStagesRouter,
  provisionDefaultStages,
} from './modules/recruitment/index.js';
import type { Dependencies } from './shared/dependencies.js';
import { errorHandler, notFound } from './shared/http/error-handler.js';
import { logError } from './shared/logger.js';
import { checkOrigin } from './shared/http/origin.js';
import { requestContext } from './shared/http/request-context.js';

/**
 * Zone C of contracts/09-router-groups.md. The order is a security rule: each check protects everything below it,
 * so a router added at the end is protected by all of them.
 */
function createOrganizationRouter(dependencies: Dependencies): Router {
  const router = Router({ mergeParams: true });
  router.use(requireSession(dependencies), requireMembership(dependencies));

  // C1: members, also while the organization is suspended.
  router.use('/suspension', createSuspensionRouter(dependencies));

  // C2: the organization is not suspended. Works without a plan, so that people can buy one.
  router.use(requireOrganizationNotSuspended);
  router.use('/me', createOrganizationMeRouter(dependencies));
  router.use(createBillingRouter(dependencies));

  // C3: a trial or plan is in force.
  router.use(requireTrialOrPlan(dependencies));
  router.use(createOrganizationSettingsRouter(dependencies));
  router.use(createMembersRouter(dependencies));
  // Second module wiring (ARCHITECTURE §2, T4-3): invitations need the member capacity of billing.
  router.use('/invitations', createInvitationsRouter(dependencies, { getMemberCapacity }));
  router.use('/jobs', createJobsRouter(dependencies));
  router.use('/pipeline-stages', createPipelineStagesRouter(dependencies));
  router.use('/candidates', createCandidatesRouter(dependencies));
  router.use('/applications', createApplicationsRouter(dependencies));
  router.use('/dashboard', createDashboardRouter(dependencies));
  router.use('/interviews', createInterviewsRouter(dependencies));
  return router;
}

export function createApp(dependencies: Dependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestContext);

  // For monitoring. 503 means "temporarily unable to serve", not a mistake in the code.
  app.get('/health', async (_req, res) => {
    try {
      await dependencies.pool.query('SELECT 1');
      res.json({ data: { status: 'ok' } });
    } catch (error) {
      logError('health_check_failed', error);
      res.status(503).json({ data: { status: 'unavailable' } });
    }
  });

  // Zone B: payment providers. Before the JSON and Origin checks, because signatures need the raw body.
  app.use('/api/v1/webhooks', createWebhooksRouter(dependencies));

  app.use(checkOrigin(dependencies.config.webOrigins), express.json({ limit: '100kb' }));

  // Zone A: visitors and signed-in users outside an organization. Open by default: a route that needs a
  // signed-in user says so, except /me, where every route does and the check is attached here.
  app.use('/api/v1/auth', createAuthRouter(dependencies));
  app.use('/api/v1/me', requireSession(dependencies), createMeRouter(dependencies));
  // The only module wiring done here: creating an organization needs the default stages of recruitment (ARCHITECTURE §2, T3).
  app.use('/api/v1/organizations', createOrganizationCreateRouter(dependencies, { provisionDefaultStages }));
  app.use('/api/v1/invitations', createInvitationResponseRouter(dependencies, { getMemberCapacity }));

  // Zone C: members of one organization.
  app.use('/api/v1/orgs/:orgSlug', createOrganizationRouter(dependencies));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
