import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { getMeHandler } from './me.controller.js';

/** Mounted at /api/v1/me behind requireSession. Endpoint: ID-03 (task T2). Lives here because the answer includes the organizations. */
export function createMeRouter(dependencies: Dependencies): Router {
  const router = Router();
  router.get('/', getMeHandler(dependencies));
  return router;
}
