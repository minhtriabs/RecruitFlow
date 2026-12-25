import { z } from 'zod';
import { pagingQuery } from '../../../shared/http/paging.js';

const inviteRole = z.enum(['admin', 'recruiter', 'hiring_manager', 'interviewer', 'viewer']);
// 32 random bytes in base64url, as created by IV-02.
const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** IV-01. */
export const listInvitationsQuery = z.object({
  status: z.enum(['pending', 'accepted', 'declined', 'revoked', 'expired']).optional(),
  ...pagingQuery,
});

/** IV-02. */
export const createInvitationBody = z.object({
  email: z.string().trim().toLowerCase().min(1).max(254).pipe(z.email()),
  role: inviteRole,
});

/** IV-04, IV-06. The token travels in the body, never in the URL. */
export const tokenBody = z.object({ token });

/** IV-05. New account: password, display name optional (T4-14). Existing account: token only, signed in (T4-16). */
export const acceptInvitationBody = z.object({
  token,
  password: z.string().min(6).max(128).optional(),
  displayName: z.string().trim().min(1).max(150).optional(),
});
