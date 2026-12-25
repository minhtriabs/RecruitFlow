export { findSession, getSession, readOptionalSession, requireSession, SESSION_COOKIE, setSessionCookie } from './session/session.middleware.js';
// createSession also runs inside a caller's transaction (OR-01, IV-05), so the account and its session are saved together.
export { createSession } from './session/session.service.js';
export { createAuthRouter } from './sign-in/sign-in.routes.js';
export { createUserAccount, markEmailVerified, type NewUserAccount } from './users/users.participant.js';
export { hashPassword } from './users/users.password.js';
export { findAccountIdByEmail, getUserProfile } from './users/users.query.js';
export type { UserProfile } from './users/users.types.js';
