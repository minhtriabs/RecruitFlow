import type { Actor, CandidateScope } from '../candidates/candidates.types.js';
import type { StageType } from '../pipeline-stages/pipeline-stages.types.js';

export type { Actor };

export type ApplicationStatus = 'active' | 'hired' | 'rejected' | 'withdrawn';

/** `StageRef` of contracts/io/recruitment.md. */
export interface StageRef {
  id: string;
  name: string;
  stageType: StageType;
}

/** `Application` of contracts/io/recruitment.md. `nextInterview` only for an active application, within scope (T7-6, T7-10). */
export interface Application {
  id: string;
  job: { id: string; title: string };
  candidate: { id: string; fullName: string };
  stage: StageRef;
  status: ApplicationStatus;
  source: string | null;
  appliedAt: Date;
  version: number;
  nextInterview: { id: string; scheduledStart: Date } | null;
}

/** `HistoryItem` of contracts/io/recruitment.md. */
export interface HistoryItem {
  id: string;
  fromStage: StageRef | null;
  toStage: StageRef;
  changedBy: { membershipId: string; displayName: string };
  reason: string | null;
  changedAt: Date;
}

/**
 * Which applications a member sees (contract 02 §3): the same kinds as candidates. Hiring Manager: applications of
 * assigned jobs; Interviewer: applications with an interview the member takes part in. Outside the scope is NOT_FOUND.
 */
export type ApplicationScope = CandidateScope;

/** The three ways an active application ends (AP-05, AP-06, AP-09). */
export type Ending = 'rejected' | 'withdrawn' | 'hired';
