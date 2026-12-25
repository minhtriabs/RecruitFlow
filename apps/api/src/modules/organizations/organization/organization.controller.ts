import type { Request, RequestHandler, Response } from 'express';
import { getSession, setSessionCookie } from '../../auth/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { AppError } from '../../../shared/errors.js';
import { getRequestId } from '../../../shared/http/request-context.js';
import { parseBody } from '../../../shared/http/validation.js';
import { getAccess } from '../access/access.middleware.js';
import { createOrganizationBody, registerBody, updateOrganizationBody } from './organization.schemas.js';
import {
  createOrganization,
  getOrganization,
  getOrganizationMe,
  getSuspensionNotice,
  registerOrganization,
  updateOrganization,
} from './organization.service.js';
import type { OrganizationCreateParticipants, RequestMeta } from './organization.types.js';

function requestMeta(req: Request, res: Response): RequestMeta {
  return { requestId: getRequestId(res), ipAddress: req.ip, userAgent: req.get('user-agent') };
}

/** OR-01 `POST /organizations/register`. Public; answers with the new session cookie. */
export function registerHandler({ pool }: Dependencies, participants: OrganizationCreateParticipants): RequestHandler {
  return async (req, res) => {
    const input = parseBody(req, registerBody);
    const { token, user, organization } = await registerOrganization(pool, participants, input, requestMeta(req, res));
    setSessionCookie(res, token);
    res.status(201).json({ data: { user, organization } });
  };
}

/** OR-02 `POST /organizations`. The session check runs on the route. */
export function createOrganizationHandler({ pool }: Dependencies, participants: OrganizationCreateParticipants): RequestHandler {
  return async (req, res) => {
    const input = parseBody(req, createOrganizationBody);
    const organization = await createOrganization(pool, participants, getSession(res).userId, input, requestMeta(req, res));
    res.status(201).json({ data: organization });
  };
}

/** OR-03 `GET /o/me`. */
export function getOrganizationMeHandler({ pool }: Dependencies): RequestHandler {
  return async (_req, res) => {
    res.json({ data: await getOrganizationMe(pool, getAccess(res)) });
  };
}

/** OR-04 `GET /o`. */
export function getOrganizationHandler({ pool }: Dependencies): RequestHandler {
  return async (_req, res) => {
    res.json({ data: await getOrganization(pool, getAccess(res).organizationId) });
  };
}

/** OR-05 `PATCH /o`. */
export function updateOrganizationHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const input = parseBody(req, updateOrganizationBody);
    // Nothing to change is a client mistake (contracts/01 §7, U-1).
    if (input.name === undefined && input.timezone === undefined) {
      throw new AppError('VALIDATION_FAILED', { fields: { request: 'REQUIRED' } });
    }
    const changes = {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.timezone !== undefined && { timezone: input.timezone }),
    };
    const organization = await updateOrganization(pool, getAccess(res), getSession(res).userId, changes, requestMeta(req, res));
    res.json({ data: organization });
  };
}

/** OR-06 `GET /o/suspension`. Reachable while the organization is suspended (zone C1). */
export function getSuspensionHandler({ pool, config }: Dependencies): RequestHandler {
  return async (_req, res) => {
    res.json({ data: await getSuspensionNotice(pool, getAccess(res), config.supportContact) });
  };
}
