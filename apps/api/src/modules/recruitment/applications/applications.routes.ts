import { Router } from 'express';
import { requirePermission } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import {
  createApplicationHandler, endHandler, historyHandler, listApplicationsHandler, moveHandler, restoreHandler,
  updateApplicationHandler,
} from './applications.controller.js';

/** Mounted at /api/v1/orgs/:orgSlug/applications (zone C3). Endpoints: AP-01 to AP-09 (task T7). */
export function createApplicationsRouter(dependencies: Dependencies): Router {
  const router = Router({ mergeParams: true });
  router.get('/', requirePermission('application.view'), listApplicationsHandler(dependencies));
  router.post('/', requirePermission('application.create'), createApplicationHandler(dependencies));
  router.get('/:id/history', requirePermission('application.view'), historyHandler(dependencies));
  router.post('/:id/move', requirePermission('application.move_stage'), moveHandler(dependencies));
  router.post('/:id/reject', requirePermission('application.reject'), endHandler(dependencies, 'rejected'));
  router.post('/:id/withdraw', requirePermission('application.withdraw'), endHandler(dependencies, 'withdrawn'));
  // T7-2, T7-3: hiring has its own endpoint and uses application.move_stage.
  router.post('/:id/hire', requirePermission('application.move_stage'), endHandler(dependencies, 'hired'));
  router.patch('/:id', requirePermission('application.update'), updateApplicationHandler(dependencies));
  router.post('/:id/restore', requirePermission('application.restore'), restoreHandler(dependencies));
  return router;
}
