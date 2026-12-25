// ⑩ Candidates (T6: CD-01..CD-06; T6-1..T6-4, T6-11..T6-14; Q-03, Q-04; contract 01 U-1..U-5; contract 02 §3).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { context } from '../support/context.js';
import {
  addInterviewParticipant, applyCandidate, assignJob, auditCount, createCandidateRow, createJobRow, memberWithSession,
  recruitmentFixture,
} from '../support/fixtures.js';
import { call } from '../support/http.js';

const candidatesPath = (slug: string) => `/api/v1/orgs/${slug}/candidates`;

async function candidateRow(candidateId: string) {
  const result = await context().db.query(
    'SELECT full_name, email, phone, notes, status, archived_at, version FROM candidates WHERE id = $1', [candidateId],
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

/** An organization with stages, an Owner, and one member of each other role. */
async function team() {
  const owner = await recruitmentFixture('owner');
  const [recruiter, manager, interviewer, viewer] = await Promise.all(
    (['recruiter', 'hiring_manager', 'interviewer', 'viewer'] as const).map((role) => memberWithSession(role, owner.org)),
  );
  return { owner, recruiter: recruiter!, manager: manager!, interviewer: interviewer!, viewer: viewer! };
}

export function registerCandidateTests(): void {
  describe('⑩ CD-02 create a candidate', () => {
    test('201 { candidate, possibleDuplicates: [] }; email lower-cased, blanks become null; audit has field names only', async () => {
      const { owner, recruiter } = await team();
      const result = await call('POST', candidatesPath(owner.org.slug), {
        token: recruiter.token,
        body: { fullName: '  Nguyễn Văn A ', email: ' An.Nguyen@Example.TEST ', phone: '   ', summary: 'Kế toán 5 năm', notes: 'Lương mong muốn 25tr' },
      });
      assert.equal(result.status, 201);
      assert.deepEqual(result.json.data.possibleDuplicates, []);
      const candidate = result.json.data.candidate;
      assert.deepEqual(
        [candidate.fullName, candidate.email, candidate.phone, candidate.location, candidate.notes, candidate.status, candidate.archivedAt, candidate.files, candidate.version],
        ['Nguyễn Văn A', 'an.nguyen@example.test', null, null, 'Lương mong muốn 25tr', 'active', null, [], 1],
      );
      const audit = await lastAudit(owner.org.id, 'candidate.created');
      assert.equal(audit.resource_id, candidate.id);
      assert.deepEqual(audit.metadata, { fields: ['fullName', 'email', 'summary', 'notes'] });
      assert.ok(!JSON.stringify(audit.metadata).includes('Nguyễn'), 'no personal value in the audit (T6-13)');
    });

    test('same email: created anyway, other candidates of any status come back as possibleDuplicates (T6-12)', async () => {
      const { owner } = await team();
      const old = await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'Old Lan', email: 'lan@example.test', status: 'archived' });
      const result = await call('POST', candidatesPath(owner.org.slug), { token: owner.token, body: { fullName: 'Lan', email: 'LAN@example.test' } });
      assert.equal(result.status, 201);
      assert.deepEqual(result.json.data.possibleDuplicates, [{ id: old, fullName: 'Old Lan' }]);
      assert.deepEqual((await lastAudit(owner.org.id, 'candidate.created')).metadata.possibleDuplicateIds, [old]);
      const other = await recruitmentFixture('owner');
      const elsewhere = await call('POST', candidatesPath(other.org.slug), { token: other.token, body: { fullName: 'Lan', email: 'lan@example.test' } });
      assert.deepEqual(elsewhere.json.data.possibleDuplicates, [], 'another organization is never compared');
    });

    test('422 for a missing name or a bad email; Hiring Manager, Interviewer, Viewer have no candidate.create: 403', async () => {
      const { owner, manager, interviewer, viewer } = await team();
      const missing = await call('POST', candidatesPath(owner.org.slug), { token: owner.token, body: { fullName: '  ' } });
      assert.deepEqual([missing.status, missing.json.error.fields], [422, { fullName: 'TOO_SHORT' }]);
      const badEmail = await call('POST', candidatesPath(owner.org.slug), { token: owner.token, body: { fullName: 'A', email: 'not-an-email' } });
      assert.deepEqual([badEmail.status, badEmail.json.error.fields], [422, { email: 'INVALID' }]);
      for (const member of [manager, interviewer, viewer]) {
        assert.equal((await call('POST', candidatesPath(owner.org.slug), { token: member.token, body: { fullName: 'A' } })).status, 403);
      }
    });
  });

  describe('⑩ CD-03 read a candidate; scope and notes (T6-1, contract 02 §3)', () => {
    test('notes: Owner, Admin, Recruiter, Hiring Manager see them; Interviewer and Viewer get no notes field', async () => {
      const { owner, manager, interviewer, viewer } = await team();
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const candidate = await createCandidateRow(owner.org.id, owner.membershipId, { notes: 'Internal' });
      const application = await applyCandidate(owner.org.id, job, candidate, owner.stages.new!, owner.membershipId);
      await assignJob(owner.org.id, job, manager.membershipId, owner.membershipId);
      await addInterviewParticipant(owner.org.id, application, interviewer.membershipId, owner.membershipId);
      for (const member of [owner, manager]) {
        const result = await call('GET', `${candidatesPath(owner.org.slug)}/${candidate}`, { token: member.token });
        assert.equal(result.json.data.notes, 'Internal');
      }
      for (const member of [interviewer, viewer]) {
        const result = await call('GET', `${candidatesPath(owner.org.slug)}/${candidate}`, { token: member.token });
        assert.equal(result.status, 200);
        assert.ok(!('notes' in result.json.data), 'the field is left out, not null');
      }
    });

    test('Hiring Manager: only candidates with an application to an assigned job; Interviewer: only candidates of own interviews', async () => {
      const { owner, manager, interviewer } = await team();
      const assigned = await createJobRow(owner.org.id, owner.membershipId);
      const other = await createJobRow(owner.org.id, owner.membershipId);
      await assignJob(owner.org.id, assigned, manager.membershipId, owner.membershipId);
      const inScope = await createCandidateRow(owner.org.id, owner.membershipId);
      const outOfScope = await createCandidateRow(owner.org.id, owner.membershipId);
      const noApplication = await createCandidateRow(owner.org.id, owner.membershipId);
      const app = await applyCandidate(owner.org.id, assigned, inScope, owner.stages.new!, owner.membershipId);
      await applyCandidate(owner.org.id, other, outOfScope, owner.stages.new!, owner.membershipId);
      await addInterviewParticipant(owner.org.id, app, interviewer.membershipId, owner.membershipId);
      const get = (token: string, id: string) => call('GET', `${candidatesPath(owner.org.slug)}/${id}`, { token }).then((r) => r.status);
      assert.deepEqual([await get(manager.token, inScope), await get(manager.token, outOfScope), await get(manager.token, noApplication)], [200, 404, 404]);
      assert.deepEqual([await get(interviewer.token, inScope), await get(interviewer.token, outOfScope)], [200, 404]);
      assert.equal(await get(owner.token, noApplication), 200);
    });

    test('another organization\'s candidate and a non-UUID ID: 404', async () => {
      const { owner } = await team();
      const other = await recruitmentFixture('owner');
      const foreign = await createCandidateRow(other.org.id, other.membershipId);
      assert.equal((await call('GET', `${candidatesPath(owner.org.slug)}/${foreign}`, { token: owner.token })).status, 404);
      assert.equal((await call('GET', `${candidatesPath(owner.org.slug)}/not-a-uuid`, { token: owner.token })).status, 404);
    });
  });

  describe('⑩ CD-01 list candidates (T6-11)', () => {
    test('active by default; status=archived and all; newest first; cursor paging', async () => {
      const { owner, viewer } = await team();
      const older = await createCandidateRow(owner.org.id, owner.membershipId, { createdAgo: '2 minutes' });
      const newer = await createCandidateRow(owner.org.id, owner.membershipId, { createdAgo: '1 minute' });
      const archived = await createCandidateRow(owner.org.id, owner.membershipId, { status: 'archived' });
      const list = async (query: string) => (await call('GET', `${candidatesPath(owner.org.slug)}${query}`, { token: viewer.token })).json;
      assert.deepEqual((await list('')).data.map((c: { id: string }) => c.id), [newer, older]);
      assert.deepEqual((await list('?status=archived')).data.map((c: { id: string }) => c.id), [archived]);
      assert.deepEqual((await list('?status=all')).data.map((c: { id: string }) => c.id), [archived, newer, older]);
      const first = await list('?limit=1');
      assert.deepEqual(first.data.map((c: { id: string }) => c.id), [newer]);
      const second = await list(`?limit=1&cursor=${first.page.nextCursor}`);
      assert.deepEqual([second.data.map((c: { id: string }) => c.id), second.page.nextCursor], [[older], null]);
      assert.ok(!('notes' in first.data[0]) && !('summary' in first.data[0]), 'list items carry no notes or summary');
    });

    test('q matches name or email, case-insensitive, never notes; LIKE wildcards are literal', async () => {
      const { owner } = await team();
      const byName = await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'Trần Thị Bích Ngoc' });
      const byEmail = await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'X', email: 'mai_tran@example.test' });
      await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'Y', notes: 'ngoc mai_tran' });
      const search = async (q: string) => (await call('GET', `${candidatesPath(owner.org.slug)}?q=${encodeURIComponent(q)}`, { token: owner.token }))
        .json.data.map((c: { id: string }) => c.id).sort();
      // Case-insensitivity is checked on ASCII letters: for letters with marks it follows the database locale.
      assert.deepEqual(await search('NGOC'), [byName]);
      assert.deepEqual(await search('Bích'), [byName]);
      assert.deepEqual(await search('MAI_TRAN'), [byEmail]);
      assert.deepEqual(await search('i_t'), [byEmail]);
      assert.deepEqual(await search('i%t'), []);
    });

    test('jobId: any application to the job; stageId: an active application in that stage; latestApplication', async () => {
      const { owner } = await team();
      const job = await createJobRow(owner.org.id, owner.membershipId, { title: 'Kế toán' });
      const otherJob = await createJobRow(owner.org.id, owner.membershipId);
      const active = await createCandidateRow(owner.org.id, owner.membershipId);
      const rejected = await createCandidateRow(owner.org.id, owner.membershipId);
      const elsewhere = await createCandidateRow(owner.org.id, owner.membershipId);
      const app = await applyCandidate(owner.org.id, job, active, owner.stages.screening!, owner.membershipId);
      await applyCandidate(owner.org.id, job, rejected, owner.stages.rejected!, owner.membershipId, 'rejected');
      await applyCandidate(owner.org.id, otherJob, elsewhere, owner.stages.screening!, owner.membershipId);
      const list = async (query: string) => (await call('GET', `${candidatesPath(owner.org.slug)}${query}`, { token: owner.token })).json.data;
      assert.deepEqual((await list(`?jobId=${job}`)).map((c: { id: string }) => c.id).sort(), [active, rejected].sort());
      assert.deepEqual((await list(`?stageId=${owner.stages.screening}&jobId=${job}`)).map((c: { id: string }) => c.id), [active]);
      assert.deepEqual((await list(`?stageId=${owner.stages.rejected}`)), [], 'only active applications count for stageId');
      const item = (await list(`?jobId=${job}`)).find((c: { id: string }) => c.id === active);
      assert.deepEqual(item.latestApplication, {
        id: app, status: 'active', job: { id: job, title: 'Kế toán' }, stage: { id: owner.stages.screening, name: 'Screening', stageType: 'active' },
      });
      const without = await createCandidateRow(owner.org.id, owner.membershipId);
      assert.equal((await list('')).find((c: { id: string }) => c.id === without).latestApplication, null);
    });

    test('Hiring Manager: only candidates in scope, and latestApplication only from assigned jobs', async () => {
      const { owner, manager } = await team();
      const assigned = await createJobRow(owner.org.id, owner.membershipId);
      const other = await createJobRow(owner.org.id, owner.membershipId);
      await assignJob(owner.org.id, assigned, manager.membershipId, owner.membershipId);
      const candidate = await createCandidateRow(owner.org.id, owner.membershipId);
      await createCandidateRow(owner.org.id, owner.membershipId);
      const mine = await applyCandidate(owner.org.id, assigned, candidate, owner.stages.new!, owner.membershipId);
      // A newer application to a job the manager may not see.
      await applyCandidate(owner.org.id, other, candidate, owner.stages.offer!, owner.membershipId);
      const result = await call('GET', candidatesPath(owner.org.slug), { token: manager.token });
      assert.deepEqual(result.json.data.map((c: { id: string }) => c.id), [candidate]);
      assert.equal(result.json.data[0].latestApplication.id, mine);
      assert.equal((await call('GET', `${candidatesPath(owner.org.slug)}?jobId=${other}`, { token: manager.token })).json.data.length, 0);
    });

    test('bad filters: 422', async () => {
      const { owner } = await team();
      const result = await call('GET', `${candidatesPath(owner.org.slug)}?status=deleted&jobId=x`, { token: owner.token });
      assert.deepEqual([result.status, Object.keys(result.json.error.fields).sort()], [422, ['jobId', 'status']]);
    });
  });

  describe('⑩ CD-04 update a candidate (U-1..U-5, T6-4)', () => {
    test('changed fields only; version +1; audit lists field names; same values → 200, nothing written', async () => {
      const { owner, recruiter } = await team();
      const candidate = await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'A', email: 'a@example.test' });
      const patch = (body: object) => call('PATCH', `${candidatesPath(owner.org.slug)}/${candidate}`, { token: recruiter.token, body });
      const result = await patch({ version: 1, fullName: 'A', phone: '0909 123 456', email: 'A@EXAMPLE.TEST' });
      assert.deepEqual([result.status, result.json.data.phone, result.json.data.version], [200, '0909 123 456', 2]);
      assert.deepEqual((await lastAudit(owner.org.id, 'candidate.updated')).metadata, { fields: ['phone'] });
      const before = await auditCount(owner.org.id, 'candidate.updated');
      const same = await patch({ version: 2, phone: '0909 123 456', email: 'a@example.test' });
      assert.deepEqual([same.status, same.json.data.version], [200, 2]);
      assert.equal(await auditCount(owner.org.id, 'candidate.updated'), before);
      const cleared = await patch({ version: 2, phone: '' });
      assert.deepEqual([cleared.json.data.phone, (await candidateRow(candidate)).phone], [null, null]);
    });

    test('stale version: 409 even without a difference; empty body: 422; archived: 409; Hiring Manager: 403', async () => {
      const { owner, manager } = await team();
      const candidate = await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'A' });
      const patch = (token: string, body: object, id = candidate) => call('PATCH', `${candidatesPath(owner.org.slug)}/${id}`, { token, body });
      assert.equal((await patch(owner.token, { version: 7, fullName: 'A' })).json.error.code, 'VERSION_CONFLICT');
      assert.deepEqual((await patch(owner.token, { version: 1 })).json.error.fields, { request: 'REQUIRED' });
      const archived = await createCandidateRow(owner.org.id, owner.membershipId, { status: 'archived' });
      assert.equal((await patch(owner.token, { version: 1, fullName: 'B' }, archived)).json.error.code, 'INVALID_STATE');
      assert.equal((await patch(manager.token, { version: 1, fullName: 'B' })).status, 403);
    });
  });

  describe('⑩ CD-05 archive and CD-06 restore (T6-2, T6-3, T6-14; Q-04)', () => {
    test('refused while an application is active; allowed with only closed ones; archived_at set; audit', async () => {
      const { owner, recruiter } = await team();
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const candidate = await createCandidateRow(owner.org.id, owner.membershipId);
      const active = await applyCandidate(owner.org.id, job, candidate, owner.stages.interview!, owner.membershipId);
      await applyCandidate(owner.org.id, await createJobRow(owner.org.id, owner.membershipId), candidate, owner.stages.hired!, owner.membershipId, 'hired');
      const archive = (version: number) => call('POST', `${candidatesPath(owner.org.slug)}/${candidate}/archive`, { token: recruiter.token, body: { version } });
      const refused = await archive(1);
      assert.deepEqual([refused.status, refused.json.error.code], [409, 'INVALID_STATE']);
      assert.equal((await candidateRow(candidate)).status, 'active');
      await context().db.query(`UPDATE applications SET stage_id = $2, status = 'rejected' WHERE id = $1`, [active, owner.stages.rejected]);
      const done = await archive(1);
      assert.deepEqual([done.status, done.json.data.status, done.json.data.version, done.json.data.archivedAt !== null], [200, 'archived', 2, true]);
      assert.notEqual((await lastAudit(owner.org.id, 'candidate.archived')), undefined);
    });

    test('archive twice with the current version: 200, nothing written; stale version: 409; restore; restore twice', async () => {
      const { owner } = await team();
      const candidate = await createCandidateRow(owner.org.id, owner.membershipId);
      const post = (action: string, version: number) => call('POST', `${candidatesPath(owner.org.slug)}/${candidate}/${action}`, { token: owner.token, body: { version } });
      assert.equal((await post('archive', 1)).json.data.version, 2);
      const again = await post('archive', 2);
      assert.deepEqual([again.status, again.json.data.version], [200, 2]);
      assert.equal(await auditCount(owner.org.id, 'candidate.archived'), 1);
      assert.equal((await post('archive', 1)).json.error.code, 'VERSION_CONFLICT');
      const restored = await post('restore', 2);
      assert.deepEqual([restored.json.data.status, restored.json.data.archivedAt, restored.json.data.version], ['active', null, 3]);
      assert.deepEqual([(await candidateRow(candidate)).archived_at, await auditCount(owner.org.id, 'candidate.restored')], [null, 1]);
      const restoredAgain = await post('restore', 3);
      assert.deepEqual([restoredAgain.status, restoredAgain.json.data.version], [200, 3]);
    });

    test('Hiring Manager, Interviewer, Viewer have no candidate.archive: 403', async () => {
      const { owner, manager, interviewer, viewer } = await team();
      const candidate = await createCandidateRow(owner.org.id, owner.membershipId);
      for (const member of [manager, interviewer, viewer]) {
        for (const action of ['archive', 'restore']) {
          assert.equal((await call('POST', `${candidatesPath(owner.org.slug)}/${candidate}/${action}`, { token: member.token, body: { version: 1 } })).status, 403);
        }
      }
    });
  });
}
