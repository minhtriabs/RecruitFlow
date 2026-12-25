import { Router } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';

/** Mounted at /api/v1/webhooks. Endpoints: WH-01, WH-02; no cookie, JSON or Origin check runs before it (task T11). */
export function createWebhooksRouter(_dependencies: Dependencies): Router {
  return Router();
}
