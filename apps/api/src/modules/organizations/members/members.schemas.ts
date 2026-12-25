import { z } from 'zod';
import { pagingQuery } from '../../../shared/http/paging.js';

const role = z.enum(['owner', 'admin', 'recruiter', 'hiring_manager', 'interviewer', 'viewer']);
const inviteRole = z.enum(['admin', 'recruiter', 'hiring_manager', 'interviewer', 'viewer']);
const status = z.enum(['active', 'suspended', 'removed']);

/** MB-01. Without `status`, active and suspended members are listed (T4-7). */
export const listMembersQuery = z.object({ status: status.optional(), role: role.optional(), q: z.string().trim().min(1).max(100).optional(), ...pagingQuery });

/** MB-02. `owner` can never be set here (MB-04 only); an empty body is refused by the controller (U-1). */
export const updateMemberBody = z.object({ role: inviteRole.optional(), status: status.optional() });

/** MB-04 (T4-2b): only the target; the old Owner always becomes `admin`. */
export const ownershipTransferBody = z.object({ toMembershipId: z.uuid() });
