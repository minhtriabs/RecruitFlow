// ⑪ Candidate files (T6: CF-01..CF-04; T6-4..T6-10, T6-13; Q-11; TX-04, TX-05).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import pg from 'pg';
import { createLocalFileStorage, signFileLink, type FileStorage } from '../../src/modules/recruitment/candidates/candidate-files.storage.js';
import { uploadFile } from '../../src/modules/recruitment/candidates/candidates.service.js';
import type { Access } from '../../src/modules/organizations/index.js';
import { context } from '../support/context.js';
import {
  addInterviewParticipant, applyCandidate, assignJob, auditCount, createCandidateRow, createJobRow, fileForm, memberWithSession,
  recruitmentFixture, sampleDocx, samplePdf, setFileStorageLimit,
} from '../support/fixtures.js';
import { call } from '../support/http.js';
import { TEST_FILE_URL_SECRET } from '../support/test-server.js';

const MB = 1024 * 1024;
const filesPath = (slug: string, candidateId: string) => `/api/v1/orgs/${slug}/candidates/${candidateId}/files`;

/** Files stored for one candidate by the test server's local storage. */
async function storedFiles(organizationId: string, candidateId: string): Promise<string[]> {
  const dir = path.join(context().fileDir, organizationId, candidateId);
  return existsSync(dir) ? readdir(dir) : [];
}

async function fileRow(fileId: string) {
  const result = await context().db.query(
    `SELECT storage_provider, storage_key, original_file_name, mime_type, size_bytes::int AS size_bytes, status, deleted_at
     FROM candidate_files WHERE id = $1`,
    [fileId],
  );
  return result.rows[0];
}

async function lastAudit(organizationId: string, action: string) {
  const result = await context().db.query(
    'SELECT resource_id, metadata FROM audit_logs WHERE organization_id = $1 AND action = $2 ORDER BY occurred_at DESC, id DESC LIMIT 1',
    [organizationId, action],
  );
  return result.rows[0];
}

async function setup() {
  const owner = await recruitmentFixture('owner');
  const candidate = await createCandidateRow(owner.org.id, owner.membershipId);
  const upload = (bytes: Buffer, name: string, token = owner.token, id = candidate) =>
    call('POST', filesPath(owner.org.slug, id), { token, form: fileForm(bytes, name) });
  return { owner, candidate, upload };
}

export function registerCandidateFileTests(): void {
  describe('⑪ CF-01 upload a file (T6-7..T6-9)', () => {
    test('PDF: 201 CandidateFile; bytes stored under a generated key; Vietnamese name kept; audit without the name', async () => {
      const { owner, candidate, upload } = await setup();
      const bytes = samplePdf(100);
      const result = await upload(bytes, 'Nguyễn Văn A - CV.pdf');
      assert.equal(result.status, 201);
      const file = result.json.data;
      assert.deepEqual(Object.keys(file).sort(), ['createdAt', 'fileName', 'id', 'mimeType', 'sizeBytes']);
      assert.deepEqual([file.fileName, file.mimeType, file.sizeBytes], ['Nguyễn Văn A - CV.pdf', 'application/pdf', bytes.length]);
      const row = await fileRow(file.id);
      assert.equal(row.storage_provider, 'local');
      assert.match(row.storage_key, new RegExp(`^${owner.org.id}/${candidate}/[0-9a-f-]{36}$`));
      assert.deepEqual(await storedFiles(owner.org.id, candidate), [row.storage_key.split('/')[2]]);
      const audit = await lastAudit(owner.org.id, 'candidate_file.uploaded');
      assert.deepEqual([audit.resource_id, audit.metadata], [file.id, { candidateId: candidate, mimeType: 'application/pdf', sizeBytes: bytes.length }]);
      const detail = await call('GET', `/api/v1/orgs/${owner.org.slug}/candidates/${candidate}`, { token: owner.token });
      assert.deepEqual(detail.json.data.files.map((f: { id: string }) => f.id), [file.id]);
    });

    test('DOCX is accepted; the client Content-Type is ignored', async () => {
      const { owner, candidate } = await setup();
      const result = await call('POST', filesPath(owner.org.slug, candidate), { token: owner.token, form: fileForm(sampleDocx(), 'cv.docx', 'file', 'application/pdf') });
      assert.deepEqual([result.status, result.json.data.mimeType], [201, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
    });

    test('wrong type: 422 file INVALID and nothing stored; JSON body: 400; no part: 422 REQUIRED; another part name: 422', async () => {
      const { owner, candidate, upload } = await setup();
      const wrong = await upload(Buffer.from('MZ not a pdf'), 'cv.pdf');
      assert.deepEqual([wrong.status, wrong.json.error.fields], [422, { file: 'INVALID' }]);
      assert.deepEqual(await storedFiles(owner.org.id, candidate), []);
      const json = await call('POST', filesPath(owner.org.slug, candidate), { token: owner.token, body: { file: 'x' } });
      assert.deepEqual([json.status, json.json.error.code], [400, 'MALFORMED_REQUEST']);
      const empty = await call('POST', filesPath(owner.org.slug, candidate), { token: owner.token, form: new FormData() });
      assert.deepEqual([empty.status, empty.json.error.fields], [422, { file: 'REQUIRED' }]);
      const otherName = await call('POST', filesPath(owner.org.slug, candidate), { token: owner.token, form: fileForm(samplePdf(), 'cv.pdf', 'cv') });
      assert.deepEqual([otherName.status, otherName.json.error.fields], [422, { file: 'INVALID' }]);
      const extra = fileForm(samplePdf(), 'cv.pdf');
      extra.append('note', 'hello');
      const withField = await call('POST', filesPath(owner.org.slug, candidate), { token: owner.token, form: extra });
      assert.equal(withField.status, 422);
      assert.equal((await context().db.query('SELECT count(*)::int AS n FROM candidate_files WHERE candidate_id = $1', [candidate])).rows[0].n, 0);
    });

    test('above 10 MB: 413 PAYLOAD_TOO_LARGE; exactly 10 MB is accepted', async () => {
      const { upload } = await setup();
      const tooBig = await upload(samplePdf(10 * MB), 'big.pdf');
      assert.deepEqual([tooBig.status, tooBig.json.error.code], [413, 'PAYLOAD_TOO_LARGE']);
      const header = samplePdf().length;
      const exact = await upload(samplePdf(10 * MB - header), 'exact.pdf');
      assert.deepEqual([exact.status, exact.json.data.sizeBytes], [201, 10 * MB]);
    });

    test('archived candidate: 409, nothing stored (T6-4); Hiring Manager, Interviewer, Viewer: 403; another organization: 404', async () => {
      const { owner, upload } = await setup();
      const archived = await createCandidateRow(owner.org.id, owner.membershipId, { status: 'archived' });
      assert.equal((await upload(samplePdf(), 'cv.pdf', owner.token, archived)).json.error.code, 'INVALID_STATE');
      assert.deepEqual(await storedFiles(owner.org.id, archived), []);
      const active = await createCandidateRow(owner.org.id, owner.membershipId);
      for (const role of ['hiring_manager', 'interviewer', 'viewer'] as const) {
        const member = await memberWithSession(role, owner.org);
        assert.equal((await upload(samplePdf(), 'cv.pdf', member.token, active)).status, 403);
      }
      const other = await recruitmentFixture('owner');
      assert.equal((await upload(samplePdf(), 'cv.pdf', other.token, active)).status, 404, 'other organization');
      const foreign = await call('POST', filesPath(other.org.slug, active), { token: other.token, form: fileForm(samplePdf(), 'cv.pdf') });
      assert.equal(foreign.status, 404);
    });

    test('storage_mb: active files plus the new one may not exceed the limit (403); deleted files do not count (T6-9, T6-10)', async () => {
      const { owner, candidate, upload } = await setup();
      await setFileStorageLimit(owner.org.id, 1);
      const first = await upload(samplePdf(600 * 1024), 'a.pdf');
      assert.equal(first.status, 201);
      const second = await upload(samplePdf(600 * 1024), 'b.pdf');
      assert.deepEqual([second.status, second.json.error.code], [403, 'ENTITLEMENT_REQUIRED']);
      assert.equal((await storedFiles(owner.org.id, candidate)).length, 1, 'the refused file was not stored');
      assert.equal((await call('DELETE', `${filesPath(owner.org.slug, candidate)}/${first.json.data.id}`, { token: owner.token })).status, 204);
      assert.equal((await upload(samplePdf(600 * 1024), 'c.pdf')).status, 201);
    });
  });

  describe('⑪ CF-01 failure after storing removes the bytes (TX-04, TX-05)', () => {
    let pool: pg.Pool;
    before(() => { pool = new pg.Pool({ connectionString: context().appUrl, max: 2 }); });
    after(async () => { await pool.end(); });

    function accessOf(member: { org: { id: string; slug: string }; membershipId: string }): Access {
      return {
        organizationId: member.org.id, organizationSlug: member.org.slug, organizationStatus: 'active', membershipId: member.membershipId,
        role: 'owner', rank: 30, permissions: new Set(['candidate.update', 'candidate.view', 'candidate.notes.view']),
      };
    }

    /** The local driver, with a hook that runs after the bytes are written: the moment between storing and the transaction. */
    function storageWithHook(hook: () => Promise<void>): FileStorage {
      const local = createLocalFileStorage(context().fileDir);
      return { ...local, provider: local.provider, put: async (key, bytes) => { await local.put(key, bytes); await hook(); } };
    }

    test('the candidate is archived meanwhile: 409 INVALID_STATE, no row, stored bytes removed', async () => {
      const { owner, candidate } = await setup();
      const storage = storageWithHook(async () => {
        await context().db.query(`UPDATE candidates SET status = 'archived', archived_at = now() WHERE id = $1`, [candidate]);
      });
      await assert.rejects(
        uploadFile(pool, storage, { access: accessOf(owner), userId: owner.user.id, meta: { requestId: null } }, candidate, { originalName: 'cv.pdf', bytes: samplePdf() }),
        (error: { code?: string }) => error.code === 'INVALID_STATE',
      );
      assert.deepEqual(await storedFiles(owner.org.id, candidate), []);
      assert.equal(await auditCount(owner.org.id, 'candidate_file.uploaded'), 0);
    });

    test('another file fills the quota meanwhile: 403, stored bytes removed', async () => {
      const { owner, candidate } = await setup();
      await setFileStorageLimit(owner.org.id, 1);
      const storage = storageWithHook(async () => {
        await context().db.query(
          `INSERT INTO candidate_files (organization_id, candidate_id, storage_provider, storage_key, original_file_name, mime_type, size_bytes, uploaded_by_membership_id)
           VALUES ($1, $2, 'local', gen_random_uuid()::text, 'other.pdf', 'application/pdf', $3, $4)`,
          [owner.org.id, candidate, MB, owner.membershipId],
        );
      });
      await assert.rejects(
        uploadFile(pool, storage, { access: accessOf(owner), userId: owner.user.id, meta: { requestId: null } }, candidate, { originalName: 'cv.pdf', bytes: samplePdf() }),
        (error: { code?: string }) => error.code === 'ENTITLEMENT_REQUIRED',
      );
      assert.deepEqual(await storedFiles(owner.org.id, candidate), []);
    });
  });

  describe('⑪ CF-02 link and CF-04 content (T6-6)', () => {
    test('link valid 5 minutes, audited; content: same bytes, stored type, attachment with UTF-8 name, nosniff, no-store', async () => {
      const { owner, candidate, upload } = await setup();
      const bytes = samplePdf(50);
      const file = (await upload(bytes, 'Hồ sơ "Lan".pdf')).json.data;
      const before = Date.now();
      const link = await call('GET', `${filesPath(owner.org.slug, candidate)}/${file.id}/download`, { token: owner.token });
      assert.equal(link.status, 200);
      const expiresAt = new Date(link.json.data.expiresAt).getTime();
      assert.ok(expiresAt >= before + 5 * 60 * 1000 - 1000 && expiresAt <= Date.now() + 5 * 60 * 1000 + 1000);
      assert.match(link.json.data.url, new RegExp(`^/api/v1/orgs/${owner.org.slug}/candidates/${candidate}/files/${file.id}/content\\?expires=\\d+&signature=`));
      assert.deepEqual((await lastAudit(owner.org.id, 'candidate_file.downloaded')).metadata, { candidateId: candidate });

      const content = await call('GET', link.json.data.url, { token: owner.token });
      assert.equal(content.status, 200);
      assert.ok(content.bytes.equals(bytes));
      assert.equal(content.headers.get('content-type'), 'application/pdf');
      assert.equal(content.headers.get('x-content-type-options'), 'nosniff');
      assert.match(content.headers.get('cache-control') ?? '', /no-store/);
      assert.equal(content.headers.get('content-disposition'),
        `attachment; filename="H_ s_ _Lan_.pdf"; filename*=UTF-8''${encodeURIComponent('Hồ sơ "Lan".pdf')}`);
    });

    test('content: changed or expired signature 404; without a session 401; a member out of scope 404', async () => {
      const { owner, candidate, upload } = await setup();
      const file = (await upload(samplePdf(), 'cv.pdf')).json.data;
      const url = (await call('GET', `${filesPath(owner.org.slug, candidate)}/${file.id}/download`, { token: owner.token })).json.data.url as string;
      const changed = url.replace(/signature=(.)/, (_match, first: string) => `signature=${first === 'A' ? 'B' : 'A'}`);
      assert.equal((await call('GET', changed, { token: owner.token })).status, 404);
      const past = Date.now() - 1000;
      const expired = `${filesPath(owner.org.slug, candidate)}/${file.id}/content?expires=${past}&signature=${signFileLink(TEST_FILE_URL_SECRET, owner.org.id, file.id, past)}`;
      assert.equal((await call('GET', expired, { token: owner.token })).status, 404);
      assert.equal((await call('GET', `${filesPath(owner.org.slug, candidate)}/${file.id}/content`, { token: owner.token })).status, 404, 'no query');
      assert.equal((await call('GET', url)).status, 401);
      const manager = await memberWithSession('hiring_manager', owner.org);
      assert.equal((await call('GET', url, { token: manager.token })).status, 404, 'candidate outside the manager\'s scope');
    });

    test('Interviewer in scope gets a link (interview-feedback screen); also for an archived candidate (T6-4)', async () => {
      const { owner, candidate, upload } = await setup();
      const interviewer = await memberWithSession('interviewer', owner.org);
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const app = await applyCandidate(owner.org.id, job, candidate, owner.stages.interview!, owner.membershipId);
      await addInterviewParticipant(owner.org.id, app, interviewer.membershipId, owner.membershipId);
      const file = (await upload(samplePdf(), 'cv.pdf')).json.data;
      await context().db.query(`UPDATE applications SET stage_id = $2, status = 'rejected' WHERE id = $1`, [app, owner.stages.rejected]);
      await context().db.query(`UPDATE candidates SET status = 'archived', archived_at = now() WHERE id = $1`, [candidate]);
      const link = await call('GET', `${filesPath(owner.org.slug, candidate)}/${file.id}/download`, { token: interviewer.token });
      assert.equal(link.status, 200);
      assert.equal((await call('GET', link.json.data.url, { token: interviewer.token })).status, 200);
      const manager = await memberWithSession('hiring_manager', owner.org);
      await assignJob(owner.org.id, await createJobRow(owner.org.id, owner.membershipId), manager.membershipId, owner.membershipId);
      assert.equal((await call('GET', `${filesPath(owner.org.slug, candidate)}/${file.id}/download`, { token: manager.token })).status, 404);
    });
  });

  describe('⑪ CF-03 delete a file (T6-10)', () => {
    test('204; row kept as deleted; bytes removed; audit; gone from CD-03; second delete and link: 404', async () => {
      const { owner, candidate, upload } = await setup();
      const file = (await upload(samplePdf(), 'cv.pdf')).json.data;
      const removed = await call('DELETE', `${filesPath(owner.org.slug, candidate)}/${file.id}`, { token: owner.token });
      assert.equal(removed.status, 204);
      const row = await fileRow(file.id);
      assert.deepEqual([row.status, row.deleted_at !== null], ['deleted', true]);
      assert.deepEqual(await storedFiles(owner.org.id, candidate), []);
      assert.deepEqual((await lastAudit(owner.org.id, 'candidate_file.deleted')).metadata, { candidateId: candidate, mimeType: 'application/pdf', sizeBytes: file.sizeBytes });
      const detail = await call('GET', `/api/v1/orgs/${owner.org.slug}/candidates/${candidate}`, { token: owner.token });
      assert.deepEqual(detail.json.data.files, []);
      assert.equal((await call('DELETE', `${filesPath(owner.org.slug, candidate)}/${file.id}`, { token: owner.token })).status, 404);
      assert.equal((await call('GET', `${filesPath(owner.org.slug, candidate)}/${file.id}/download`, { token: owner.token })).status, 404);
    });

    test('archived candidate: 409, file kept; Viewer: 403; a file of another candidate: 404', async () => {
      const { owner, candidate, upload } = await setup();
      const file = (await upload(samplePdf(), 'cv.pdf')).json.data;
      const otherCandidate = await createCandidateRow(owner.org.id, owner.membershipId);
      assert.equal((await call('DELETE', `${filesPath(owner.org.slug, otherCandidate)}/${file.id}`, { token: owner.token })).status, 404);
      const viewer = await memberWithSession('viewer', owner.org);
      assert.equal((await call('DELETE', `${filesPath(owner.org.slug, candidate)}/${file.id}`, { token: viewer.token })).status, 403);
      await context().db.query(`UPDATE candidates SET status = 'archived', archived_at = now() WHERE id = $1`, [candidate]);
      const refused = await call('DELETE', `${filesPath(owner.org.slug, candidate)}/${file.id}`, { token: owner.token });
      assert.equal(refused.json.error.code, 'INVALID_STATE');
      assert.equal((await fileRow(file.id)).status, 'active');
      assert.equal((await storedFiles(owner.org.id, candidate)).length, 1);
    });
  });
}
