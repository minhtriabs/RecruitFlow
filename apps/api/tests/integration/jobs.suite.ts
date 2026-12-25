// ⑧ Jobs (T5: JB-01..JB-07; T5-1..T5-8, T5-15..T5-17, T5-19..T5-21; contract 01 U-1..U-5; T6-17 and T7-4 for JB-07).
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { describe, test } from 'node:test';
import { context } from '../support/context.js';
import {
  addInterviewParticipant, addMember, applyCandidate, assignJob, auditCount, createApplication, createCandidateRow, createJobRow, createUser,
  memberWithSession, recruitmentFixture, setOpenJobLimit,
} from '../support/fixtures.js';
import { call } from '../support/http.js';

const JOB = { title: 'Backend Developer', employmentType: 'full_time', workplaceType: 'hybrid', headcount: 2 };
const jobsPath = (slug: string) => `/api/v1/orgs/${slug}/jobs`;

async function jobRow(jobId: string) {
  const result = await context().db.query(
    'SELECT status, version, opened_at, closed_at, cancelled_at FROM jobs WHERE id = $1', [jobId],
  );
  return result.rows[0];
}

async function applicationRow(applicationId: string) {
  const result = await context().db.query('SELECT stage_id, status, version FROM applications WHERE id = $1', [applicationId]);
  return result.rows[0];
}

async function lastHistory(applicationId: string) {
  const result = await context().db.query(
    `SELECT from_stage_id, to_stage_id, reason FROM application_stage_history WHERE application_id = $1
     ORDER BY changed_at DESC, id DESC LIMIT 1`, [applicationId],
  );
  return result.rows[0];
}

async function lastAudit(organizationId: string, action: string) {
  const result = await context().db.query(
    'SELECT metadata FROM audit_logs WHERE organization_id = $1 AND action = $2 ORDER BY occurred_at DESC, id DESC LIMIT 1',
    [organizationId, action],
  );
  return result.rows[0]?.metadata;
}

export function registerJobTests(): void {
  describe('⑧ JB-02 create a job', () => {
    test('draft and open; 201 { job, warnings: [] }; assignees with names; audit job.created', async () => {
      const owner = await recruitmentFixture('owner');
      const recruiter = await memberWithSession('recruiter', owner.org);
      const draft = await call('POST', jobsPath(owner.org.slug), { token: owner.token, body: { ...JOB, status: 'draft' } });
      assert.equal(draft.status, 201);
      assert.deepEqual(draft.json.data.warnings, []);
      const job = draft.json.data.job;
      assert.deepEqual(
        [job.status, job.openedAt, job.salaryCurrency, job.location, job.salaryMin, job.description, job.version],
        ['draft', null, 'VND', null, null, null, 1],
      );
      const open = await call('POST', jobsPath(owner.org.slug), {
        token: owner.token, body: { ...JOB, status: 'open', salaryMin: 20_000_000, salaryMax: 30_000_000, membershipIds: [recruiter.membershipId] },
      });
      assert.equal(open.status, 201);
      assert.equal(open.json.data.job.status, 'open');
      assert.notEqual(open.json.data.job.openedAt, null);
      assert.deepEqual(open.json.data.job.assignees, [{ membershipId: recruiter.membershipId, displayName: `Test ${recruiter.user.email}` }]);
      assert.equal(await auditCount(owner.org.id, 'job.created'), 2);
    });

    test('validation: title, salary order, members of another organization or not active → 422', async () => {
      const owner = await recruitmentFixture('owner');
      const missing = await call('POST', jobsPath(owner.org.slug), { token: owner.token, body: { ...JOB, title: '', status: 'draft' } });
      assert.deepEqual([missing.status, missing.json.error.fields.title], [422, 'REQUIRED']);
      const salary = await call('POST', jobsPath(owner.org.slug), { token: owner.token, body: { ...JOB, status: 'draft', salaryMin: 9, salaryMax: 8 } });
      assert.deepEqual([salary.status, salary.json.error.fields], [422, { salaryMax: 'INVALID' }]);
      const stranger = await memberWithSession('recruiter');
      const suspended = await addMember(owner.org.id, (await createUser()).id, 'recruiter', 'suspended');
      for (const id of [stranger.membershipId, suspended]) {
        const bad = await call('POST', jobsPath(owner.org.slug), { token: owner.token, body: { ...JOB, status: 'draft', membershipIds: [id] } });
        assert.deepEqual([bad.status, bad.json.error.fields], [422, { membershipIds: 'INVALID' }]);
      }
      assert.equal(await auditCount(owner.org.id, 'job.created'), 0);
    });

    test('Hiring Manager and Viewer have no job.create: 403', async () => {
      const owner = await recruitmentFixture('owner');
      for (const role of ['hiring_manager', 'viewer'] as const) {
        const member = await memberWithSession(role, owner.org);
        assert.equal((await call('POST', jobsPath(owner.org.slug), { token: member.token, body: { ...JOB, status: 'draft' } })).status, 403);
      }
    });

    test('T5-17: asking open at the limit saves a draft with JOB_SAVED_AS_DRAFT; audit says why', async () => {
      const owner = await recruitmentFixture('owner');
      await setOpenJobLimit(owner.org.id, 1);
      await createJobRow(owner.org.id, owner.membershipId, { status: 'open' });
      const result = await call('POST', jobsPath(owner.org.slug), { token: owner.token, body: { ...JOB, status: 'open' } });
      assert.equal(result.status, 201);
      assert.deepEqual(result.json.data.warnings, [{ code: 'JOB_SAVED_AS_DRAFT', reason: 'ENTITLEMENT_REQUIRED' }]);
      assert.deepEqual([result.json.data.job.status, result.json.data.job.openedAt], ['draft', null]);
      assert.deepEqual(await lastAudit(owner.org.id, 'job.created'), {
        status: 'draft', assignees: [], requestedStatus: 'open', savedAs: 'draft', reason: 'jobs.open.max',
      });
    });

    test('T5-1: the plan value applies without a snapshot (starter: 3); null means no limit', async () => {
      const owner = await recruitmentFixture('owner');
      for (let i = 0; i < 3; i += 1) await createJobRow(owner.org.id, owner.membershipId, { status: 'open' });
      const fourth = await call('POST', jobsPath(owner.org.slug), { token: owner.token, body: { ...JOB, status: 'open' } });
      assert.equal(fourth.json.data.job.status, 'draft', 'starter-monthly allows 3 open jobs');
      const unlimited = await recruitmentFixture('owner');
      await context().db.query(
        `INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
         SELECT organization_id, id, 'jobs.open.max', '{"max": null}'::jsonb, 'starter-monthly' FROM subscriptions WHERE organization_id = $1`,
        [unlimited.org.id],
      );
      for (let i = 0; i < 4; i += 1) await createJobRow(unlimited.org.id, unlimited.membershipId, { status: 'open' });
      const more = await call('POST', jobsPath(unlimited.org.slug), { token: unlimited.token, body: { ...JOB, status: 'open' } });
      assert.deepEqual([more.json.data.job.status, more.json.data.warnings], ['open', []]);
    });

    test('T5-1: two openings at once with one free slot: exactly one is open', async () => {
      const owner = await recruitmentFixture('owner');
      await setOpenJobLimit(owner.org.id, 1);
      const results = await Promise.all([1, 2].map(() => call('POST', jobsPath(owner.org.slug), { token: owner.token, body: { ...JOB, status: 'open' } })));
      assert.deepEqual(results.map((r) => r.status), [201, 201]);
      assert.deepEqual(results.map((r) => r.json.data.job.status).sort(), ['draft', 'open']);
    });
  });

  describe('⑧ JB-01 and JB-03 read jobs', () => {
    test('filters q, status, workplaceType, assignedTo; newest first; cursor paging', async () => {
      const owner = await recruitmentFixture('owner');
      const recruiter = await memberWithSession('recruiter', owner.org);
      const a = await createJobRow(owner.org.id, owner.membershipId, { title: 'Accountant Lead', status: 'draft', createdAgo: '3 minutes' });
      const b = await createJobRow(owner.org.id, owner.membershipId, { title: 'Sales 50%_off', status: 'open', createdAgo: '2 minutes' });
      const c = await createJobRow(owner.org.id, owner.membershipId, { title: 'Backend', status: 'paused', createdAgo: '1 minute' });
      await assignJob(owner.org.id, c, recruiter.membershipId, owner.membershipId);
      const ids = async (query: string) => (await call('GET', `${jobsPath(owner.org.slug)}${query}`, { token: owner.token })).json.data.map((j: { id: string }) => j.id);
      assert.deepEqual(await ids(''), [c, b, a]);
      assert.deepEqual(await ids('?q=aCCOUNTANT'), [a], 'case-insensitive');
      assert.deepEqual(await ids('?q=50%25_'), [b], 'LIKE wildcards are plain text');
      assert.deepEqual(await ids('?status=open'), [b]);
      assert.deepEqual(await ids('?workplaceType=onsite'), [c, b, a]);
      assert.deepEqual(await ids(`?assignedTo=${recruiter.membershipId}`), [c]);
      const first = await call('GET', `${jobsPath(owner.org.slug)}?limit=2`, { token: owner.token });
      assert.equal(first.json.data.length, 2);
      const second = await call('GET', `${jobsPath(owner.org.slug)}?limit=2&cursor=${first.json.page.nextCursor}`, { token: owner.token });
      assert.deepEqual([second.json.data.map((j: { id: string }) => j.id), second.json.page.nextCursor], [[a], null]);
    });

    test('T5-3: active applications per stage and hired count', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId);
      await createApplication(owner.org.id, job, owner.stages.new!, owner.membershipId);
      await createApplication(owner.org.id, job, owner.stages.new!, owner.membershipId);
      await createApplication(owner.org.id, job, owner.stages.offer!, owner.membershipId);
      await createApplication(owner.org.id, job, owner.stages.hired!, owner.membershipId, 'hired');
      await createApplication(owner.org.id, job, owner.stages.rejected!, owner.membershipId, 'rejected');
      const item = (await call('GET', jobsPath(owner.org.slug), { token: owner.token })).json.data[0];
      assert.deepEqual(item.activeByStage, [{ stageId: owner.stages.new, count: 2 }, { stageId: owner.stages.offer, count: 1 }]);
      assert.equal(item.hiredCount, 1);
    });

    test('scope (T5-2): Hiring Manager sees assigned jobs only, Interviewer jobs of own interviews, Viewer all', async () => {
      const owner = await recruitmentFixture('owner');
      const manager = await memberWithSession('hiring_manager', owner.org);
      const interviewer = await memberWithSession('interviewer', owner.org);
      const viewer = await memberWithSession('viewer', owner.org);
      const assigned = await createJobRow(owner.org.id, owner.membershipId, { createdAgo: '3 minutes' });
      const interviewed = await createJobRow(owner.org.id, owner.membershipId, { createdAgo: '2 minutes' });
      const other = await createJobRow(owner.org.id, owner.membershipId, { createdAgo: '1 minute' });
      await assignJob(owner.org.id, assigned, manager.membershipId, owner.membershipId);
      const application = await createApplication(owner.org.id, interviewed, owner.stages.interview!, owner.membershipId);
      await addInterviewParticipant(owner.org.id, application, interviewer.membershipId, owner.membershipId);
      const list = async (token: string) => (await call('GET', jobsPath(owner.org.slug), { token })).json.data.map((j: { id: string }) => j.id);
      assert.deepEqual(await list(manager.token), [assigned]);
      assert.deepEqual(await list(interviewer.token), [interviewed]);
      assert.deepEqual(await list(viewer.token), [other, interviewed, assigned]);
      assert.equal((await call('GET', `${jobsPath(owner.org.slug)}/${other}`, { token: manager.token })).status, 404);
      assert.equal((await call('GET', `${jobsPath(owner.org.slug)}/${interviewed}`, { token: interviewer.token })).status, 200);
      assert.equal((await call('GET', `${jobsPath(owner.org.slug)}/${other}`, { token: interviewer.token })).status, 404);
    });

    test('T5-8: an assignee who is no longer active is left out; the assignment stays', async () => {
      const owner = await recruitmentFixture('owner');
      const recruiter = await memberWithSession('recruiter', owner.org);
      const job = await createJobRow(owner.org.id, owner.membershipId);
      await assignJob(owner.org.id, job, recruiter.membershipId, owner.membershipId);
      await context().db.query(`UPDATE organization_memberships SET status = 'suspended' WHERE id = $1`, [recruiter.membershipId]);
      const read = await call('GET', `${jobsPath(owner.org.slug)}/${job}`, { token: owner.token });
      assert.deepEqual(read.json.data.assignees, []);
      const rows = await context().db.query('SELECT 1 FROM job_assignments WHERE job_id = $1 AND revoked_at IS NULL', [job]);
      assert.equal(rows.rowCount, 1);
    });

    test('another organization, an unknown or a malformed ID: 404', async () => {
      const owner = await recruitmentFixture('owner');
      const outsider = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId);
      assert.equal((await call('GET', `${jobsPath(outsider.org.slug)}/${job}`, { token: outsider.token })).status, 404);
      assert.equal((await call('GET', `${jobsPath(owner.org.slug)}/not-a-uuid`, { token: owner.token })).status, 404);
      assert.equal((await call('GET', `${jobsPath(owner.org.slug)}`, { token: outsider.token })).status, 404, 'not a member');
    });
  });

  describe('⑧ JB-04 edit a job', () => {
    test('only changed fields; version + 1; unchanged values: 200 without write (U-3); stale version: 409', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId, { title: 'Old' });
      const path = `${jobsPath(owner.org.slug)}/${job}`;
      const changed = await call('PATCH', path, { token: owner.token, body: { version: 1, title: 'New', headcount: 1 } });
      assert.deepEqual([changed.status, changed.json.data.title, changed.json.data.version], [200, 'New', 2]);
      assert.deepEqual(await lastAudit(owner.org.id, 'job.updated'), { changes: { title: { from: 'Old', to: 'New' } } });
      const same = await call('PATCH', path, { token: owner.token, body: { version: 2, title: 'New' } });
      assert.deepEqual([same.status, same.json.data.version], [200, 2]);
      assert.equal(await auditCount(owner.org.id, 'job.updated'), 1);
      assert.equal((await call('PATCH', path, { token: owner.token, body: { version: 1, title: 'X' } })).json.error.code, 'VERSION_CONFLICT');
      assert.deepEqual((await call('PATCH', path, { token: owner.token, body: { version: 2 } })).json.error.fields, { request: 'REQUIRED' });
    });

    test('salary order is checked with the stored value; closed or cancelled job: 409 INVALID_STATE', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const path = `${jobsPath(owner.org.slug)}/${job}`;
      assert.equal((await call('PATCH', path, { token: owner.token, body: { version: 1, salaryMax: 10 } })).status, 200);
      const below = await call('PATCH', path, { token: owner.token, body: { version: 2, salaryMin: 11 } });
      assert.deepEqual([below.status, below.json.error.fields], [422, { salaryMin: 'INVALID' }]);
      const closed = await createJobRow(owner.org.id, owner.membershipId, { status: 'closed' });
      const terminal = await call('PATCH', `${jobsPath(owner.org.slug)}/${closed}`, { token: owner.token, body: { version: 1, title: 'X' } });
      assert.deepEqual([terminal.status, terminal.json.error.code], [409, 'INVALID_STATE']);
    });

    test('Hiring Manager edits an assigned job only; Viewer has no job.update', async () => {
      const owner = await recruitmentFixture('owner');
      const manager = await memberWithSession('hiring_manager', owner.org);
      const viewer = await memberWithSession('viewer', owner.org);
      const mine = await createJobRow(owner.org.id, owner.membershipId);
      const notMine = await createJobRow(owner.org.id, owner.membershipId);
      await assignJob(owner.org.id, mine, manager.membershipId, owner.membershipId);
      assert.equal((await call('PATCH', `${jobsPath(owner.org.slug)}/${mine}`, { token: manager.token, body: { version: 1, headcount: 3 } })).status, 200);
      assert.equal((await call('PATCH', `${jobsPath(owner.org.slug)}/${notMine}`, { token: manager.token, body: { version: 1, headcount: 3 } })).status, 404);
      assert.equal((await call('PATCH', `${jobsPath(owner.org.slug)}/${mine}`, { token: viewer.token, body: { version: 2, headcount: 4 } })).status, 403);
    });
  });

  describe('⑧ JB-05 change status', () => {
    const status = (slug: string, token: string, job: string, body: object) => call('POST', `${jobsPath(slug)}/${job}/status`, { token, body });

    test('transitions (T5-5); opened_at keeps the first opening (T5-6); audit job.status_changed', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId, { status: 'draft' });
      assert.equal((await status(owner.org.slug, owner.token, job, { version: 1, status: 'open' })).json.data.status, 'open');
      const firstOpened = (await jobRow(job)).opened_at;
      assert.notEqual(firstOpened, null);
      assert.equal((await status(owner.org.slug, owner.token, job, { version: 2, status: 'paused' })).json.data.status, 'paused');
      assert.equal((await status(owner.org.slug, owner.token, job, { version: 3, status: 'open' })).json.data.status, 'open');
      assert.deepEqual((await jobRow(job)).opened_at, firstOpened);
      assert.deepEqual(await lastAudit(owner.org.id, 'job.status_changed'), { from: 'paused', to: 'open' });
      const draft = await createJobRow(owner.org.id, owner.membershipId, { status: 'draft' });
      const invalid = await status(owner.org.slug, owner.token, draft, { version: 1, status: 'paused' });
      assert.deepEqual([invalid.status, invalid.json.error.code], [409, 'INVALID_STATE']);
      assert.equal((await status(owner.org.slug, owner.token, draft, { version: 1, status: 'draft' })).status, 422, 'draft cannot be reached again');
    });

    test('same status: 200 without write (T5-15); check order version → same status → transition → limit (T5-16)', async () => {
      const owner = await recruitmentFixture('owner');
      await setOpenJobLimit(owner.org.id, 1);
      const open = await createJobRow(owner.org.id, owner.membershipId, { status: 'open' });
      const before = await auditCount(owner.org.id);
      const same = await status(owner.org.slug, owner.token, open, { version: 1, status: 'open' });
      assert.deepEqual([same.status, same.json.data.version], [200, 1]);
      assert.equal(await auditCount(owner.org.id), before);
      assert.equal((await status(owner.org.slug, owner.token, open, { version: 9, status: 'open' })).json.error.code, 'VERSION_CONFLICT');
      const closed = await createJobRow(owner.org.id, owner.membershipId, { status: 'closed' });
      assert.equal((await status(owner.org.slug, owner.token, closed, { version: 9, status: 'open' })).json.error.code, 'VERSION_CONFLICT');
      assert.equal((await status(owner.org.slug, owner.token, closed, { version: 1, status: 'open' })).json.error.code, 'INVALID_STATE', 'transition before limit');
      const paused = await createJobRow(owner.org.id, owner.membershipId, { status: 'paused' });
      const overLimit = await status(owner.org.slug, owner.token, paused, { version: 1, status: 'open' });
      assert.deepEqual([overLimit.status, overLimit.json.error.code], [403, 'ENTITLEMENT_REQUIRED']);
      assert.deepEqual([(await jobRow(paused)).status, (await jobRow(paused)).version], ['paused', 1]);
    });

    test('T5-20, T5-21: closing or cancelling rejects active applications with the fixed reason; others untouched', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const active = await createApplication(owner.org.id, job, owner.stages.offer!, owner.membershipId);
      const hired = await createApplication(owner.org.id, job, owner.stages.hired!, owner.membershipId, 'hired');
      const closed = await status(owner.org.slug, owner.token, job, { version: 1, status: 'closed' });
      assert.deepEqual([closed.status, closed.json.data.status], [200, 'closed']);
      assert.notEqual((await jobRow(job)).closed_at, null);
      assert.deepEqual(await applicationRow(active), { stage_id: owner.stages.rejected, status: 'rejected', version: 2 });
      assert.deepEqual(await lastHistory(active), { from_stage_id: owner.stages.offer, to_stage_id: owner.stages.rejected, reason: 'job_closed' });
      assert.deepEqual((await applicationRow(hired)).status, 'hired');
      assert.deepEqual(await lastAudit(owner.org.id, 'job.status_changed'), { from: 'open', to: 'closed', applicationIds: [active] });

      const second = await createJobRow(owner.org.id, owner.membershipId, { status: 'paused' });
      const app2 = await createApplication(owner.org.id, second, owner.stages.new!, owner.membershipId);
      const noReason = await status(owner.org.slug, owner.token, second, { version: 1, status: 'cancelled' });
      assert.deepEqual([noReason.status, noReason.json.error.fields], [422, { reason: 'REQUIRED' }]);
      assert.equal((await status(owner.org.slug, owner.token, second, { version: 1, status: 'cancelled', reason: 'Created by mistake' })).status, 200);
      assert.equal((await lastHistory(app2)).reason, 'job_cancelled');
      assert.deepEqual(await lastAudit(owner.org.id, 'job.status_changed'), { from: 'paused', to: 'cancelled', reason: 'Created by mistake', applicationIds: [app2] });
    });
  });

  describe('⑧ JB-06 assignments', () => {
    test('full list: new people inserted, missing ones revoked; no change → no audit; invalid member → 422', async () => {
      const owner = await recruitmentFixture('owner');
      const a = await memberWithSession('recruiter', owner.org);
      const b = await memberWithSession('hiring_manager', owner.org);
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const path = `${jobsPath(owner.org.slug)}/${job}/assignments`;
      const first = await call('PUT', path, { token: owner.token, body: { membershipIds: [a.membershipId, b.membershipId] } });
      assert.deepEqual(first.json.data.assignees.map((x: { membershipId: string }) => x.membershipId).sort(), [a.membershipId, b.membershipId].sort());
      const second = await call('PUT', path, { token: owner.token, body: { membershipIds: [b.membershipId] } });
      assert.deepEqual(second.json.data.assignees.map((x: { membershipId: string }) => x.membershipId), [b.membershipId]);
      const revoked = await context().db.query('SELECT revoked_at FROM job_assignments WHERE job_id = $1 AND membership_id = $2', [job, a.membershipId]);
      assert.notEqual(revoked.rows[0].revoked_at, null);
      assert.deepEqual(await lastAudit(owner.org.id, 'job.assignments_changed'), { added: [], removed: [a.membershipId] });
      await call('PUT', path, { token: owner.token, body: { membershipIds: [b.membershipId] } });
      assert.equal(await auditCount(owner.org.id, 'job.assignments_changed'), 2);
      const stranger = await memberWithSession('recruiter');
      const bad = await call('PUT', path, { token: owner.token, body: { membershipIds: [stranger.membershipId] } });
      assert.deepEqual([bad.status, bad.json.error.fields], [422, { membershipIds: 'INVALID' }]);
    });

    test('Hiring Manager has no job.assign: 403', async () => {
      const owner = await recruitmentFixture('owner');
      const manager = await memberWithSession('hiring_manager', owner.org);
      const job = await createJobRow(owner.org.id, owner.membershipId);
      await assignJob(owner.org.id, job, manager.membershipId, owner.membershipId);
      assert.equal((await call('PUT', `${jobsPath(owner.org.slug)}/${job}/assignments`, { token: manager.token, body: { membershipIds: [] } })).status, 403);
    });
  });

  describe('⑧ JB-07 reopen (T5-19)', () => {
    const reopen = (slug: string, token: string, job: string, body: object) => call('POST', `${jobsPath(slug)}/${job}/reopen`, { token, body });

    test('closed job → paused; applications closed by it go back to their stage; manual rejections stay', async () => {
      const owner = await recruitmentFixture('owner');
      const recruiter = await memberWithSession('recruiter', owner.org);
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const app = await createApplication(owner.org.id, job, owner.stages.interview!, owner.membershipId);
      const manual = await createApplication(owner.org.id, job, owner.stages.rejected!, owner.membershipId, 'rejected');
      await call('POST', `${jobsPath(owner.org.slug)}/${job}/status`, { token: owner.token, body: { version: 1, status: 'closed' } });
      const result = await reopen(owner.org.slug, recruiter.token, job, { version: 2, reason: 'Closed too early' });
      assert.deepEqual([result.status, result.json.data.status, result.json.data.version], [200, 'paused', 3]);
      const row = await jobRow(job);
      assert.deepEqual([row.closed_at, row.opened_at !== null], [null, true]);
      assert.deepEqual(await applicationRow(app), { stage_id: owner.stages.interview, status: 'active', version: 3 });
      assert.deepEqual(await lastHistory(app), { from_stage_id: owner.stages.rejected, to_stage_id: owner.stages.interview, reason: 'job_reopened' });
      assert.equal((await applicationRow(manual)).status, 'rejected');
      assert.deepEqual(await lastAudit(owner.org.id, 'job.reopened'), { from: 'closed', to: 'paused', reason: 'Closed too early', applicationIds: [app] });
    });

    test('a cancelled job that was never opened goes back to draft (T5-19d)', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId, { status: 'draft' });
      await call('POST', `${jobsPath(owner.org.slug)}/${job}/status`, { token: owner.token, body: { version: 1, status: 'cancelled', reason: 'Mistake' } });
      const result = await reopen(owner.org.slug, owner.token, job, { version: 2, reason: 'Needed after all' });
      assert.deepEqual([result.json.data.status, result.json.data.cancelledAt, result.json.data.openedAt], ['draft', null, null]);
    });

    test('not closed or cancelled: 409; stale version: 409; reason required: 422; Hiring Manager has no job.reopen: 403', async () => {
      const owner = await recruitmentFixture('owner');
      const manager = await memberWithSession('hiring_manager', owner.org);
      const open = await createJobRow(owner.org.id, owner.membershipId);
      assert.equal((await reopen(owner.org.slug, owner.token, open, { version: 1, reason: 'x' })).json.error.code, 'INVALID_STATE');
      const closed = await createJobRow(owner.org.id, owner.membershipId, { status: 'closed' });
      assert.equal((await reopen(owner.org.slug, owner.token, closed, { version: 5, reason: 'x' })).json.error.code, 'VERSION_CONFLICT');
      assert.deepEqual((await reopen(owner.org.slug, owner.token, closed, { version: 1 })).json.error.fields, { reason: 'REQUIRED' });
      await assignJob(owner.org.id, closed, manager.membershipId, owner.membershipId);
      assert.equal((await reopen(owner.org.slug, manager.token, closed, { version: 1, reason: 'x' })).status, 403);
    });
  });
  describe('⑧ JB-07 and archived candidates (T6-17)', () => {
    const reopen = (slug: string, token: string, job: string, body: object) => call('POST', `${jobsPath(slug)}/${job}/reopen`, { token, body });

    test('only applications of active candidates come back; the one of the archived candidate stays rejected and is listed in the audit', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const kept = await createCandidateRow(owner.org.id, owner.membershipId);
      const archived = await createCandidateRow(owner.org.id, owner.membershipId);
      const back = await applyCandidate(owner.org.id, job, kept, owner.stages.interview!, owner.membershipId);
      const skipped = await applyCandidate(owner.org.id, job, archived, owner.stages.screening!, owner.membershipId);
      await call('POST', `${jobsPath(owner.org.slug)}/${job}/status`, { token: owner.token, body: { version: 1, status: 'closed' } });
      // No active application is left, so CD-05 may archive the candidate (T6-2).
      const archive = await call('POST', `/api/v1/orgs/${owner.org.slug}/candidates/${archived}/archive`, { token: owner.token, body: { version: 1 } });
      assert.equal(archive.status, 200);

      const result = await reopen(owner.org.slug, owner.token, job, { version: 2, reason: 'Closed too early' });
      assert.equal(result.status, 200);
      assert.deepEqual(await applicationRow(back), { stage_id: owner.stages.interview, status: 'active', version: 3 });
      assert.deepEqual(await applicationRow(skipped), { stage_id: owner.stages.rejected, status: 'rejected', version: 2 });
      assert.deepEqual(await lastHistory(skipped), { from_stage_id: owner.stages.screening, to_stage_id: owner.stages.rejected, reason: 'job_closed' });
      assert.deepEqual(await lastAudit(owner.org.id, 'job.reopened'), {
        from: 'closed', to: 'paused', reason: 'Closed too early', applicationIds: [back], skippedApplicationIds: [skipped],
      });
    });

    test('a candidate archived while JB-07 waits for its row is skipped (share lock and recheck)', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId, { status: 'closed' });
      const candidate = await createCandidateRow(owner.org.id, owner.membershipId);
      // Closed by the job: rejected now, the last history row came from Screening with reason job_closed.
      const app = await applyCandidate(owner.org.id, job, candidate, owner.stages.rejected!, owner.membershipId, 'rejected');
      await context().db.query(
        `INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id, reason)
         VALUES ($1, $2, $3, $4, $5, 'job_closed')`,
        [owner.org.id, app, owner.stages.screening, owner.stages.rejected, owner.membershipId],
      );
      // A transaction like CD-05: it holds the candidate row until it archives the candidate.
      const holder = await context().db.connect();
      try {
        await holder.query('BEGIN');
        await holder.query('SELECT 1 FROM candidates WHERE id = $1 FOR UPDATE', [candidate]);
        const pending = reopen(owner.org.slug, owner.token, job, { version: 1, reason: 'Reopen' });
        let waiting = 0;
        for (let tries = 0; tries < 100 && waiting === 0; tries += 1) {
          await wait(20);
          waiting = (await context().db.query<{ n: number }>(
            `SELECT count(DISTINCT l.pid)::int AS n FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
             WHERE NOT l.granted AND a.datname = current_database() AND a.application_name = 'recruitflow-api'`,
          )).rows[0]!.n;
        }
        assert.equal(waiting, 1, 'JB-07 waited on the candidate row');
        await holder.query(`UPDATE candidates SET status = 'archived', archived_at = now() WHERE id = $1`, [candidate]);
        await holder.query('COMMIT');
        const result = await pending;
        assert.deepEqual([result.status, result.json.data.status], [200, 'paused']);
      } finally {
        holder.release();
      }
      assert.equal((await applicationRow(app)).status, 'rejected');
      assert.deepEqual((await lastAudit(owner.org.id, 'job.reopened')).skippedApplicationIds, [app]);
    });
  });
  describe('⑧ JB-07 and disabled stages (T7-4)', () => {
    test('an application whose previous stage is disabled now goes back to the default stage', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const app = await createApplication(owner.org.id, job, owner.stages.offer!, owner.membershipId);
      await call('POST', `${jobsPath(owner.org.slug)}/${job}/status`, { token: owner.token, body: { version: 1, status: 'closed' } });
      // Offer has no active application any more, so it may be disabled (PL-03).
      await context().db.query('UPDATE pipeline_stages SET is_active = FALSE WHERE id = $1', [owner.stages.offer]);
      const result = await call('POST', `${jobsPath(owner.org.slug)}/${job}/reopen`, { token: owner.token, body: { version: 2, reason: 'Reopen' } });
      assert.equal(result.status, 200);
      assert.deepEqual(await applicationRow(app), { stage_id: owner.stages.new, status: 'active', version: 3 });
      assert.deepEqual(await lastHistory(app), { from_stage_id: owner.stages.rejected, to_stage_id: owner.stages.new, reason: 'job_reopened' });
    });
  });
}
