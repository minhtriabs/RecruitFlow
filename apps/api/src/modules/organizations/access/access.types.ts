export type Role = 'owner' | 'admin' | 'recruiter' | 'hiring_manager' | 'interviewer' | 'viewer';

/** The organization, the member and the effective permissions of this request. Queries must use organizationId from here. */
export interface Access {
  organizationId: string;
  organizationSlug: string;
  organizationStatus: 'active' | 'suspended';
  membershipId: string;
  role: Role;
  rank: number;
  permissions: ReadonlySet<string>;
}
