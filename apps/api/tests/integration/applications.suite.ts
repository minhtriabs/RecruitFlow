// ⑫ Applications (T7: AP-01..AP-09; T7-1..T7-10, T7-12, T7-13; T5-19 AP-08, C1, Q-15; contract 01 U-1..U-5; contract 02 §3).
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { describe, test } from 'node:test';
import { context } from '../support/context.js';
import {
  addInterview, applyCandidate, assignJob, auditCount, createCandidateRow, createJobRow, memberWithSession, recruitmentFixture,
} from '../support/fixtures.js';
import { call, type CallResult } from '../support/http.js';

const appsPath = (slug: string) => `/api/v1/orgs/${slug}/applications`;

async function applicationRow(id: string) {
  return (await context().db.query('SELECT stage_id, status, source, version FROM applications WHERE id = $1', [id])).rows[0];
}

async function history(id: string) {
  return (await context().db.query(
    'SELECT from_stage_id, to_stage_id, reason FROM application_stage_history WHERE application_id = $1 ORDER BY changed_at, id', [id],
  )).rows;
}

async function lastAudit(organizationId: string, action: string) {
  return (await context().db.query(
    'SELECT resource_id, metadata FROM audit_logs WHERE organization_id = $1 AND action = $2 ORDER BY occurred_at DESC, id DESC LIMIT 1',
    [organizationId, action],
  )).rows[0];
}

/** Requests of the API waiting on a row lock (pg_locks, as in ④). */
async function waitingRequests(): Promise<number> {
  return (await context().db.query<{ n: number }>(
    `SELECT count(DISTINCT l.pid)::int AS n FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
     WHERE NOT l.granted AND a.datname = current_database() AND a.application_name = 'recruitflow-api'`,
  )).rows[0]!.n;
}

/** Sends the request while a test transaction holds `lockSql`; runs `change` in that transaction, commits, returns the answer. */
async function whileLocked(lockSql: string, params: unknown[], send: () => Promise<CallResult>, change: string, changeParams: unknown[]) {
  const holder = await context().db.connect();
  try {
    await holder.query('BEGIN');
    await holder.query(lockSql, params);
    const pending = send();
    let waiting = 0;
    for (let tries = 0; tries < 100 && waiting === 0; tries += 1) {
      await wait(20);
      waiting = await waitingRequests();
    }
    await holder.query(change, changeParams);
    await holder.query('COMMIT');
    return { waiting, answer: await pending };
  } finally {
    holder.release();
  }
}

async function setup() {
  const owner = await recruitmentFixture('owner');
  const job = await createJobRow(owner.org.id, owner.membershipId, { title: 'Accountant' });
  const candidate = await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'Lan' });
  return { owner, job, candidate, s: owner.stages };
}

export function registerApplicationTests(): void {
  describe('⑫ AP-02 create an application', () => {
    test('201 Application in the default stage; source trimmed; first history row; audit with IDs', async () => {
      const { owner, job, candidate, s } = await setup();
      const recruiter = await memberWithSession('recruiter', owner.org);
      const result = await call('POST', appsPath(owner.org.slug), { token: recruiter.token, body: { jobId: job, candidateId: candidate, source: ' TopCV ' } });
      assert.equal(result.status, 201);
      const a = result.json.data;
      assert.deepEqual(
        [a.job, a.candidate, a.stage, a.status, a.source, a.version, a.nextInterview],
        [{ id: job, title: 'Accountant' }, { id: candidate, fullName: 'Lan' }, { id: s.new, name: 'New', stageType: 'active' }, 'active', 'TopCV', 1, null],
      );
      assert.deepEqual(await history(a.id), [{ from_stage_id: null, to_stage_id: s.new, reason: null }]);
      assert.deepEqual(await lastAudit(owner.org.id, 'application.created'), { resource_id: a.id, metadata: { jobId: job, candidateId: candidate, stageId: s.new } });
      const blank = await call('POST', appsPath(owner.org.slug), {
        token: owner.token, body: { jobId: job, candidateId: await createCandidateRow(owner.org.id, owner.membershipId), source: '  ' },
      });
      assert.equal(blank.json.data.source, null);
    });

    test('job not open, candidate archived: 409; unknown or foreign job/candidate: 422; second active application: DUPLICATE; reapply after rejection: 201', async () => {
      const { owner, job, candidate, s } = await setup();
      const post = (body: object) => call('POST', appsPath(owner.org.slug), { token: owner.token, body });
      for (const status of ['draft', 'paused', 'closed', 'cancelled'] as const) {
        const other = await createJobRow(owner.org.id, owner.membershipId, { status });
        assert.equal((await post({ jobId: other, candidateId: candidate })).json.error.code, 'INVALID_STATE', status);
      }
      const archived = await createCandidateRow(owner.org.id, owner.membershipId, { status: 'archived' });
      assert.equal((await post({ jobId: job, candidateId: archived })).json.error.code, 'INVALID_STATE');
      const foreign = await recruitmentFixture('owner');
      const foreignJob = await createJobRow(foreign.org.id, foreign.membershipId);
      assert.deepEqual((await post({ jobId: foreignJob, candidateId: candidate })).json.error.fields, { jobId: 'INVALID' });
      assert.deepEqual((await post({ jobId: job, candidateId: '00000000-0000-4000-8000-000000000000' })).json.error.fields, { candidateId: 'INVALID' });
      const first = await post({ jobId: job, candidateId: candidate });
      assert.equal(first.status, 201);
      const again = await post({ jobId: job, candidateId: candidate });
      assert.deepEqual([again.status, again.json.error.code], [409, 'DUPLICATE']);
      await context().db.query(`UPDATE applications SET stage_id = $2, status = 'rejected' WHERE id = $1`, [first.json.data.id, s.rejected]);
      assert.equal((await post({ jobId: job, candidateId: candidate })).status, 201);
    });

    test('Hiring Manager, Interviewer, Viewer have no application.create: 403', async () => {
      const { owner, job, candidate } = await setup();
      for (const role of ['hiring_manager', 'interviewer', 'viewer'] as const) {
        const member = await memberWithSession(role, owner.org);
        assert.equal((await call('POST', appsPath(owner.org.slug), { token: member.token, body: { jobId: job, candidateId: candidate } })).status, 403);
      }
    });

    test('U-17: a candidate archived while AP-02 waits for its row: 409, no application', async () => {
      const { owner, job, candidate } = await setup();
      const { waiting, answer } = await whileLocked(
        'SELECT 1 FROM candidates WHERE id = $1 FOR UPDATE', [candidate],
        () => call('POST', appsPath(owner.org.slug), { token: owner.token, body: { jobId: job, candidateId: candidate } }),
        `UPDATE candidates SET status = 'archived', archived_at = now() WHERE id = $1`, [candidate],
      );
      assert.equal(waiting, 1, 'AP-02 waited on the candidate row');
      assert.deepEqual([answer.status, answer.json.error.code], [409, 'INVALID_STATE']);
      assert.equal((await context().db.query('SELECT count(*)::int AS n FROM applications WHERE candidate_id = $1', [candidate])).rows[0].n, 0);
    });

    test('a job closed while AP-02 waits for its row: 409, no application', async () => {
      const { owner, job, candidate } = await setup();
      const { waiting, answer } = await whileLocked(
        'SELECT 1 FROM jobs WHERE id = $1 FOR UPDATE', [job],
        () => call('POST', appsPath(owner.org.slug), { token: owner.token, body: { jobId: job, candidateId: candidate } }),
        `UPDATE jobs SET status = 'closed', closed_at = now() WHERE id = $1`, [job],
      );
      assert.equal(waiting, 1, 'AP-02 waited on the job row');
      assert.equal(answer.json.error.code, 'INVALID_STATE');
    });

    test('CD-05 after AP-02: the candidate now has an active application, archiving is refused', async () => {
      const { owner, job, candidate } = await setup();
      assert.equal((await call('POST', appsPath(owner.org.slug), { token: owner.token, body: { jobId: job, candidateId: candidate } })).status, 201);
      const archive = await call('POST', `/api/v1/orgs/${owner.org.slug}/candidates/${candidate}/archive`, { token: owner.token, body: { version: 1 } });
      assert.equal(archive.json.error.code, 'INVALID_STATE');
    });
  });

  describe('⑫ AP-01 list applications and AP-03 history (T7-9, T7-10)', () => {
    test('newest first, filters, paging; Hiring Manager sees assigned jobs only, Interviewer own interviews only', async () => {
      const { owner, job, candidate, s } = await setup();
      const manager = await memberWithSession('hiring_manager', owner.org);
      const interviewer = await memberWithSession('interviewer', owner.org);
      const other = await createJobRow(owner.org.id, owner.membershipId);
      await assignJob(owner.org.id, job, manager.membershipId, owner.membershipId);
      const a1 = await applyCandidate(owner.org.id, job, candidate, s.new!, owner.membershipId);
      const a2 = await applyCandidate(owner.org.id, other, candidate, s.rejected!, owner.membershipId, 'rejected');
      await context().db.query(`UPDATE applications SET created_at = now() - interval '1 minute' WHERE id = $1`, [a1]);
      await addInterview(owner.org.id, a2, owner.membershipId, { participants: [interviewer.membershipId] });
      const list = async (token: string, query = '') => (await call('GET', `${appsPath(owner.org.slug)}${query}`, { token })).json;
      assert.deepEqual((await list(owner.token)).data.map((a: { id: string }) => a.id), [a2, a1]);
      assert.deepEqual((await list(owner.token, `?jobId=${job}`)).data.map((a: { id: string }) => a.id), [a1]);
      assert.deepEqual((await list(owner.token, '?status=rejected')).data.map((a: { id: string }) => a.id), [a2]);
      assert.deepEqual((await list(owner.token, `?candidateId=${candidate}&limit=1`)).page.nextCursor !== null, true);
      const page2 = await list(owner.token, `?limit=1&cursor=${(await list(owner.token, '?limit=1')).page.nextCursor}`);
      assert.deepEqual(page2.data.map((a: { id: string }) => a.id), [a1]);
      assert.deepEqual((await list(manager.token)).data.map((a: { id: string }) => a.id), [a1]);
      assert.deepEqual((await list(interviewer.token)).data.map((a: { id: string }) => a.id), [a2]);
    });

    test('nextInterview: earliest future scheduled interview, null when the application ended; Interviewer sees only own', async () => {
      const { owner, job, candidate, s } = await setup();
      const interviewer = await memberWithSession('interviewer', owner.org);
      const app = await applyCandidate(owner.org.id, job, candidate, s.interview!, owner.membershipId);
      await addInterview(owner.org.id, app, owner.membershipId, { startsIn: '-1 day' });
      await addInterview(owner.org.id, app, owner.membershipId, { startsIn: '1 hour', status: 'cancelled' });
      const earliest = await addInterview(owner.org.id, app, owner.membershipId, { startsIn: '2 days' });
      const mine = await addInterview(owner.org.id, app, owner.membershipId, { startsIn: '3 days', participants: [interviewer.membershipId] });
      const next = async (token: string) => (await call('GET', `${appsPath(owner.org.slug)}?jobId=${job}`, { token })).json.data[0].nextInterview;
      assert.equal((await next(owner.token)).id, earliest);
      assert.equal((await next(interviewer.token)).id, mine);
      await context().db.query(`UPDATE applications SET stage_id = $2, status = 'rejected' WHERE id = $1`, [app, s.rejected]);
      assert.equal(await next(owner.token), null, 'T7-6: an ended application shows no next interview');
    });

    test('AP-03: newest first with stages, reason and actor name; paging; out of scope 404', async () => {
      const { owner, job, candidate, s } = await setup();
      const created = await call('POST', appsPath(owner.org.slug), { token: owner.token, body: { jobId: job, candidateId: candidate } });
      const id = created.json.data.id;
      await call('POST', `${appsPath(owner.org.slug)}/${id}/move`, { token: owner.token, body: { version: 1, toStageId: s.screening, reason: 'CV ok' } });
      const result = await call('GET', `${appsPath(owner.org.slug)}/${id}/history`, { token: owner.token });
      assert.equal(result.status, 200);
      const [latest, first] = result.json.data;
      assert.deepEqual([latest.fromStage.id, latest.toStage.name, latest.reason], [s.new, 'Screening', 'CV ok']);
      assert.deepEqual([first.fromStage, first.toStage.id, first.reason], [null, s.new, null]);
      assert.equal(latest.changedBy.membershipId, owner.membershipId);
      assert.match(latest.changedBy.displayName, /^Test /);
      const one = await call('GET', `${appsPath(owner.org.slug)}/${id}/history?limit=1`, { token: owner.token });
      const rest = await call('GET', `${appsPath(owner.org.slug)}/${id}/history?limit=1&cursor=${one.json.page.nextCursor}`, { token: owner.token });
      assert.deepEqual([one.json.data[0].id, rest.json.data[0].id, rest.json.page.nextCursor], [latest.id, first.id, null]);
      const manager = await memberWithSession('hiring_manager', owner.org);
      assert.equal((await call('GET', `${appsPath(owner.org.slug)}/${id}/history`, { token: manager.token })).status, 404);
    });
  });

  describe('⑫ AP-04 move (T7-2, T7-5)', () => {
    test('to another active stage: version +1, history with reason, audit without reason; same stage: 200, nothing written', async () => {
      const { owner, job, candidate, s } = await setup();
      const app = await applyCandidate(owner.org.id, job, candidate, s.new!, owner.membershipId);
      const move = (body: object) => call('POST', `${appsPath(owner.org.slug)}/${app}/move`, { token: owner.token, body });
      const moved = await move({ version: 1, toStageId: s.interview, reason: 'Good phone screen' });
      assert.deepEqual([moved.status, moved.json.data.stage.id, moved.json.data.version], [200, s.interview, 2]);
      assert.deepEqual((await history(app)).at(-1), { from_stage_id: s.new, to_stage_id: s.interview, reason: 'Good phone screen' });
      assert.deepEqual((await lastAudit(owner.org.id, 'application.moved')).metadata, { fromStageId: s.new, toStageId: s.interview });
      const same = await move({ version: 2, toStageId: s.interview });
      assert.deepEqual([same.status, same.json.data.version, await auditCount(owner.org.id, 'application.moved')], [200, 2, 1]);
    });

    test('stale version 409; terminal or disabled target 409; unknown stage 422; application not active 409', async () => {
      const { owner, job, candidate, s } = await setup();
      const app = await applyCandidate(owner.org.id, job, candidate, s.new!, owner.membershipId);
      const move = (body: object, id = app) => call('POST', `${appsPath(owner.org.slug)}/${id}/move`, { token: owner.token, body });
      assert.equal((await move({ version: 9, toStageId: s.screening })).json.error.code, 'VERSION_CONFLICT');
      for (const stage of [s.hired, s.rejected, s.withdrawn]) assert.equal((await move({ version: 1, toStageId: stage })).json.error.code, 'INVALID_STATE');
      await context().db.query('UPDATE pipeline_stages SET is_active = FALSE WHERE id = $1', [s.offer]);
      assert.equal((await move({ version: 1, toStageId: s.offer })).json.error.code, 'INVALID_STATE');
      assert.deepEqual((await move({ version: 1, toStageId: '00000000-0000-4000-8000-000000000000' })).json.error.fields, { toStageId: 'INVALID' });
      const ended = await applyCandidate(owner.org.id, job, await createCandidateRow(owner.org.id, owner.membershipId), s.hired!, owner.membershipId, 'hired');
      assert.equal((await move({ version: 1, toStageId: s.screening }, ended)).json.error.code, 'INVALID_STATE');
      assert.equal((await applicationRow(app)).version, 1, 'nothing changed');
    });

    test('Hiring Manager moves applications of assigned jobs (others 404); Interviewer and Viewer: 403', async () => {
      const { owner, job, candidate, s } = await setup();
      const manager = await memberWithSession('hiring_manager', owner.org);
      await assignJob(owner.org.id, job, manager.membershipId, owner.membershipId);
      const mine = await applyCandidate(owner.org.id, job, candidate, s.new!, owner.membershipId);
      const other = await applyCandidate(owner.org.id, await createJobRow(owner.org.id, owner.membershipId), candidate, s.new!, owner.membershipId);
      const move = (token: string, id: string) => call('POST', `${appsPath(owner.org.slug)}/${id}/move`, { token, body: { version: 1, toStageId: s.screening } });
      assert.deepEqual([(await move(manager.token, mine)).status, (await move(manager.token, other)).status], [200, 404]);
      for (const role of ['interviewer', 'viewer'] as const) {
        assert.equal((await move((await memberWithSession(role, owner.org)).token, other)).status, 403);
      }
    });
  });

  describe('⑫ AP-05 reject, AP-06 withdraw, AP-09 hire (T7-1, T7-2, T7-7, T7-8, T7-13)', () => {
    test('reject needs a reason (422); then rejected stage and status; reason in history, not in audit; again: 409', async () => {
      const { owner, job, candidate, s } = await setup();
      const app = await applyCandidate(owner.org.id, job, candidate, s.interview!, owner.membershipId);
      const reject = (body: object) => call('POST', `${appsPath(owner.org.slug)}/${app}/reject`, { token: owner.token, body });
      assert.deepEqual((await reject({ version: 1 })).json.error.fields, { reason: 'REQUIRED' });
      const done = await reject({ version: 1, reason: 'Not enough experience' });
      assert.deepEqual([done.status, done.json.data.status, done.json.data.stage.id, done.json.data.version], [200, 'rejected', s.rejected, 2]);
      assert.deepEqual((await history(app)).at(-1), { from_stage_id: s.interview, to_stage_id: s.rejected, reason: 'Not enough experience' });
      assert.deepEqual((await lastAudit(owner.org.id, 'application.rejected')).metadata, { fromStageId: s.interview, toStageId: s.rejected });
      assert.equal((await reject({ version: 2, reason: 'again' })).json.error.code, 'INVALID_STATE');
    });

    test('withdraw without a reason; Hiring Manager cannot withdraw (403) but can reject and hire', async () => {
      const { owner, job, s } = await setup();
      const manager = await memberWithSession('hiring_manager', owner.org);
      await assignJob(owner.org.id, job, manager.membershipId, owner.membershipId);
      const apply = async () => applyCandidate(owner.org.id, job, await createCandidateRow(owner.org.id, owner.membershipId), s.new!, owner.membershipId);
      const [a, b, c] = [await apply(), await apply(), await apply()];
      const post = (token: string, id: string, action: string, body: object) => call('POST', `${appsPath(owner.org.slug)}/${id}/${action}`, { token, body });
      assert.equal((await post(manager.token, a, 'withdraw', { version: 1 })).status, 403);
      const withdrawn = await post(owner.token, a, 'withdraw', { version: 1 });
      assert.deepEqual([withdrawn.json.data.status, withdrawn.json.data.stage.id], ['withdrawn', s.withdrawn]);
      assert.equal((await post(manager.token, b, 'reject', { version: 1, reason: 'No' })).status, 200);
      assert.equal((await post(manager.token, c, 'hire', { version: 1 })).json.data.status, 'hired');
    });

    test('hire: hired stage and status, audit application.hired; no headcount check (T7-7); not active: 409; Interviewer: 403', async () => {
      const { owner, job, s } = await setup();
      const first = await applyCandidate(owner.org.id, job, await createCandidateRow(owner.org.id, owner.membershipId), s.offer!, owner.membershipId);
      const second = await applyCandidate(owner.org.id, job, await createCandidateRow(owner.org.id, owner.membershipId), s.offer!, owner.membershipId);
      const hire = (id: string, token = owner.token) => call('POST', `${appsPath(owner.org.slug)}/${id}/hire`, { token, body: { version: 1, reason: 'Signed' } });
      const hired = await hire(first);
      assert.deepEqual([hired.status, hired.json.data.status, hired.json.data.stage.id], [200, 'hired', s.hired]);
      assert.deepEqual((await lastAudit(owner.org.id, 'application.hired')).metadata, { fromStageId: s.offer, toStageId: s.hired });
      assert.equal((await hire(second)).status, 200, 'headcount 1 is not enforced');
      assert.equal((await context().db.query('SELECT status FROM jobs WHERE id = $1', [job])).rows[0].status, 'open', 'the job stays open');
      assert.equal((await hire(first)).json.error.code, 'VERSION_CONFLICT');
      assert.equal((await call('POST', `${appsPath(owner.org.slug)}/${first}/hire`, { token: owner.token, body: { version: 2 } })).json.error.code, 'INVALID_STATE');
      const interviewer = await memberWithSession('interviewer', owner.org);
      assert.equal((await hire(second, interviewer.token)).status, 403);
    });
  });

  describe('⑫ AP-07 update the source', () => {
    test('changes source; same value 200 without audit; blank → null; stale 409; Interviewer 403', async () => {
      const { owner, job, candidate, s } = await setup();
      const app = await applyCandidate(owner.org.id, job, candidate, s.new!, owner.membershipId);
      const patch = (body: object, token = owner.token) => call('PATCH', `${appsPath(owner.org.slug)}/${app}`, { token, body });
      assert.deepEqual([(await patch({ version: 1, source: 'Referral' })).json.data.source, (await applicationRow(app)).version], ['Referral', 2]);
      assert.deepEqual((await lastAudit(owner.org.id, 'application.updated')).metadata, { fields: ['source'] });
      assert.deepEqual([(await patch({ version: 2, source: 'Referral' })).json.data.version, await auditCount(owner.org.id, 'application.updated')], [2, 1]);
      assert.equal((await patch({ version: 2, source: ' ' })).json.data.source, null);
      assert.equal((await patch({ version: 1, source: 'x' })).json.error.code, 'VERSION_CONFLICT');
      assert.deepEqual((await patch({ version: 3 })).json.error.fields, { source: 'REQUIRED' });
      assert.equal((await patch({ version: 3, source: 'x' }, (await memberWithSession('interviewer', owner.org)).token)).status, 403);
    });
  });

  describe('⑫ AP-08 restore (T5-19, C1, T7-4)', () => {
    test('back to the stage before the ending; a disabled previous stage → the default stage; audit; history with reason', async () => {
      const { owner, job, candidate, s } = await setup();
      const app = (await call('POST', appsPath(owner.org.slug), { token: owner.token, body: { jobId: job, candidateId: candidate } })).json.data.id;
      await call('POST', `${appsPath(owner.org.slug)}/${app}/move`, { token: owner.token, body: { version: 1, toStageId: s.offer } });
      await call('POST', `${appsPath(owner.org.slug)}/${app}/reject`, { token: owner.token, body: { version: 2, reason: 'Mistake' } });
      const restore = (version: number) => call('POST', `${appsPath(owner.org.slug)}/${app}/restore`, { token: owner.token, body: { version, reason: 'Rejected by mistake' } });
      const restored = await restore(3);
      assert.deepEqual([restored.status, restored.json.data.status, restored.json.data.stage.id, restored.json.data.version], [200, 'active', s.offer, 4]);
      assert.deepEqual((await history(app)).at(-1), { from_stage_id: s.rejected, to_stage_id: s.offer, reason: 'Rejected by mistake' });
      assert.deepEqual((await lastAudit(owner.org.id, 'application.restored')).metadata, { fromStageId: s.rejected, toStageId: s.offer });

      await call('POST', `${appsPath(owner.org.slug)}/${app}/reject`, { token: owner.token, body: { version: 4, reason: 'Again' } });
      await context().db.query('UPDATE pipeline_stages SET is_active = FALSE WHERE id = $1', [s.offer]);
      const toDefault = await restore(5);
      assert.deepEqual([toDefault.json.data.stage.id, toDefault.json.data.status], [s.new, 'active']);
      assert.deepEqual((await lastAudit(owner.org.id, 'application.restored')).metadata, { fromStageId: s.rejected, toStageId: s.new, previousStageId: s.offer });
    });

    test('active: 409; job not open or paused: 409; candidate archived (C1): 409; another active application: DUPLICATE; reason required; Hiring Manager: 403', async () => {
      const { owner, job, candidate, s } = await setup();
      const post = (id: string, body: object, token = owner.token) => call('POST', `${appsPath(owner.org.slug)}/${id}/restore`, { token, body });
      const rejected = async (jobId: string, candidateId: string) => {
        const id = await applyCandidate(owner.org.id, jobId, candidateId, s.screening!, owner.membershipId);
        await call('POST', `${appsPath(owner.org.slug)}/${id}/reject`, { token: owner.token, body: { version: 1, reason: 'No' } });
        return id;
      };
      const active = await applyCandidate(owner.org.id, job, await createCandidateRow(owner.org.id, owner.membershipId), s.new!, owner.membershipId);
      assert.equal((await post(active, { version: 1, reason: 'x' })).json.error.code, 'INVALID_STATE');
      const closedJob = await createJobRow(owner.org.id, owner.membershipId);
      const onClosed = await rejected(closedJob, await createCandidateRow(owner.org.id, owner.membershipId));
      await context().db.query(`UPDATE jobs SET status = 'closed', closed_at = now() WHERE id = $1`, [closedJob]);
      assert.equal((await post(onClosed, { version: 2, reason: 'x' })).json.error.code, 'INVALID_STATE');
      const archivedCandidate = await createCandidateRow(owner.org.id, owner.membershipId);
      const ofArchived = await rejected(job, archivedCandidate);
      await context().db.query(`UPDATE candidates SET status = 'archived', archived_at = now() WHERE id = $1`, [archivedCandidate]);
      assert.equal((await post(ofArchived, { version: 2, reason: 'x' })).json.error.code, 'INVALID_STATE');
      const old = await rejected(job, candidate);
      await applyCandidate(owner.org.id, job, candidate, s.new!, owner.membershipId);
      assert.deepEqual([(await post(old, { version: 2, reason: 'x' })).status, (await post(old, { version: 2, reason: 'x' })).json.error.code], [409, 'DUPLICATE']);
      assert.deepEqual((await post(old, { version: 2 })).json.error.fields, { reason: 'REQUIRED' });
      const manager = await memberWithSession('hiring_manager', owner.org);
      await assignJob(owner.org.id, job, manager.membershipId, owner.membershipId);
      assert.equal((await post(old, { version: 2, reason: 'x' }, manager.token)).status, 403);
    });
  });
}
