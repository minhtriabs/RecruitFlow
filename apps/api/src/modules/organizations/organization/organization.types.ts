import type { Transaction } from '../../../shared/database/database.js';
import type { Role } from '../access/access.types.js';

/** The `Organization` of contracts/io/identity-organization.md. */
export interface Organization {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  status: 'active' | 'suspended' | 'terminated';
  createdAt: Date;
}

/** OR-03. */
export interface OrganizationMe {
  membershipId: string;
  role: Role;
  permissions: string[];
  organization: Organization;
}

/** OR-06, shown to the Owner only. */
export interface SuspensionNotice {
  reasonCode: string;
  message: string;
  suspendedAt: Date;
  supportContact: string;
}

/**
 * What creating an organization needs from `recruitment`. app.ts passes it in, because importing
 * `recruitment` here would make the two modules depend on each other (ARCHITECTURE §2).
 */
export interface OrganizationCreateParticipants {
  provisionDefaultStages: (transaction: Transaction, organizationId: string) => Promise<void>;
}

/** Facts about the request that the audit row keeps. */
export interface RequestMeta {
  requestId: string;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}
