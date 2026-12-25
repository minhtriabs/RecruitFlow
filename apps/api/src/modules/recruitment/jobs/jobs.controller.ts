import type { Request, RequestHandler, Response } from 'express';
import { getSession } from '../../auth/index.js';
import { getAccess } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { AppError } from '../../../shared/errors.js';
import { readPage } from '../../../shared/http/paging.js';
import { getRequestId } from '../../../shared/http/request-context.js';
import { parseBody, parseId, parseQuery } from '../../../shared/http/validation.js';
import { assignmentsBody, changeJobStatusBody, createJobBody, listJobsQuery, reopenJobBody, updateJobBody } from './jobs.schemas.js';
import { changeJobStatus, createJob, getJob, listJobs, reopenJob, replaceAssignments, updateJob } from './jobs.service.js';

function actorOf(req: Request, res: Response) {
  return {
    access: getAccess(res),
    userId: getSession(res).userId,
    meta: { requestId: getRequestId(res), ipAddress: req.ip, userAgent: req.get('user-agent') },
  };
}

/** JB-01 `GET /o/jobs`. */
export function listJobsHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const query = parseQuery(req, listJobsQuery);
    const filter = { q: query.q, status: query.status, workplaceType: query.workplaceType, assignedTo: query.assignedTo };
    const page = await listJobs(pool, getAccess(res), filter, readPage(query));
    res.json({ data: page.items, page: { nextCursor: page.nextCursor } });
  };
}

/** JB-02 `POST /o/jobs`. Sending members also needs `job.assign`. */
export function createJobHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const { status, membershipIds, ...input } = parseBody(req, createJobBody);
    if (membershipIds !== undefined && membershipIds.length > 0 && !getAccess(res).permissions.has('job.assign')) {
      throw new AppError('PERMISSION_DENIED');
    }
    const result = await createJob(pool, actorOf(req, res), input, status, [...new Set(membershipIds ?? [])]);
    res.status(201).json({ data: result });
  };
}

/** JB-03 `GET /o/jobs/{id}`. */
export function getJobHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    res.json({ data: await getJob(pool, getAccess(res), parseId(req)) });
  };
}

/** JB-04 `PATCH /o/jobs/{id}`. */
export function updateJobHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const jobId = parseId(req);
    const { version, ...input } = parseBody(req, updateJobBody);
    const changes = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
    if (Object.keys(changes).length === 0) throw new AppError('VALIDATION_FAILED', { fields: { request: 'REQUIRED' } });
    res.json({ data: await updateJob(pool, actorOf(req, res), jobId, version, changes) });
  };
}

/** JB-05 `POST /o/jobs/{id}/status`. */
export function changeJobStatusHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const jobId = parseId(req);
    const input = parseBody(req, changeJobStatusBody);
    res.json({ data: await changeJobStatus(pool, actorOf(req, res), jobId, input) });
  };
}

/** JB-06 `PUT /o/jobs/{id}/assignments`. */
export function replaceAssignmentsHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const jobId = parseId(req);
    const { membershipIds } = parseBody(req, assignmentsBody);
    res.json({ data: await replaceAssignments(pool, actorOf(req, res), jobId, membershipIds) });
  };
}

/** JB-07 `POST /o/jobs/{id}/reopen`. */
export function reopenJobHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const jobId = parseId(req);
    const { version, reason } = parseBody(req, reopenJobBody);
    res.json({ data: await reopenJob(pool, actorOf(req, res), jobId, version, reason) });
  };
}
