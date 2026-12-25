import { z } from 'zod';
import { pagingQuery } from '../../../shared/http/paging.js';

const version = z.number().int().min(1);
const reason = z.string().trim().min(1).max(500);
/** T7-12: free text ≤ 60; blank becomes null (ck_applications_source refuses a blank value). */
const source = z.string().trim().max(60).nullable().transform((v) => (v === null || v === '' ? null : v));

/** AP-01 (T7-9). */
export const listApplicationsQuery = z.object({
  jobId: z.uuid().optional(),
  candidateId: z.uuid().optional(),
  status: z.enum(['active', 'hired', 'rejected', 'withdrawn']).optional(),
  ...pagingQuery,
});

/** AP-03 (T7-9). */
export const historyQuery = z.object({ ...pagingQuery });

/** AP-02. */
export const createApplicationBody = z.object({
  jobId: z.uuid(),
  candidateId: z.uuid(),
  source: source.optional().transform((v) => v ?? null),
});

/** AP-04. */
export const moveBody = z.object({ version, toStageId: z.uuid(), reason: reason.optional() });

/** AP-05: a reason is required (T7-1, T5-19). */
export const rejectBody = z.object({ version, reason });

/** AP-06, AP-09. */
export const optionalReasonBody = z.object({ version, reason: reason.optional() });

/** AP-07. */
export const updateApplicationBody = z.object({ version, source });

/** AP-08 (T5-19). */
export const restoreBody = z.object({ version, reason });
