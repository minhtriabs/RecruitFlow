import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';

/** Mounted at /api/v1/orgs/:orgSlug/interviews. Endpoints: IN-01 to IN-07, FB-01 to FB-03 (task T8). */
export function createInterviewsRouter(_dependencies: Dependencies): Router {
  return Router();
}
