import type { Database } from '../../../shared/database/database.js';
import type { InviteRole } from '../members/members.types.js';

export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired';

/** `Invitation` of contracts/io; never contains the token. */
export interface Invitation {
  id: string;
  email: string;
  role: InviteRole;
  status: InvitationStatus;
  invitedBy: { membershipId: string; displayName: string };
  expiresAt: Date;
  createdAt: Date;
}

/**
 * What invitations need from `billing`, passed in by app.ts (T4-3, ARCHITECTURE §2).
 * Called inside the caller's transaction after the organization row is locked.
 */
export interface InvitationParticipants {
  getMemberCapacity: (db: Database, organizationId: string) => Promise<{ planActive: boolean; memberLimit: number | null }>;
}

export interface InvitationMail {
  to: string;
  organizationName: string;
  inviterName: string;
  role: InviteRole;
  link: string;
  expiresAt: Date;
}

/** Sends invitation emails. Development writes files (T4-1); a real provider comes with Q-02. */
export interface InvitationMailer {
  sendInvitation(mail: InvitationMail): Promise<void>;
}
