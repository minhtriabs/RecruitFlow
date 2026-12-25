// ⑥ Members (T4: MB-01, MB-02, MB-04; T4-2b, T4-5, T4-6, T4-7, T4-10; contract 01 U-1..U-4).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { context } from '../support/context.js';
import { addMember, auditCount, createOrganization, createSession, createUser, memberWithSession } from '../support/fixtures.js';
import { call } from '../support/http.js';

const patch = (slug: string, token: string, id: string, body: object) => call('PATCH', `/api/v1/orgs/${slug}/members/${id}`, { token, body });

export function registerMemberTests(): void {
  describe('⑥ MB-01 list members', () => {
    test('active and suspended by default; removed only on request; no billing field (T4-7, T4-2a)', async () => {
      const owner = await memberWithSession('owner');
      const active = await createUser();
      const suspended = await createUser();
      const removed = await createUser();
      await addMember(owner.org.id, active.id, 'recruiter');
      await addMember(owner.org.id, suspended.id, 'viewer', 'suspended');
      await addMember(owner.org.id, removed.id, 'viewer', 'removed');
      const list = await call('GET', `/api/v1/orgs/${owner.org.slug}/members`, { token: owner.token });
      assert.equal(list.status, 200);
      const emails = list.json.data.map((m: { email: string }) => m.email).sort();
      assert.deepEqual(emails, [owner.user.email, active.email, suspended.email].sort());
      assert.deepEqual(Object.keys(list.json.data[0]).sort(), ['displayName', 'email', 'joinedAt', 'membershipId', 'role', 'status']);
      const onlyRemoved = await call('GET', `/api/v1/orgs/${owner.org.slug}/members?status=removed`, { token: owner.token });
      assert.deepEqual(onlyRemoved.json.data.map((m: { email: string }) => m.email), [removed.email]);
    });

    test('search by name or email, filter by role, cursor paging (T4-10)', async () => {
      const owner = await memberWithSession('owner');
      for (let i = 0; i < 3; i += 1) await addMember(owner.org.id, (await createUser()).id, 'viewer');
      const byRole = await call('GET', `/api/v1/orgs/${owner.org.slug}/members?role=viewer`, { token: owner.token });
      assert.equal(byRole.json.data.length, 3);
      const byText = await call('GET', `/api/v1/orgs/${owner.org.slug}/members?q=${encodeURIComponent(owner.user.email)}`, { token: owner.token });
      assert.deepEqual(byText.json.data.map((m: { email: string }) => m.email), [owner.user.email]);
      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const path: string = `/api/v1/orgs/${owner.org.slug}/members?limit=2${cursor ? `&cursor=${cursor}` : ''}`;
        const page = await call('GET', path, { token: owner.token });
        assert.ok(page.json.data.length <= 2);
        seen.push(...page.json.data.map((m: { membershipId: string }) => m.membershipId));
        cursor = page.json.page.nextCursor;
      } while (cursor);
      assert.equal(seen.length, 4);
      assert.equal(new Set(seen).size, 4, 'no member twice across pages');
      const bad = await call('GET', `/api/v1/orgs/${owner.org.slug}/members?cursor=not-a-cursor`, { token: owner.token });
      assert.deepEqual([bad.status, bad.json.error.fields], [422, { cursor: 'INVALID' }]);
    });

    test('interviewer has no membership.view: 403; another tenant: 404', async () => {
      const interviewer = await memberWithSession('interviewer');
      assert.equal((await call('GET', `/api/v1/orgs/${interviewer.org.slug}/members`, { token: interviewer.token })).status, 403);
      const outsider = await memberWithSession('owner');
      assert.equal((await call('GET', `/api/v1/orgs/${interviewer.org.slug}/members`, { token: outsider.token })).status, 404);
    });
  });

  describe('⑥ MB-02 change role or status', () => {
    test('Owner appoints, demotes, suspends and removes an Admin; audit lists only what changed', async () => {
      const owner = await memberWithSession('owner');
      const recruiter = await memberWithSession('recruiter', owner.org);
      const appoint = await patch(owner.org.slug, owner.token, recruiter.membershipId, { role: 'admin' });
      assert.deepEqual([appoint.status, appoint.json.data.role], [200, 'admin']);
      const suspend = await patch(owner.org.slug, owner.token, recruiter.membershipId, { status: 'suspended' });
      assert.equal(suspend.json.data.status, 'suspended');
      assert.equal((await call('GET', `/api/v1/orgs/${owner.org.slug}`, { token: recruiter.token })).status, 404, 'a suspended member is locked out at once');
      const remove = await patch(owner.org.slug, owner.token, recruiter.membershipId, { status: 'removed' });
      assert.equal(remove.json.data.status, 'removed');
      const row = await context().db.query('SELECT removed_at FROM organization_memberships WHERE id = $1', [recruiter.membershipId]);
      assert.notEqual(row.rows[0].removed_at, null);
      const audits = await context().db.query(
        `SELECT metadata FROM audit_logs WHERE organization_id = $1 AND action = 'membership.updated' ORDER BY occurred_at, id`, [owner.org.id],
      );
      assert.deepEqual(audits.rows.map((r) => Object.keys(r.metadata.changes)), [['role'], ['status'], ['status']]);
    });

    test('rank rule (T4-6): an Admin manages rank-10 members only and cannot appoint an Admin', async () => {
      const owner = await memberWithSession('owner');
      const admin = await memberWithSession('admin', owner.org);
      const otherAdmin = await memberWithSession('admin', owner.org);
      const viewer = await memberWithSession('viewer', owner.org);
      assert.equal((await patch(owner.org.slug, admin.token, viewer.membershipId, { role: 'recruiter' })).status, 200);
      assert.equal((await patch(owner.org.slug, admin.token, viewer.membershipId, { role: 'admin' })).status, 403);
      assert.equal((await patch(owner.org.slug, admin.token, otherAdmin.membershipId, { status: 'suspended' })).status, 403);
    });

    test('never the Owner, never oneself, never a removed member (T4-5); unchanged values: no audit (U-3)', async () => {
      const owner = await memberWithSession('owner');
      const admin = await memberWithSession('admin', owner.org);
      const gone = await createUser();
      const goneId = await addMember(owner.org.id, gone.id, 'viewer', 'removed');
      const toOwner = await patch(owner.org.slug, admin.token, owner.membershipId, { status: 'suspended' });
      assert.deepEqual([toOwner.status, toOwner.json.error.code], [409, 'INVALID_STATE']);
      assert.equal((await patch(owner.org.slug, admin.token, admin.membershipId, { role: 'viewer' })).json.error.code, 'INVALID_STATE');
      assert.equal((await patch(owner.org.slug, owner.token, goneId, { status: 'active' })).json.error.code, 'INVALID_STATE');
      assert.equal((await patch(owner.org.slug, owner.token, admin.membershipId, { role: 'owner' })).status, 422, '`owner` only through MB-04');
      const before = await auditCount(owner.org.id, 'membership.updated');
      assert.equal((await patch(owner.org.slug, owner.token, admin.membershipId, { role: 'admin', status: 'active' })).status, 200);
      assert.equal(await auditCount(owner.org.id, 'membership.updated'), before);
      assert.deepEqual((await patch(owner.org.slug, owner.token, admin.membershipId, {})).json.error.fields, { request: 'REQUIRED' });
    });

    test('a member of another organization cannot be changed: 404', async () => {
      const owner = await memberWithSession('owner');
      const stranger = await memberWithSession('viewer');
      assert.equal((await patch(owner.org.slug, owner.token, stranger.membershipId, { status: 'suspended' })).status, 404);
    });
  });

  describe('⑥ MB-04 ownership transfer (T4-2b)', () => {
    test('to an active Admin: the Admin becomes Owner, the Owner becomes Admin, one audit row', async () => {
      const owner = await memberWithSession('owner');
      const admin = await memberWithSession('admin', owner.org);
      const result = await call('POST', `/api/v1/orgs/${owner.org.slug}/ownership-transfer`, { token: owner.token, body: { toMembershipId: admin.membershipId } });
      assert.equal(result.status, 200);
      assert.equal(result.json.data.owner.membershipId, admin.membershipId);
      assert.equal(result.json.data.owner.role, 'owner');
      assert.equal(result.json.data.previousOwner.role, 'admin');
      assert.equal(await auditCount(owner.org.id, 'organization.ownership_transferred'), 1);
      const again = await call('POST', `/api/v1/orgs/${owner.org.slug}/ownership-transfer`, { token: owner.token, body: { toMembershipId: admin.membershipId } });
      assert.equal(again.status, 403, 'the old Owner is no longer Owner');
    });

    test('only the Owner may call it; the target must be an active Admin', async () => {
      const owner = await memberWithSession('owner');
      const admin = await memberWithSession('admin', owner.org);
      const recruiter = await memberWithSession('recruiter', owner.org);
      const suspendedAdminUser = await createUser();
      const suspendedAdmin = await addMember(owner.org.id, suspendedAdminUser.id, 'admin', 'suspended');
      const url = `/api/v1/orgs/${owner.org.slug}/ownership-transfer`;
      assert.equal((await call('POST', url, { token: admin.token, body: { toMembershipId: recruiter.membershipId } })).status, 403);
      for (const target of [recruiter.membershipId, suspendedAdmin, owner.membershipId]) {
        const result = await call('POST', url, { token: owner.token, body: { toMembershipId: target } });
        assert.deepEqual([result.status, result.json.error.code], [409, 'INVALID_STATE']);
      }
    });

    test('two transfers at once leave exactly one active Owner', async () => {
      const org = await createOrganization();
      const ownerUser = await createUser();
      await addMember(org.id, ownerUser.id, 'owner');
      const { token } = await createSession(ownerUser.id);
      const a = await memberWithSession('admin', org);
      const b = await memberWithSession('admin', org);
      const url = `/api/v1/orgs/${org.slug}/ownership-transfer`;
      const results = await Promise.all([a, b].map((m) => call('POST', url, { token, body: { toMembershipId: m.membershipId } })));
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 403]);
      const owners = await context().db.query(
        `SELECT count(*)::int AS n FROM organization_memberships WHERE organization_id = $1 AND role = 'owner' AND status = 'active'`, [org.id],
      );
      assert.equal(owners.rows[0].n, 1);
    });
  });
}
