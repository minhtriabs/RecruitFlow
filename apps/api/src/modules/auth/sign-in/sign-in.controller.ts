import type { RequestHandler } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { parseBody } from '../../../shared/http/validation.js';
import { clearSessionCookie, readSessionToken, setSessionCookie } from '../session/session.middleware.js';
import { revokeSession } from '../session/session.service.js';
import { signInBody } from './sign-in.schemas.js';
import { signIn } from './sign-in.service.js';

/** ID-01 `POST /auth/sign-in`. */
export function signInHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const { email, password } = parseBody(req, signInBody);
    const { token, user } = await signIn(pool, email, password);
    setSessionCookie(res, token);
    res.json({ data: { user } });
  };
}

/** ID-02 `POST /auth/sign-out`. Public: always 204 and a cleared cookie, also without a valid session (T2-1). */
export function signOutHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    await revokeSession(pool, readSessionToken(req));
    clearSessionCookie(res);
    res.status(204).end();
  };
}
