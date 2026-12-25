import type { RequestMeta } from '../jobs/jobs.types.js';
import type { Access } from '../../organizations/index.js';

export type CandidateStatus = 'active' | 'archived';

/** `CandidateInput` of contracts/io/recruitment.md. Blank optional texts are stored as null. */
export interface CandidateInput {
  fullName: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  summary: string | null;
  notes: string | null;
}

/** `CandidateFile` of contracts/io/recruitment.md. */
export interface CandidateFile {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}

/** `Candidate`; `notes` is left out for members without `candidate.notes.view` (T6-1). */
export interface Candidate extends Omit<CandidateInput, 'notes'> {
  id: string;
  notes?: string | null;
  status: CandidateStatus;
  archivedAt: Date | null;
  files: CandidateFile[];
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

/** `CandidateListItem`: the latest application inside the caller's scope, or null (T6-11). */
export interface CandidateListItem {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  status: CandidateStatus;
  createdAt: Date;
  latestApplication: {
    id: string;
    job: { id: string; title: string };
    stage: { id: string; name: string; stageType: 'active' | 'hired' | 'rejected' | 'withdrawn' };
    status: 'active' | 'hired' | 'rejected' | 'withdrawn';
  } | null;
}

/**
 * Which candidates a member sees (contract 02 §3): the whole organization; candidates with an application to an
 * assigned job (Hiring Manager); candidates of interviews the member takes part in (Interviewer, READ-03).
 * The same kinds limit which applications CD-01 shows and filters on. Outside the scope is NOT_FOUND.
 */
export type CandidateScope = { kind: 'all' } | { kind: 'assigned' | 'interviews'; membershipId: string };

export interface Actor {
  access: Access;
  userId: string;
  meta: RequestMeta;
}
