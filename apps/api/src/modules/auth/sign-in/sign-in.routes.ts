import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { signInHandler, signOutHandler } from './sign-in.controller.js';

/** Mounted at /api/v1/auth. Endpoints: ID-01, ID-02 (task T2); ID-04 to ID-07 later. Both are public. */
export function createAuthRouter(dependencies: Dependencies): Router {
  const router = Router();
  router.post('/sign-in', signInHandler(dependencies));
  router.post('/sign-out', signOutHandler(dependencies));
  return router;
}
