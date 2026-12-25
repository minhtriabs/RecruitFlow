import { Router } from 'express';
import { requirePermission } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import {
  changeStageHandler, createStageHandler, listStagesHandler, removeStageHandler, reorderStagesHandler,
} from './pipeline-stages.controller.js';

/** Mounted at /api/v1/orgs/:orgSlug/pipeline-stages (zone C3). Endpoints: PL-01 to PL-05 (task T5). */
export function createPipelineStagesRouter(dependencies: Dependencies): Router {
  const router = Router({ mergeParams: true });
  router.get('/', requirePermission('application.view'), listStagesHandler(dependencies));
  router.post('/', requirePermission('pipeline.manage'), createStageHandler(dependencies));
  // Before '/:id', so that "order" is never read as an ID.
  router.put('/order', requirePermission('pipeline.manage'), reorderStagesHandler(dependencies));
  router.patch('/:id', requirePermission('pipeline.manage'), changeStageHandler(dependencies));
  router.delete('/:id', requirePermission('pipeline.manage'), removeStageHandler(dependencies));
  return router;
}
