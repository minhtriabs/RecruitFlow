import { z } from 'zod';
import { pagingQuery } from '../../../shared/http/paging.js';

const INT32_MAX = 2_147_483_647;

const employmentType = z.enum(['full_time', 'part_time', 'contract', 'internship', 'freelance']);
const workplaceType = z.enum(['onsite', 'hybrid', 'remote']);
// Whole VND, no thousands separators (FE removes them; contract 04 Fields).
const money = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable();
const optionalText = (max?: number) => (max === undefined ? z.string() : z.string().max(max)).nullable();
const membershipIds = z.array(z.uuid()).max(100);

const jobFields = {
  title: z.string().trim().min(1).max(180),
  employmentType,
  workplaceType,
  location: optionalText(180),
  headcount: z.number().int().min(1).max(INT32_MAX),
  salaryMin: money,
  salaryMax: money,
  description: optionalText(),
};

function salaryInOrder(value: { salaryMin?: number | null | undefined; salaryMax?: number | null | undefined }): boolean {
  return value.salaryMin == null || value.salaryMax == null || value.salaryMin <= value.salaryMax;
}
const salaryIssue = { path: ['salaryMax'], message: 'salaryMax must not be below salaryMin' };

/** JB-01 (T5-4). */
export const listJobsQuery = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['draft', 'open', 'paused', 'closed', 'cancelled']).optional(),
  workplaceType: workplaceType.optional(),
  assignedTo: z.uuid().optional(),
  ...pagingQuery,
});

/** JB-02. Optional texts may be left out; they are stored as null. */
export const createJobBody = z.object({
  ...jobFields,
  location: jobFields.location.optional().transform((v) => v ?? null),
  salaryMin: money.optional().transform((v) => v ?? null),
  salaryMax: money.optional().transform((v) => v ?? null),
  description: jobFields.description.optional().transform((v) => v ?? null),
  status: z.enum(['draft', 'open']),
  membershipIds: membershipIds.optional(),
}).refine(salaryInOrder, salaryIssue);

/** JB-04. An empty change is refused by the controller (U-1); salary order is checked again with stored values. */
export const updateJobBody = z.object({
  title: jobFields.title.optional(),
  employmentType: employmentType.optional(),
  workplaceType: workplaceType.optional(),
  location: jobFields.location.optional(),
  headcount: jobFields.headcount.optional(),
  salaryMin: money.optional(),
  salaryMax: money.optional(),
  description: jobFields.description.optional(),
  version: z.number().int().min(1),
}).refine(salaryInOrder, salaryIssue);

/** JB-05. A reason is required to cancel (T5-19); `draft` cannot be reached again. */
export const changeJobStatusBody = z.object({
  version: z.number().int().min(1),
  status: z.enum(['open', 'paused', 'closed', 'cancelled']),
  reason: z.string().trim().min(1).max(500).optional(),
}).refine((v) => v.status !== 'cancelled' || v.reason !== undefined, { path: ['reason'], message: 'A reason is required to cancel a job' });

/** JB-06: the full list. */
export const assignmentsBody = z.object({ membershipIds });

/** JB-07 (T5-19). */
export const reopenJobBody = z.object({
  version: z.number().int().min(1),
  reason: z.string().trim().min(1).max(500),
});
