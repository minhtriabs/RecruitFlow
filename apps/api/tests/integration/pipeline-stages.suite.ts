// ⑨ Pipeline stages (T5: PL-01..PL-05; T5-9, T5-10; contract 01 U-1..U-3).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { context } from '../support/context.js';
import { auditCount, createApplication, createJobRow, memberWithSession, recruitmentFixture } from '../support/fixtures.js';
import { call } from '../support/http.js';

const stagesPath = (slug: string) => `/api/v1/orgs/${slug}/pipeline-stages`;
type StageJson = { id: string; name: string; position: number; stageType: string; locked: boolean; used: boolean; canDelete: boolean; isActive: boolean };

async function stageRows(organizationId: string) {
  const result = await context().db.query(
    'SELECT id, stage_key, name, position, is_active FROM pipeline_stages WHERE organization_id = $1 ORDER BY position', [organizationId],
  );
  return result.rows;
}

export function registerPipelineStageTests(): void {
  describe('⑨ PL-01 list stages', () => {
    test('position order with locked, used, canDelete; every role with application.view reads it (T5-9)', async () => {
      const owner = await recruitmentFixture('owner');
      const job = await createJobRow(owner.org.id, owner.membershipId);
      await createApplication(owner.org.id, job, owner.stages.screening!, owner.membershipId);
      const list = await call('GET', stagesPath(owner.org.slug), { token: owner.token });
      assert.equal(list.status, 200);
      const stages = list.json.data as StageJson[];
      assert.deepEqual(stages.map((s) => s.name), ['New', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected', 'Withdrawn']);
      assert.deepEqual(stages.map((s) => s.locked), [true, false, false, false, true, true, true]);
      assert.deepEqual(stages.map((s) => s.used), [false, true, false, false, false, false, false]);
      assert.deepEqual(stages.map((s) => s.canDelete), [false, false, true, true, false, false, false]);
      for (const role of ['interviewer', 'viewer'] as const) {
        const member = await memberWithSession(role, owner.org);
        assert.equal((await call('GET', stagesPath(owner.org.slug), { token: member.token })).status, 200, role);
      }
    });
  });

  describe('⑨ PL-02 add a stage', () => {
    test('placed just before Hired; positions renumbered by 10; key from the name with a suffix when taken (T5-10)', async () => {
      const owner = await recruitmentFixture('owner');
      const first = await call('POST', stagesPath(owner.org.slug), { token: owner.token, body: { name: 'Phỏng vấn kỹ thuật' } });
      assert.equal(first.status, 201);
      assert.deepEqual((first.json.data as StageJson[]).map((s) => s.name),
        ['New', 'Screening', 'Interview', 'Offer', 'Phỏng vấn kỹ thuật', 'Hired', 'Rejected', 'Withdrawn']);
      await call('POST', stagesPath(owner.org.slug), { token: owner.token, body: { name: 'Phong van ky thuat' } });
      const rows = await stageRows(owner.org.id);
      assert.deepEqual(rows.map((r) => r.position), [10, 20, 30, 40, 50, 60, 70, 80, 90]);
      assert.deepEqual(rows.slice(4, 6).map((r) => r.stage_key), ['phong_van_ky_thuat', 'phong_van_ky_thuat_2']);
      assert.equal(await auditCount(owner.org.id, 'pipeline_stage.created'), 2);
    });

    test('at most 20 stages: 409; Recruiter has no pipeline.manage: 403', async () => {
      const owner = await recruitmentFixture('owner');
      for (let i = 0; i < 13; i += 1) assert.equal((await call('POST', stagesPath(owner.org.slug), { token: owner.token, body: { name: `S${i}` } })).status, 201);
      const full = await call('POST', stagesPath(owner.org.slug), { token: owner.token, body: { name: 'One too many' } });
      assert.deepEqual([full.status, full.json.error.code], [409, 'INVALID_STATE']);
      const recruiter = await memberWithSession('recruiter', owner.org);
      assert.equal((await call('POST', stagesPath(owner.org.slug), { token: recruiter.token, body: { name: 'X' } })).status, 403);
    });
  });

  describe('⑨ PL-03 change a stage', () => {
    test('rename and disable a middle stage; unchanged values: no audit (U-3); empty body: 422', async () => {
      const owner = await recruitmentFixture('owner');
      const path = `${stagesPath(owner.org.slug)}/${owner.stages.offer}`;
      const renamed = await call('PATCH', path, { token: owner.token, body: { name: 'Offer sent', isActive: false } });
      assert.deepEqual([renamed.status, renamed.json.data.name, renamed.json.data.isActive], [200, 'Offer sent', false]);
      assert.equal((await call('PATCH', path, { token: owner.token, body: { name: 'Offer sent' } })).status, 200);
      assert.equal(await auditCount(owner.org.id, 'pipeline_stage.updated'), 1);
      assert.deepEqual((await call('PATCH', path, { token: owner.token, body: {} })).json.error.fields, { request: 'REQUIRED' });
    });

    test('a locked stage: 409; disabling a stage that holds active applications: 409', async () => {
      const owner = await recruitmentFixture('owner');
      for (const key of ['new', 'hired', 'rejected']) {
        const locked = await call('PATCH', `${stagesPath(owner.org.slug)}/${owner.stages[key]}`, { token: owner.token, body: { name: 'X' } });
        assert.deepEqual([locked.status, locked.json.error.code], [409, 'INVALID_STATE'], key);
      }
      const job = await createJobRow(owner.org.id, owner.membershipId);
      await createApplication(owner.org.id, job, owner.stages.screening!, owner.membershipId);
      const busy = await call('PATCH', `${stagesPath(owner.org.slug)}/${owner.stages.screening}`, { token: owner.token, body: { isActive: false } });
      assert.deepEqual([busy.status, busy.json.error.code], [409, 'INVALID_STATE']);
    });
  });

  describe('⑨ PL-04 reorder', () => {
    test('new order of the middle stages; the same order changes nothing; an outdated list: 409', async () => {
      const owner = await recruitmentFixture('owner');
      const { screening, interview, offer } = owner.stages;
      const path = `${stagesPath(owner.org.slug)}/order`;
      const moved = await call('PUT', path, { token: owner.token, body: { stageIds: [offer, screening, interview] } });
      assert.deepEqual([moved.status, (moved.json.data as StageJson[]).map((s) => s.name)],
        [200, ['New', 'Offer', 'Screening', 'Interview', 'Hired', 'Rejected', 'Withdrawn']]);
      assert.deepEqual((await stageRows(owner.org.id)).map((r) => r.position), [10, 20, 30, 40, 50, 60, 70]);
      await call('PUT', path, { token: owner.token, body: { stageIds: [offer, screening, interview] } });
      assert.equal(await auditCount(owner.org.id, 'pipeline_stages.reordered'), 1);
      for (const stageIds of [[offer, screening], [offer, screening, screening], [offer, screening, interview, owner.stages.new]]) {
        const bad = await call('PUT', path, { token: owner.token, body: { stageIds } });
        assert.deepEqual([bad.status, bad.json.error.code], [409, 'INVALID_STATE']);
      }
    });
  });

  describe('⑨ PL-05 delete a stage', () => {
    test('an unused middle stage: 204; a used one, a locked one: 409; another organization: 404', async () => {
      const owner = await recruitmentFixture('owner');
      const deleted = await call('DELETE', `${stagesPath(owner.org.slug)}/${owner.stages.offer}`, { token: owner.token });
      assert.equal(deleted.status, 204);
      assert.equal((await stageRows(owner.org.id)).length, 6);
      assert.equal(await auditCount(owner.org.id, 'pipeline_stage.deleted'), 1);
      const job = await createJobRow(owner.org.id, owner.membershipId);
      const app = await createApplication(owner.org.id, job, owner.stages.interview!, owner.membershipId);
      // Used once, then moved away: the history still refers to it.
      await context().db.query(`UPDATE applications SET stage_id = $2 WHERE id = $1`, [app, owner.stages.screening]);
      const used = await call('DELETE', `${stagesPath(owner.org.slug)}/${owner.stages.interview}`, { token: owner.token });
      assert.deepEqual([used.status, used.json.error.code], [409, 'INVALID_STATE']);
      assert.equal((await call('DELETE', `${stagesPath(owner.org.slug)}/${owner.stages.withdrawn}`, { token: owner.token })).status, 409);
      const outsider = await recruitmentFixture('owner');
      assert.equal((await call('DELETE', `${stagesPath(outsider.org.slug)}/${owner.stages.screening}`, { token: outsider.token })).status, 404);
    });
  });
}
