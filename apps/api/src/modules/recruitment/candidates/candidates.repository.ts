import type { Database, Transaction } from '../../../shared/database/database.js';
import type { PageRequest } from '../../../shared/http/paging.js';
import type { CandidateFile, CandidateInput, CandidateListItem, CandidateScope, CandidateStatus } from './candidates.types.js';

const CANDIDATE_COLUMNS = `c.id, c.full_name AS "fullName", c.email, c.phone, c.location, c.summary, c.notes, c.status,
  c.archived_at AS "archivedAt", c.version, c.created_at AS "createdAt", c.updated_at AS "updatedAt"`;

/** A `candidates` row; `notes` is removed by the service for members who may not see it. */
export interface CandidateRow extends CandidateInput {
  id: string;
  status: CandidateStatus;
  archivedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CandidateFilter {
  q?: string | undefined;
  status: CandidateStatus | 'all';
  jobId?: string | undefined;
  stageId?: string | undefined;
}

/**
 * The scope rule as SQL on an application `a` (contract 02 §3). $KIND and $MEMBER are parameter numbers.
 * Hiring Manager: applications of assigned jobs. Interviewer: applications with an interview the member takes part in
 * (READ-03: recruitment reads interviews and interview_participants).
 */
export function applicationInScope(kind: number, member: number): string {
  return `($${kind}::text = 'all'
    OR ($${kind}::text = 'assigned' AND EXISTS (
      SELECT 1 FROM job_assignments sa
      WHERE sa.organization_id = a.organization_id AND sa.job_id = a.job_id AND sa.membership_id = $${member}::uuid AND sa.revoked_at IS NULL))
    OR ($${kind}::text = 'interviews' AND EXISTS (
      SELECT 1 FROM interview_participants ip
      JOIN interviews i ON i.organization_id = ip.organization_id AND i.id = ip.interview_id
      WHERE ip.organization_id = a.organization_id AND i.application_id = a.id AND ip.membership_id = $${member}::uuid
        AND ip.revoked_at IS NULL)))`;
}

/** A candidate `c` is in scope when the whole organization is, or one of its applications is. */
function candidateInScope(kind: number, member: number): string {
  return `($${kind}::text = 'all' OR EXISTS (
    SELECT 1 FROM applications a WHERE a.organization_id = c.organization_id AND a.candidate_id = c.id AND ${applicationInScope(kind, member)}))`;
}

export function scopeParams(scope: CandidateScope): [string, string | null] {
  return scope.kind === 'all' ? ['all', null] : [scope.kind, scope.membershipId];
}

function likePattern(text: string): string {
  // Escape LIKE wildcards so that a search for "a_b" matches only that text.
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** CD-01 (T6-11): newest first; filters and the latest application use applications inside the scope only. */
export async function listCandidates(
  db: Database, organizationId: string, scope: CandidateScope, filter: CandidateFilter, page: PageRequest,
): Promise<CandidateListItem[]> {
  const result = await db.query<CandidateListItem>(
    `SELECT c.id, c.full_name AS "fullName", c.email, c.phone, c.location, c.status, c.created_at AS "createdAt",
       (SELECT json_build_object(
                 'id', a.id, 'status', a.status,
                 'job', json_build_object('id', j.id, 'title', j.title),
                 'stage', json_build_object('id', ps.id, 'name', ps.name, 'stageType', ps.stage_type))
        FROM applications a
        JOIN jobs j ON j.organization_id = a.organization_id AND j.id = a.job_id
        JOIN pipeline_stages ps ON ps.organization_id = a.organization_id AND ps.id = a.stage_id
        WHERE a.organization_id = c.organization_id AND a.candidate_id = c.id AND ${applicationInScope(2, 3)}
        ORDER BY a.applied_at DESC, a.created_at DESC, a.id DESC
        LIMIT 1) AS "latestApplication"
     FROM candidates c
     WHERE c.organization_id = $1
       AND ${candidateInScope(2, 3)}
       AND ($4::text IS NULL OR c.full_name ILIKE $4::text OR c.email ILIKE $4::text)
       AND ($5::text = 'all' OR c.status = $5::text)
       AND ($6::uuid IS NULL OR EXISTS (
         SELECT 1 FROM applications a
         WHERE a.organization_id = c.organization_id AND a.candidate_id = c.id AND a.job_id = $6::uuid AND ${applicationInScope(2, 3)}))
       AND ($7::uuid IS NULL OR EXISTS (
         SELECT 1 FROM applications a
         WHERE a.organization_id = c.organization_id AND a.candidate_id = c.id AND a.stage_id = $7::uuid AND a.status = 'active'
           AND ${applicationInScope(2, 3)}))
       AND ($8::timestamptz IS NULL OR (date_trunc('milliseconds', c.created_at), c.id) < ($8::timestamptz, $9::uuid))
     ORDER BY date_trunc('milliseconds', c.created_at) DESC, c.id DESC
     LIMIT $10`,
    [organizationId, ...scopeParams(scope), filter.q ? likePattern(filter.q) : null, filter.status, filter.jobId ?? null,
      filter.stageId ?? null, page.after?.createdAt ?? null, page.after?.id ?? null, page.limit + 1],
  );
  return result.rows;
}

/**
 * One candidate within the scope. `lock`: 'update' for changes of the candidate itself (CD-04..CD-06),
 * 'share' when only its state must stay the same until the commit (CF-01, CF-03).
 */
export async function findCandidate(
  db: Database, organizationId: string, scope: CandidateScope, candidateId: string, lock?: 'update' | 'share',
): Promise<CandidateRow | null> {
  const result = await db.query<CandidateRow>(
    `SELECT ${CANDIDATE_COLUMNS} FROM candidates c
     WHERE c.organization_id = $1 AND c.id = $4 AND ${candidateInScope(2, 3)}
     ${lock === 'update' ? 'FOR UPDATE OF c' : lock === 'share' ? 'FOR SHARE OF c' : ''}`,
    [organizationId, ...scopeParams(scope), candidateId],
  );
  return result.rows[0] ?? null;
}

/** CD-02 (T6-12): up to 10 other candidates with the same email, any status, newest first. */
export async function findSameEmail(db: Database, organizationId: string, email: string, exceptId: string): Promise<{ id: string; fullName: string }[]> {
  const result = await db.query<{ id: string; fullName: string }>(
    `SELECT id, full_name AS "fullName" FROM candidates
     WHERE organization_id = $1 AND email = $2 AND id <> $3
     ORDER BY created_at DESC, id DESC LIMIT 10`,
    [organizationId, email, exceptId],
  );
  return result.rows;
}

export async function insertCandidate(transaction: Transaction, organizationId: string, membershipId: string, input: CandidateInput): Promise<string> {
  const result = await transaction.query<{ id: string }>(
    `INSERT INTO candidates (organization_id, full_name, email, phone, location, summary, notes, created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)
     RETURNING id`,
    [organizationId, input.fullName, input.email, input.phone, input.location, input.summary, input.notes, membershipId],
  );
  return result.rows[0]!.id;
}

const UPDATABLE: Record<keyof CandidateInput, string> = {
  fullName: 'full_name', email: 'email', phone: 'phone', location: 'location', summary: 'summary', notes: 'notes',
};

/** CD-04: only the changed fields; the caller has locked the row and checked `version`. */
export async function updateCandidateFields(
  transaction: Transaction, organizationId: string, candidateId: string, membershipId: string, changes: Partial<CandidateInput>,
): Promise<void> {
  const keys = Object.keys(changes) as (keyof CandidateInput)[];
  const sets = keys.map((key, i) => `${UPDATABLE[key]} = $${i + 4}`);
  await transaction.query(
    `UPDATE candidates SET ${sets.join(', ')}, version = version + 1, updated_by_membership_id = $3, updated_at = now()
     WHERE organization_id = $1 AND id = $2`,
    [organizationId, candidateId, membershipId, ...keys.map((key) => changes[key])],
  );
}

/** CD-05, CD-06: `archived_at` follows the status (ck_candidates_archive). */
export async function updateCandidateStatus(
  transaction: Transaction, organizationId: string, candidateId: string, membershipId: string, status: CandidateStatus,
): Promise<void> {
  await transaction.query(
    `UPDATE candidates
     SET status = $4::text, archived_at = CASE WHEN $4::text = 'archived' THEN now() END,
         version = version + 1, updated_by_membership_id = $3, updated_at = now()
     WHERE organization_id = $1 AND id = $2`,
    [organizationId, candidateId, membershipId, status],
  );
}

/** CD-05 (T6-2): run after the candidate row is locked, so no application can become active meanwhile. */
export async function countActiveApplications(transaction: Transaction, organizationId: string, candidateId: string): Promise<number> {
  const result = await transaction.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM applications WHERE organization_id = $1 AND candidate_id = $2 AND status = 'active'`,
    [organizationId, candidateId],
  );
  return result.rows[0]!.count;
}

// ---- candidate_files ------------------------------------------------------------------------------------------

const FILE_COLUMNS = `f.id, f.original_file_name AS "fileName", f.mime_type AS "mimeType", f.size_bytes::float8 AS "sizeBytes",
  f.created_at AS "createdAt"`;

export interface FileRow extends CandidateFile {
  storageProvider: string;
  storageKey: string;
}

/** CD-03: the active files of one candidate, newest first. */
export async function listActiveFiles(db: Database, organizationId: string, candidateId: string): Promise<CandidateFile[]> {
  const result = await db.query<CandidateFile>(
    `SELECT ${FILE_COLUMNS} FROM candidate_files f
     WHERE f.organization_id = $1 AND f.candidate_id = $2 AND f.status = 'active'
     ORDER BY f.created_at DESC, f.id DESC`,
    [organizationId, candidateId],
  );
  return result.rows;
}

/** An active file of the candidate; with `lock`, the row is locked for the rest of the transaction (CF-03). */
export async function findActiveFile(db: Database, organizationId: string, candidateId: string, fileId: string, lock = false): Promise<FileRow | null> {
  const result = await db.query<FileRow>(
    `SELECT ${FILE_COLUMNS}, f.storage_provider AS "storageProvider", f.storage_key AS "storageKey" FROM candidate_files f
     WHERE f.organization_id = $1 AND f.candidate_id = $2 AND f.id = $3 AND f.status = 'active'
     ${lock ? 'FOR UPDATE OF f' : ''}`,
    [organizationId, candidateId, fileId],
  );
  return result.rows[0] ?? null;
}

/** T6-9: bytes of the organization's active files. */
export async function sumActiveFileBytes(db: Database, organizationId: string): Promise<number> {
  const result = await db.query<{ total: number }>(
    `SELECT COALESCE(sum(size_bytes), 0)::float8 AS total FROM candidate_files WHERE organization_id = $1 AND status = 'active'`,
    [organizationId],
  );
  return result.rows[0]!.total;
}

export async function insertFile(
  transaction: Transaction, organizationId: string, candidateId: string, membershipId: string,
  file: { storageProvider: string; storageKey: string; fileName: string; mimeType: string; sizeBytes: number },
): Promise<CandidateFile> {
  const result = await transaction.query<CandidateFile>(
    `INSERT INTO candidate_files AS f (organization_id, candidate_id, storage_provider, storage_key, original_file_name, mime_type,
                                       size_bytes, uploaded_by_membership_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${FILE_COLUMNS}`,
    [organizationId, candidateId, file.storageProvider, file.storageKey, file.fileName, file.mimeType, file.sizeBytes, membershipId],
  );
  return result.rows[0]!;
}

/** CF-03 (T6-10): the row stays as a record; the bytes are removed after the commit. */
export async function markFileDeleted(transaction: Transaction, organizationId: string, fileId: string): Promise<void> {
  await transaction.query(
    `UPDATE candidate_files SET status = 'deleted', deleted_at = now() WHERE organization_id = $1 AND id = $2`,
    [organizationId, fileId],
  );
}
