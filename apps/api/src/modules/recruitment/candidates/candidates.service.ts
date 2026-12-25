import type pg from 'pg';
import { recordAudit } from '../../audit/index.js';
import { getFileStorageLimit } from '../../billing/index.js';
import { lockOrganizationRow, type Access } from '../../organizations/index.js';
import { withTransaction, type Database, type Transaction } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { toPage, type Page, type PageRequest } from '../../../shared/http/paging.js';
import { logError } from '../../../shared/logger.js';
import { cleanFileName, detectFileType } from './candidate-files.content.js';
import { isValidFileLink, LINK_LIFETIME_MS, newStorageKey, signFileLink, type FileStorage } from './candidate-files.storage.js';
import {
  countActiveApplications, findActiveFile, findCandidate, findSameEmail, insertCandidate, insertFile, listActiveFiles,
  listCandidates as listCandidateRows, markFileDeleted, sumActiveFileBytes, updateCandidateFields, updateCandidateStatus,
  type CandidateFilter, type CandidateRow,
} from './candidates.repository.js';
import type { Actor, Candidate, CandidateFile, CandidateInput, CandidateListItem, CandidateScope } from './candidates.types.js';

/** T6-1 (Q-03). */
export const NOTES_PERMISSION = 'candidate.notes.view';

/** Contract 02 §3. Owner, Admin, Recruiter and Viewer see the whole organization. */
export function candidateScopeOf(access: Access): CandidateScope {
  if (access.role === 'hiring_manager') return { kind: 'assigned', membershipId: access.membershipId };
  if (access.role === 'interviewer') return { kind: 'interviews', membershipId: access.membershipId };
  return { kind: 'all' };
}

function canSeeNotes(access: Access): boolean {
  return access.permissions.has(NOTES_PERMISSION);
}

/** The answer of CD-02..CD-06: active files added; `notes` left out without the permission (T6-1). */
async function toCandidate(db: Database, access: Access, row: CandidateRow): Promise<Candidate> {
  const files = await listActiveFiles(db, access.organizationId, row.id);
  const { notes, ...rest } = row;
  return { ...rest, ...(canSeeNotes(access) && { notes }), files };
}

async function readCandidate(db: Database, access: Access, candidateId: string): Promise<Candidate> {
  const row = await findCandidate(db, access.organizationId, { kind: 'all' }, candidateId);
  if (!row) throw new Error('A candidate changed in this transaction was not found');
  return toCandidate(db, access, row);
}

async function candidateInScope(db: Database, access: Access, candidateId: string, lock?: 'update' | 'share'): Promise<CandidateRow> {
  const row = await findCandidate(db, access.organizationId, candidateScopeOf(access), candidateId, lock);
  if (!row) throw new AppError('NOT_FOUND');
  return row;
}

/** CD-01. */
export async function listCandidates(db: Database, access: Access, filter: CandidateFilter, page: PageRequest): Promise<Page<CandidateListItem>> {
  const rows = await listCandidateRows(db, access.organizationId, candidateScopeOf(access), filter, page);
  return toPage(rows, page.limit, (row) => ({ createdAt: row.createdAt, id: row.id }));
}

/** CD-03. */
export async function getCandidate(db: Database, access: Access, candidateId: string): Promise<Candidate> {
  return toCandidate(db, access, await candidateInScope(db, access, candidateId));
}

/** CD-02. Writing notes needs the right to read them (T6-1). Same email → a warning, never an error (T6-12). */
export async function createCandidate(
  pool: pg.Pool, { access, userId, meta }: Actor, input: CandidateInput,
): Promise<{ candidate: Candidate; possibleDuplicates: { id: string; fullName: string }[] }> {
  if (input.notes !== null && !canSeeNotes(access)) throw new AppError('PERMISSION_DENIED');
  return withTransaction(pool, async (transaction) => {
    const candidateId = await insertCandidate(transaction, access.organizationId, access.membershipId, input);
    const possibleDuplicates = input.email === null ? [] : await findSameEmail(transaction, access.organizationId, input.email, candidateId);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'candidate.created',
      resource: { type: 'candidate', id: candidateId },
      // T6-13: names of the filled fields and IDs only, no personal values.
      metadata: {
        fields: (Object.keys(input) as (keyof CandidateInput)[]).filter((key) => input[key] !== null),
        ...(possibleDuplicates.length > 0 && { possibleDuplicateIds: possibleDuplicates.map((d) => d.id) }),
      },
      ...meta,
    });
    return { candidate: await readCandidate(transaction, access, candidateId), possibleDuplicates };
  });
}

/** CD-04 (U-1..U-6): scope, `version`, read-only when archived (T6-4), then only changed fields are written. */
export async function updateCandidate(
  pool: pg.Pool, { access, userId, meta }: Actor, candidateId: string, version: number, input: Partial<CandidateInput>,
): Promise<Candidate> {
  if (input.notes !== undefined && !canSeeNotes(access)) throw new AppError('PERMISSION_DENIED');
  return withTransaction(pool, async (transaction) => {
    const row = await candidateInScope(transaction, access, candidateId, 'update');
    if (row.version !== version) throw new AppError('VERSION_CONFLICT');
    if (row.status === 'archived') throw new AppError('INVALID_STATE');

    const changes: Partial<CandidateInput> = {};
    for (const key of Object.keys(input) as (keyof CandidateInput)[]) {
      const value = input[key];
      if (value === undefined || value === row[key]) continue;
      (changes as Record<string, unknown>)[key] = value;
    }
    if (Object.keys(changes).length === 0) return toCandidate(transaction, access, row);

    await updateCandidateFields(transaction, access.organizationId, candidateId, access.membershipId, changes);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'candidate.updated',
      resource: { type: 'candidate', id: candidateId },
      metadata: { fields: Object.keys(changes) },
      ...meta,
    });
    return readCandidate(transaction, access, candidateId);
  });
}

/**
 * CD-05 (T6-2, T6-14) and CD-06 (T6-3, T6-14). The candidate row is locked first; JB-07 and AP-02 lock it in share
 * mode, so the active-application count cannot change before this transaction ends.
 */
export async function changeCandidateStatus(
  pool: pg.Pool, { access, userId, meta }: Actor, candidateId: string, version: number, target: 'archived' | 'active',
): Promise<Candidate> {
  return withTransaction(pool, async (transaction) => {
    const row = await candidateInScope(transaction, access, candidateId, 'update');
    if (row.version !== version) throw new AppError('VERSION_CONFLICT');
    if (row.status === target) return toCandidate(transaction, access, row);
    if (target === 'archived' && (await countActiveApplications(transaction, access.organizationId, candidateId)) > 0) {
      throw new AppError('INVALID_STATE', { message: 'The candidate has an active application. Close it before archiving.' });
    }
    await updateCandidateStatus(transaction, access.organizationId, candidateId, access.membershipId, target);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: target === 'archived' ? 'candidate.archived' : 'candidate.restored',
      resource: { type: 'candidate', id: candidateId },
      ...meta,
    });
    return readCandidate(transaction, access, candidateId);
  });
}

// ---- files ----------------------------------------------------------------------------------------------------

/** T6-9: null limit means no limit; `storage_mb` is in MB. */
async function fitsStorageLimit(db: Database, organizationId: string, extraBytes: number): Promise<boolean> {
  const limitMb = await getFileStorageLimit(db, organizationId);
  return limitMb === null || (await sumActiveFileBytes(db, organizationId)) + extraBytes <= limitMb * 1024 * 1024;
}

/**
 * CF-01. Order: candidate in scope (404), active (409, T6-4), file type (422, T6-7), plan limit (403, T6-9);
 * then the bytes are stored outside the transaction (TX-05). The transaction locks the organization, then the
 * candidate (share), and checks again. If anything fails after storing, the stored file is removed (TX-04: the
 * error is rethrown).
 */
export async function uploadFile(
  pool: pg.Pool, storage: FileStorage, { access, userId, meta }: Actor, candidateId: string,
  upload: { originalName: string; bytes: Buffer },
): Promise<CandidateFile> {
  const candidate = await candidateInScope(pool, access, candidateId);
  if (candidate.status === 'archived') throw new AppError('INVALID_STATE');
  const fileName = cleanFileName(upload.originalName);
  const mimeType = detectFileType(upload.bytes, fileName);
  if (mimeType === null) throw new AppError('VALIDATION_FAILED', { fields: { file: 'INVALID' } });
  const sizeBytes = upload.bytes.length;
  if (!(await fitsStorageLimit(pool, access.organizationId, sizeBytes))) throw new AppError('ENTITLEMENT_REQUIRED');

  const storageKey = newStorageKey(access.organizationId, candidateId);
  await storage.put(storageKey, upload.bytes);
  try {
    return await withTransaction(pool, async (transaction) => {
      await lockOrganizationRow(transaction, access.organizationId);
      const locked = await candidateInScope(transaction, access, candidateId, 'share');
      if (locked.status === 'archived') throw new AppError('INVALID_STATE');
      if (!(await fitsStorageLimit(transaction, access.organizationId, sizeBytes))) throw new AppError('ENTITLEMENT_REQUIRED');
      const file = await insertFile(transaction, access.organizationId, candidateId, access.membershipId, {
        storageProvider: storage.provider, storageKey, fileName, mimeType, sizeBytes,
      });
      await recordAudit(transaction, {
        organizationId: access.organizationId,
        actorUserId: userId,
        action: 'candidate_file.uploaded',
        resource: { type: 'candidate_file', id: file.id },
        // T6-13: no file name, it may contain the candidate's name.
        metadata: { candidateId, mimeType, sizeBytes },
        ...meta,
      });
      return file;
    });
  } catch (error) {
    await removeStoredFile(storage, storageKey);
    throw error;
  }
}

async function removeStoredFile(storage: FileStorage, storageKey: string): Promise<void> {
  try {
    await storage.remove(storageKey);
  } catch (removeError) {
    // EXT-01 (T6-10): the bytes stay as an orphan; the database is already right.
    logError('candidate_file_remove_failed', removeError, { storageKey });
  }
}

/** CF-02 (T6-6): a link valid for 5 minutes; also for an archived candidate. Every request is audited. */
export async function createDownloadLink(
  pool: pg.Pool, secret: string, { access, userId, meta }: Actor, candidateId: string, fileId: string,
): Promise<{ url: string; expiresAt: Date }> {
  return withTransaction(pool, async (transaction) => {
    await candidateInScope(transaction, access, candidateId);
    const file = await findActiveFile(transaction, access.organizationId, candidateId, fileId);
    if (!file) throw new AppError('NOT_FOUND');
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'candidate_file.downloaded',
      resource: { type: 'candidate_file', id: fileId },
      metadata: { candidateId },
      ...meta,
    });
    const expires = Date.now() + LINK_LIFETIME_MS;
    const signature = signFileLink(secret, access.organizationId, fileId, expires);
    const url = `/api/v1/orgs/${encodeURIComponent(access.organizationSlug)}/candidates/${candidateId}/files/${fileId}/content`
      + `?expires=${expires}&signature=${signature}`;
    return { url, expiresAt: new Date(expires) };
  });
}

/** CF-04: the link of CF-02. Scope and permission are checked again; a wrong or old signature is NOT_FOUND. */
export async function readFileContent(
  db: Database, storage: FileStorage, secret: string, access: Access, candidateId: string, fileId: string,
  link: { expires: number; signature: string },
): Promise<{ bytes: Buffer; fileName: string; mimeType: string }> {
  if (!isValidFileLink(secret, access.organizationId, fileId, link.expires, link.signature)) throw new AppError('NOT_FOUND');
  await candidateInScope(db, access, candidateId);
  const file = await findActiveFile(db, access.organizationId, candidateId, fileId);
  if (!file || file.storageProvider !== storage.provider) throw new AppError('NOT_FOUND');
  return { bytes: await storage.read(file.storageKey), fileName: file.fileName, mimeType: file.mimeType };
}

/** CF-03 (T6-10): the row becomes `deleted` in the transaction; the bytes are removed after the commit. */
export async function deleteFile(
  pool: pg.Pool, storage: FileStorage, { access, userId, meta }: Actor, candidateId: string, fileId: string,
): Promise<void> {
  const storageKey = await withTransaction(pool, async (transaction: Transaction) => {
    const candidate = await candidateInScope(transaction, access, candidateId, 'share');
    const file = await findActiveFile(transaction, access.organizationId, candidateId, fileId, true);
    if (!file) throw new AppError('NOT_FOUND');
    if (candidate.status === 'archived') throw new AppError('INVALID_STATE');
    await markFileDeleted(transaction, access.organizationId, fileId);
    await recordAudit(transaction, {
      organizationId: access.organizationId,
      actorUserId: userId,
      action: 'candidate_file.deleted',
      resource: { type: 'candidate_file', id: fileId },
      metadata: { candidateId, mimeType: file.mimeType, sizeBytes: file.sizeBytes },
      ...meta,
    });
    return file.storageProvider === storage.provider ? file.storageKey : null;
  });
  if (storageKey !== null) await removeStoredFile(storage, storageKey);
}
