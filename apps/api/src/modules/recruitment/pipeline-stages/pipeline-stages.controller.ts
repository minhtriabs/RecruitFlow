import type { Request, RequestHandler, Response } from 'express';
import { getSession } from '../../auth/index.js';
import { getAccess } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { AppError } from '../../../shared/errors.js';
import { getRequestId } from '../../../shared/http/request-context.js';
import { parseBody, parseId } from '../../../shared/http/validation.js';
import { createStageBody, reorderStagesBody, updateStageBody } from './pipeline-stages.schemas.js';
import { changeStage, createStage, listStages, removeStage, reorderStages } from './pipeline-stages.service.js';

function actorOf(req: Request, res: Response) {
  return {
    access: getAccess(res),
    userId: getSession(res).userId,
    meta: { requestId: getRequestId(res), ipAddress: req.ip, userAgent: req.get('user-agent') },
  };
}

/** PL-01 `GET /o/pipeline-stages`. */
export function listStagesHandler({ pool }: Dependencies): RequestHandler {
  return async (_req, res) => {
    res.json({ data: await listStages(pool, getAccess(res)) });
  };
}

/** PL-02 `POST /o/pipeline-stages`. */
export function createStageHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const { name } = parseBody(req, createStageBody);
    res.status(201).json({ data: await createStage(pool, actorOf(req, res), name) });
  };
}

/** PL-03 `PATCH /o/pipeline-stages/{id}`. */
export function changeStageHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const stageId = parseId(req);
    const input = parseBody(req, updateStageBody);
    if (input.name === undefined && input.isActive === undefined) throw new AppError('VALIDATION_FAILED', { fields: { request: 'REQUIRED' } });
    const changes = {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    };
    res.json({ data: await changeStage(pool, actorOf(req, res), stageId, changes) });
  };
}

/** PL-04 `PUT /o/pipeline-stages/order`. */
export function reorderStagesHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const { stageIds } = parseBody(req, reorderStagesBody);
    res.json({ data: await reorderStages(pool, actorOf(req, res), stageIds) });
  };
}

/** PL-05 `DELETE /o/pipeline-stages/{id}`. */
export function removeStageHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    await removeStage(pool, actorOf(req, res), parseId(req));
    res.status(204).end();
  };
}
