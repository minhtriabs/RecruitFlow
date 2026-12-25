import { z } from 'zod';
import { pagingQuery } from '../../../shared/http/paging.js';

/** A short optional text: trimmed; blank becomes null (the DB refuses an empty email). */
const shortText = (max: number) => z.string().trim().max(max).nullable().transform((v) => (v === null || v === '' ? null : v));
/** A long optional text (summary, notes): kept as written; blank becomes null. */
const longText = z.string().max(20_000).nullable().transform((v) => (v === null || v.trim() === '' ? null : v));
/** Stored lower-cased and trimmed (ck_candidates_email). */
const email = z.string().trim().max(254).nullable().transform((v) => (v === null || v === '' ? null : v.toLowerCase()))
  .refine((v) => v === null || z.email().safeParse(v).success, 'must be an email address');

const fields = {
  fullName: z.string().trim().min(1).max(180),
  email,
  phone: shortText(40),
  location: shortText(180),
  summary: longText,
  notes: longText,
};
const version = z.number().int().min(1);

/** CD-01 (T6-11). */
export const listCandidatesQuery = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['active', 'archived', 'all']).optional(),
  jobId: z.uuid().optional(),
  stageId: z.uuid().optional(),
  ...pagingQuery,
});

/** CD-02. Optional fields may be left out; they are stored as null. */
export const createCandidateBody = z.object({
  fullName: fields.fullName,
  email: fields.email.optional().transform((v) => v ?? null),
  phone: fields.phone.optional().transform((v) => v ?? null),
  location: fields.location.optional().transform((v) => v ?? null),
  summary: fields.summary.optional().transform((v) => v ?? null),
  notes: fields.notes.optional().transform((v) => v ?? null),
});

/** CD-04. An empty change is refused by the controller (U-1). */
export const updateCandidateBody = z.object({
  fullName: fields.fullName.optional(),
  email: fields.email.optional(),
  phone: fields.phone.optional(),
  location: fields.location.optional(),
  summary: fields.summary.optional(),
  notes: fields.notes.optional(),
  version,
});

/** CD-05, CD-06. */
export const candidateVersionBody = z.object({ version });

/** CF-04: the query of a link made by CF-02. */
export const fileLinkQuery = z.object({
  expires: z.coerce.number().int().positive(),
  signature: z.string().min(1).max(100),
});
