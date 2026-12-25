import { parseCookie } from 'cookie';
import type { Request, RequestHandler, Response } from 'express';
import type { Dependencies } from '../../../shared/dependencies.js';
import { AppError } from '../../../shared/errors.js';
import { authenticate, SESSION_MAX_DAYS, type Session } from './session.service.js';

// "__Host-" makes the browser accept the cookie only over HTTPS (or localhost), for this host and the path "/".
export const SESSION_COOKIE = '__Host-recruitflow_session';

const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const;

export function readSessionToken(req: Request): string | undefined {
  return parseCookie(req.get('cookie') ?? '')[SESSION_COOKIE];
}

/** Kept by the browser until the absolute limit; the server still ends the session after 8 idle hours (T2-4). */
export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: SESSION_MAX_DAYS * 24 * 60 * 60 * 1000 });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
}

export function requireSession({ pool }: Dependencies): RequestHandler {
  return async (req, res, next) => {
    res.locals.session = await authenticate(pool, readSessionToken(req));
    next();
  };
}

/**
 * For public routes that behave differently for a signed-in caller (IV-05): sets the session when the cookie names a
 * live one, and continues without it otherwise. Never answers 401 itself.
 */
export function readOptionalSession({ pool }: Dependencies): RequestHandler {
  return async (req, res, next) => {
    const token = readSessionToken(req);
    if (token !== undefined) {
      try {
        res.locals.session = await authenticate(pool, token);
      } catch (error) {
        if (!(error instanceof AppError && error.code === 'UNAUTHENTICATED')) throw error;
      }
    }
    next();
  };
}

/** The session set by readOptionalSession, if any. */
export function findSession(res: Response): Session | undefined {
  return res.locals.session as Session | undefined;
}

export function getSession(res: Response): Session {
  const session = res.locals.session as Session | undefined;
  if (!session) throw new Error('requireSession must run before getSession');
  return session;
}
