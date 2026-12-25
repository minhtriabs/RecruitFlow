import { Router } from 'express';
import type { Dependencies } from '../../shared/dependencies.js';

/** Mounted at /api/v1/orgs/:orgSlug. Endpoints: PN-01, SB-01 to SB-06, NV-01, NV-02, PY-01, PY-02 under /plans, /subscription, /trial, /invoices and /payment-attempts (tasks T9 and T10). */
export function createBillingRouter(_dependencies: Dependencies): Router {
  return Router();
}
