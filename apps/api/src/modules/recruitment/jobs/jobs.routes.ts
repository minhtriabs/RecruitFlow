import { Router } from 'express';
import { requirePermission } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import {
  changeJobStatusHandler, createJobHandler, getJobHandler, listJobsHandler, reopenJobHandler, replaceAssignmentsHandler,
  updateJobHandler,
} from './jobs.controller.js';

/** Mounted at /api/v1/orgs/:orgSlug/jobs (zone C3). Endpoints: JB-01 to JB-07 (task T5). */
export function createJobsRouter(dependencies: Dependencies): Router {
  const router = Router({ mergeParams: true });
  router.get('/', requirePermission('job.view'), listJobsHandler(dependencies));
  router.post('/', requirePermission('job.create'), createJobHandler(dependencies));
  router.get('/:id', requirePermission('job.view'), getJobHandler(dependencies));
  router.patch('/:id', requirePermission('job.update'), updateJobHandler(dependencies));
  router.post('/:id/status', requirePermission('job.update'), changeJobStatusHandler(dependencies));
  router.put('/:id/assignments', requirePermission('job.assign'), replaceAssignmentsHandler(dependencies));
  router.post('/:id/reopen', requirePermission('job.reopen'), reopenJobHandler(dependencies));
  return router;
}
