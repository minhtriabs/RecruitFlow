import type { RequestHandler, Response } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { AppError } from '../../../shared/errors.js';
import { getSession } from '../../auth/index.js';
import { resolveAccess } from './access.service.js';
import type { Access } from './access.types.js';

export function requireMembership({ pool }: Dependencies): RequestHandler {
  return async (req, res, next) => {
    const slug = req.params.orgSlug;
    if (typeof slug !== 'string') throw new Error('requireMembership needs the :orgSlug path parameter');
    res.locals.access = await resolveAccess(pool, slug, getSession(res).userId);
    next();
  };
}

export function getAccess(res: Response): Access {
  const access = res.locals.access as Access | undefined;
  if (!access) throw new Error('requireMembership must run before getAccess');
  return access;
}

export const requireOrganizationNotSuspended: RequestHandler = (_req, res, next) => {
  if (getAccess(res).organizationStatus === 'suspended') throw new AppError('ORGANIZATION_SUSPENDED');
  next();
};

export function requirePermission(permission: string): RequestHandler {
  return (_req, res, next) => {
    if (!getAccess(res).permissions.has(permission)) throw new AppError('PERMISSION_DENIED');
    next();
  };
}

export const requireOwner: RequestHandler = (_req, res, next) => {
  if (getAccess(res).role !== 'owner') throw new AppError('PERMISSION_DENIED');
  next();
};
