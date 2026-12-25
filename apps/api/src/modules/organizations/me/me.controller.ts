import type { RequestHandler } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { getSession } from '../../auth/index.js';
import { getMe } from './me.service.js';

/** ID-03 `GET /me`. The session check runs where the router is mounted. */
export function getMeHandler({ pool }: Dependencies): RequestHandler {
  return async (_req, res) => {
    res.json({ data: await getMe(pool, getSession(res).userId) });
  };
}
