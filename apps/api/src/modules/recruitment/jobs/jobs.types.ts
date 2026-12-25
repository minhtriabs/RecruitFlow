import type { AuditEntry } from '../../audit/index.js';

export type JobStatus = 'draft' | 'open' | 'paused' | 'closed' | 'cancelled';
export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'internship' | 'freelance';
export type WorkplaceType = 'onsite' | 'hybrid' | 'remote';

/** `JobInput` of contracts/io/recruitment.md. */
export interface JobInput {
  title: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  location: string | null;
  headcount: number;
  salaryMin: number | null;
  salaryMax: number | null;
  description: string | null;
}

export interface Assignee {
  membershipId: string;
  displayName: string;
}

/** `Job` of contracts/io/recruitment.md. */
export interface Job extends JobInput {
  id: string;
  salaryCurrency: 'VND';
  status: JobStatus;
  openedAt: Date | null;
  closedAt: Date | null;
  cancelledAt: Date | null;
  assignees: Assignee[];
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

/** `JobListItem`: counts come from `applications` (T5-3) and stay empty until T7. */
export interface JobListItem extends Job {
  activeByStage: { stageId: string; count: number }[];
  hiredCount: number;
}

/** JB-02 answer (T5-17): `warnings` is empty when the job was created as asked. */
export interface JobWarning {
  code: 'JOB_SAVED_AS_DRAFT';
  reason: 'ENTITLEMENT_REQUIRED';
}

/**
 * Which jobs a member sees (contract 02 §3, T5-2): the whole organization, assigned jobs only (Hiring Manager),
 * or jobs of interviews the member takes part in (Interviewer, READ-03). A job outside the scope is NOT_FOUND.
 */
export type JobScope = { kind: 'all' } | { kind: 'assigned' | 'interviews'; membershipId: string };

/** Facts about the request that the audit row keeps. */
export type RequestMeta = Pick<AuditEntry, 'requestId' | 'ipAddress' | 'userAgent'>;
