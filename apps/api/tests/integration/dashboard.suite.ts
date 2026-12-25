// ⑬ Dashboard (T7: DB-01; T7-6, T7-11; contract 02 §3).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { context } from '../support/context.js';
import {
  addInterview, applyCandidate, assignJob, createCandidateRow, createJobRow, memberWithSession, recruitmentFixture,
} from '../support/fixtures.js';
import { call } from '../support/http.js';

const dashboardPath = (slug: string) => `/api/v1/orgs/${slug}/dashboard`;

export function registerDashboardTests(): void {
  describe('⑬ DB-01 dashboard', () => {
    test('whole organization: open jobs; every enabled active stage with counts, zeros kept; next scheduled interviews of active applications', async () => {
      const owner = await recruitmentFixture('owner');
      const s = owner.stages;
      const open = await createJobRow(owner.org.id, owner.membershipId, { title: 'Open A' });
      await createJobRow(owner.org.id, owner.membershipId, { title: 'Open B' });
      await createJobRow(owner.org.id, owner.membershipId, { status: 'paused' });
      await context().db.query('UPDATE pipeline_stages SET is_active = FALSE WHERE id = $1', [s.offer]);
      const lan = await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'Lan' });
      const minh = await createCandidateRow(owner.org.id, owner.membershipId, { fullName: 'Minh' });
      const a1 = await applyCandidate(owner.org.id, open, lan, s.screening!, owner.membershipId);
      await applyCandidate(owner.org.id, open, minh, s.screening!, owner.membershipId);
      const ended = await applyCandidate(owner.org.id, open, await createCandidateRow(owner.org.id, owner.membershipId), s.rejected!, owner.membershipId, 'rejected');
      const later = await addInterview(owner.org.id, a1, owner.membershipId, { startsIn: '2 days' });
      const sooner = await addInterview(owner.org.id, a1, owner.membershipId, { startsIn: '1 day' });
      await addInterview(owner.org.id, a1, owner.membershipId, { startsIn: '-1 day' });
      await addInterview(owner.org.id, a1, owner.membershipId, { startsIn: '3 hours', status: 'cancelled' });
      await addInterview(owner.org.id, ended, owner.membershipId, { startsIn: '1 hour' });

      const viewer = await memberWithSession('viewer', owner.org);
      const result = await call('GET', dashboardPath(owner.org.slug), { token: viewer.token });
      assert.equal(result.status, 200);
      const d = result.json.data;
      assert.equal(d.openJobs, 2);
      assert.deepEqual(d.activeByStage.map((x: { stage: { name: string }; count: number }) => [x.stage.name, x.count]),
        [['New', 0], ['Screening', 2], ['Interview', 0]], 'Offer is disabled; terminal stages are not listed');
      assert.deepEqual(d.activeByStage[1].stage, { id: s.screening, name: 'Screening', stageType: 'active' });
      assert.deepEqual(d.upcomingInterviews.map((i: { id: string }) => i.id), [sooner, later], 'T7-6: not the interview of the rejected application');
      assert.deepEqual([d.upcomingInterviews[0].candidateName, d.upcomingInterviews[0].jobTitle], ['Lan', 'Open A']);
    });

    test('at most 10 upcoming interviews', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const app = await applyCandidate(owner.org.id, job, await createCandidateRow(owner.org.id, owner.membershipId), owner.stages.interview!, owner.membershipId);
      for (let i = 1; i <= 12; i += 1) await addInterview(owner.org.id, app, owner.membershipId, { startsIn: `${i} hours` });
      const result = await call('GET', dashboardPath(owner.org.slug), { token: owner.token });
      assert.equal(result.json.data.upcomingInterviews.length, 10);
    });

    test('Hiring Manager: assigned jobs; interviews of assigned jobs or own. Interviewer: own interviews only', async () => {
      const owner = await recruitmentFixture('owner');
      const s = owner.stages;
      const manager = await memberWithSession('hiring_manager', owner.org);
      const interviewer = await memberWithSession('interviewer', owner.org);
      const assigned = await createJobRow(owner.org.id, owner.membershipId);
      const other = await createJobRow(owner.org.id, owner.membershipId);
      await assignJob(owner.org.id, assigned, manager.membershipId, owner.membershipId);
      const inAssigned = await applyCandidate(owner.org.id, assigned, await createCandidateRow(owner.org.id, owner.membershipId), s.new!, owner.membershipId);
      const inOther = await applyCandidate(owner.org.id, other, await createCandidateRow(owner.org.id, owner.membershipId), s.screening!, owner.membershipId);
      const ofAssigned = await addInterview(owner.org.id, inAssigned, owner.membershipId, { startsIn: '1 day' });
      const managerJoins = await addInterview(owner.org.id, inOther, owner.membershipId, { startsIn: '2 days', participants: [manager.membershipId] });
      const interviewerJoins = await addInterview(owner.org.id, inOther, owner.membershipId, { startsIn: '3 days', participants: [interviewer.membershipId] });

      const m = (await call('GET', dashboardPath(owner.org.slug), { token: manager.token })).json.data;
      assert.equal(m.openJobs, 1);
      assert.deepEqual(m.activeByStage.map((x: { count: number }) => x.count), [1, 0, 0, 0]);
      assert.deepEqual(m.upcomingInterviews.map((i: { id: string }) => i.id), [ofAssigned, managerJoins]);

      const i = (await call('GET', dashboardPath(owner.org.slug), { token: interviewer.token })).json.data;
      assert.equal(i.openJobs, 1, 'the job of the own interview (T5-2)');
      assert.deepEqual(i.activeByStage.map((x: { count: number }) => x.count), [0, 1, 0, 0]);
      assert.deepEqual(i.upcomingInterviews.map((x: { id: string }) => x.id), [interviewerJoins]);
    });
  });
}
