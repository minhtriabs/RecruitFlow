import type { AuditEntry } from '../../audit/index.js';

export type StageType = 'active' | 'hired' | 'rejected' | 'withdrawn';

/**
 * `Stage` of contracts/io/recruitment.md. `locked`: New (the default stage) and the three end stages, which PL-03 to
 * PL-05 never change. `used`: an application or a history row refers to it. `canDelete`: neither.
 */
export interface Stage {
  id: string;
  name: string;
  position: number;
  stageType: StageType;
  isDefault: boolean;
  isActive: boolean;
  locked: boolean;
  used: boolean;
  canDelete: boolean;
}

/** Facts about the request that the audit row keeps. */
export type RequestMeta = Pick<AuditEntry, 'requestId' | 'ipAddress' | 'userAgent'>;
