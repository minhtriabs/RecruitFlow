import type { Request, RequestHandler, Response } from 'express';
import { findSession, getSession, setSessionCookie } from '../../auth/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { AppError } from '../../../shared/errors.js';
import { readPage } from '../../../shared/http/paging.js';
import { getRequestId } from '../../../shared/http/request-context.js';
import { parseBody, parseId, parseQuery } from '../../../shared/http/validation.js';
import { getAccess } from '../access/access.middleware.js';
import type { RequestMeta } from '../organization/organization.types.js';
import { createDevFileMailer } from './invitation.mailer.js';
import { acceptInvitationBody, createInvitationBody, listInvitationsQuery, tokenBody } from './invitations.schemas.js';
import {
  acceptInvitation, createInvitation, declineInvitation, listInvitations, lookupInvitation, revokeInvitation,
} from './invitations.service.js';
import type { InvitationParticipants } from './invitations.types.js';

function requestMeta(req: Request, res: Response): RequestMeta {
  return { requestId: getRequestId(res), ipAddress: req.ip, userAgent: req.get('user-agent') };
}

/** IV-01 `GET /o/invitations`. */
export function listInvitationsHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const query = parseQuery(req, listInvitationsQuery);
    const page = await listInvitations(pool, getAccess(res), query.status, readPage(query));
    res.json({ data: page.items, page: { nextCursor: page.nextCursor } });
  };
}

/** IV-02 `POST /o/invitations`. */
export function createInvitationHandler({ pool, config }: Dependencies, participants: InvitationParticipants): RequestHandler {
  const mailer = createDevFileMailer(config.devMailDir);
  // T4-9: the token goes after "#", so the web server never logs it.
  const acceptUrl = `${config.webOrigins[0]}/accept-invitation`;
  return async (req, res) => {
    const input = parseBody(req, createInvitationBody);
    const access = getAccess(res);
    // Q-10: only the Organization Owner invites an Organization Admin.
    if (input.role === 'admin' && access.role !== 'owner') throw new AppError('PERMISSION_DENIED');
    const invitation = await createInvitation(
      pool, participants, mailer, acceptUrl, access, getSession(res).userId, input, requestMeta(req, res),
    );
    res.status(201).json({ data: invitation });
  };
}

/** IV-03 `POST /o/invitations/{id}/revoke`. */
export function revokeInvitationHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const invitationId = parseId(req);
    res.json({ data: await revokeInvitation(pool, getAccess(res), getSession(res).userId, invitationId, requestMeta(req, res)) });
  };
}

/** IV-04 `POST /invitations/lookup`. Public. */
export function lookupInvitationHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const { token } = parseBody(req, tokenBody);
    res.json({ data: await lookupInvitation(pool, token) });
  };
}

/** IV-05 `POST /invitations/accept`. Public; a signed-in caller is recognised for an existing account (T4-16). */
export function acceptInvitationHandler({ pool }: Dependencies, participants: InvitationParticipants): RequestHandler {
  return async (req, res) => {
    const input = parseBody(req, acceptInvitationBody);
    const result = await acceptInvitation(pool, participants, findSession(res)?.userId, input, requestMeta(req, res));
    if (result.sessionToken !== undefined) setSessionCookie(res, result.sessionToken);
    res.json({ data: { organization: result.organization } });
  };
}

/** IV-06 `POST /invitations/decline`. Public. */
export function declineInvitationHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const { token } = parseBody(req, tokenBody);
    await declineInvitation(pool, token);
    res.status(204).end();
  };
}
