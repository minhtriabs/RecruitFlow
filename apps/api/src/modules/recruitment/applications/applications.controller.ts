import type { Request, RequestHandler, Response } from 'express';
import { getSession } from '../../auth/index.js';
import { getAccess } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { readPage } from '../../../shared/http/paging.js';
import { getRequestId } from '../../../shared/http/request-context.js';
import { parseBody, parseId, parseQuery } from '../../../shared/http/validation.js';
import {
  createApplicationBody, historyQuery, listApplicationsQuery, moveBody, optionalReasonBody, rejectBody, restoreBody,
  updateApplicationBody,
} from './applications.schemas.js';
import {
  createApplication, endApplication, getHistory, listApplications, moveApplication, restoreApplication, updateApplication,
} from './applications.service.js';
import type { Actor, Ending } from './applications.types.js';

function actorOf(req: Request, res: Response): Actor {
  return {
    access: getAccess(res),
    userId: getSession(res).userId,
    meta: { requestId: getRequestId(res), ipAddress: req.ip, userAgent: req.get('user-agent') },
  };
}

/** AP-01 `GET /o/applications`. */
export function listApplicationsHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const query = parseQuery(req, listApplicationsQuery);
    const page = await listApplications(pool, getAccess(res), { jobId: query.jobId, candidateId: query.candidateId, status: query.status }, readPage(query));
    res.json({ data: page.items, page: { nextCursor: page.nextCursor } });
  };
}

/** AP-02 `POST /o/applications`. */
export function createApplicationHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const input = parseBody(req, createApplicationBody);
    res.status(201).json({ data: await createApplication(pool, actorOf(req, res), input) });
  };
}

/** AP-03 `GET /o/applications/{id}/history`. */
export function historyHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const applicationId = parseId(req);
    const page = await getHistory(pool, getAccess(res), applicationId, readPage(parseQuery(req, historyQuery)));
    res.json({ data: page.items, page: { nextCursor: page.nextCursor } });
  };
}

/** AP-04 `POST /o/applications/{id}/move`. */
export function moveHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const applicationId = parseId(req);
    const input = parseBody(req, moveBody);
    res.json({ data: await moveApplication(pool, actorOf(req, res), applicationId, input) });
  };
}

/** AP-05 reject, AP-06 withdraw, AP-09 hire. */
export function endHandler({ pool }: Dependencies, ending: Ending): RequestHandler {
  return async (req, res) => {
    const applicationId = parseId(req);
    const input = parseBody(req, ending === 'rejected' ? rejectBody : optionalReasonBody);
    res.json({ data: await endApplication(pool, actorOf(req, res), applicationId, ending, input) });
  };
}

/** AP-07 `PATCH /o/applications/{id}`. */
export function updateApplicationHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const applicationId = parseId(req);
    const input = parseBody(req, updateApplicationBody);
    res.json({ data: await updateApplication(pool, actorOf(req, res), applicationId, input) });
  };
}

/** AP-08 `POST /o/applications/{id}/restore`. */
export function restoreHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const applicationId = parseId(req);
    const input = parseBody(req, restoreBody);
    res.json({ data: await restoreApplication(pool, actorOf(req, res), applicationId, input) });
  };
}
