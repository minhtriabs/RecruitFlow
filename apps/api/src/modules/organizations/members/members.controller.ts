import type { Request, RequestHandler, Response } from 'express';
import { getSession } from '../../auth/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { AppError } from '../../../shared/errors.js';
import { readPage } from '../../../shared/http/paging.js';
import { getRequestId } from '../../../shared/http/request-context.js';
import { parseBody, parseId, parseQuery } from '../../../shared/http/validation.js';
import { getAccess } from '../access/access.middleware.js';
import type { RequestMeta } from '../organization/organization.types.js';
import { listMembersQuery, ownershipTransferBody, updateMemberBody } from './members.schemas.js';
import { listMembers, transferOwnership, updateMember } from './members.service.js';

function requestMeta(req: Request, res: Response): RequestMeta {
  return { requestId: getRequestId(res), ipAddress: req.ip, userAgent: req.get('user-agent') };
}

/** MB-01 `GET /o/members`. */
export function listMembersHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const query = parseQuery(req, listMembersQuery);
    const page = await listMembers(pool, getAccess(res), { status: query.status, role: query.role, q: query.q }, readPage(query));
    res.json({ data: page.items, page: { nextCursor: page.nextCursor } });
  };
}

/** MB-02 `PATCH /o/members/{membershipId}`. */
export function updateMemberHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const targetId = parseId(req, 'membershipId');
    const input = parseBody(req, updateMemberBody);
    if (input.role === undefined && input.status === undefined) {
      throw new AppError('VALIDATION_FAILED', { fields: { request: 'REQUIRED' } });
    }
    const changes = {
      ...(input.role !== undefined && { role: input.role }),
      ...(input.status !== undefined && { status: input.status }),
    };
    const member = await updateMember(pool, getAccess(res), getSession(res).userId, targetId, changes, requestMeta(req, res));
    res.json({ data: member });
  };
}

/** MB-04 `POST /o/ownership-transfer`. The Owner check runs on the route. */
export function transferOwnershipHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const { toMembershipId } = parseBody(req, ownershipTransferBody);
    res.json({ data: await transferOwnership(pool, getAccess(res), getSession(res).userId, toMembershipId, requestMeta(req, res)) });
  };
}
