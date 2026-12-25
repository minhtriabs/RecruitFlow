import type { Role } from '../access/access.types.js';

export type InviteRole = Exclude<Role, 'owner'>;
export type MembershipStatus = 'active' | 'suspended' | 'removed';

/** `Member` of contracts/io/identity-organization.md (no billing field since T4-2a). */
export interface Member {
  membershipId: string;
  displayName: string;
  email: string;
  role: Role;
  status: MembershipStatus;
  joinedAt: Date;
}
