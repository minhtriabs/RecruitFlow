import type { RequestHandler } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { getAccess } from '../../organizations/index.js';
import { assertPlanAccess } from './plan-access.service.js';

export function requireTrialOrPlan({ pool }: Dependencies): RequestHandler {
  return async (_req, res, next) => {
    await assertPlanAccess(pool, getAccess(res).organizationId);
    next();
  };
}
