// ② Zone C checks in order (T1-ORG-01; S4-1, S4-3, contract 02 K1) and the plan states of S4-4.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  addDueCancellation, addMember, addSubscription, createOrganization, createSession, createUser, markGraceUsed,
  memberWithSession, type SubscriptionSpec,
} from '../support/fixtures.js';
import { call } from '../support/http.js';

const getOrg = (slug: string, token?: string) => call('GET', `/api/v1/orgs/${slug}`, token === undefined ? {} : { token });
const errorBody = (json: { error: Record<string, unknown> }) => {
  const { requestId: _ignored, ...rest } = json.error;
  return rest;
};

export function registerZoneCTests(): void {
  describe('② zone C checks (T1-ORG-01)', () => {
    test('1 no session: 401 before anything else, even for an unknown organization', async () => {
      const result = await getOrg('does-not-exist');
      assert.equal(result.status, 401);
      assert.equal(result.json.error.code, 'UNAUTHENTICATED');
    });

    test('2 unknown, terminated, not a member, removed or suspended member: the same 404 (S4-3)', async () => {
      const user = await createUser();
      const { token } = await createSession(user.id);
      const terminated = await createOrganization({ status: 'terminated' });
      await addMember(terminated.id, user.id, 'owner');
      const stranger = await createOrganization();
      const removed = await createOrganization();
      await addMember(removed.id, user.id, 'recruiter', 'removed');
      const suspendedMember = await createOrganization();
      await addMember(suspendedMember.id, user.id, 'recruiter', 'suspended');
      const answers = await Promise.all(
        ['no-such-org-x1', terminated.slug, stranger.slug, removed.slug, suspendedMember.slug].map((slug) => getOrg(slug, token)),
      );
      for (const answer of answers) {
        assert.equal(answer.status, 404);
        assert.deepEqual(errorBody(answer.json), errorBody(answers[0]!.json));
      }
    });

    test('3 suspended organization: 403 everywhere except the suspension page (C1)', async () => {
      const org = await createOrganization({ status: 'suspended' });
      const { token } = await memberWithSession('owner', org);
      assert.equal((await call('GET', `/api/v1/orgs/${org.slug}/suspension`, { token })).status, 200);
      for (const path of ['/me', '']) {
        const result = await call('GET', `/api/v1/orgs/${org.slug}${path}`, { token });
        assert.equal(result.status, 403);
        assert.equal(result.json.error.code, 'ORGANIZATION_SUSPENDED');
      }
    });

    test('4 no trial or plan: C2 still open, C3 closed', async () => {
      const org = await createOrganization({ trial: false });
      const { token } = await memberWithSession('owner', org);
      assert.equal((await call('GET', `/api/v1/orgs/${org.slug}/me`, { token })).status, 200);
      const result = await getOrg(org.slug, token);
      assert.equal(result.status, 403);
      assert.equal(result.json.error.code, 'SUBSCRIPTION_REQUIRED');
    });

    test('5 order: suspension before plan, plan before permission (K1)', async () => {
      const suspendedNoPlan = await createOrganization({ status: 'suspended', trial: false });
      const viewerA = await memberWithSession('viewer', suspendedNoPlan);
      const a = await call('PATCH', `/api/v1/orgs/${suspendedNoPlan.slug}`, { token: viewerA.token, body: { name: 'x' } });
      assert.equal(a.json.error.code, 'ORGANIZATION_SUSPENDED');
      const noPlan = await createOrganization({ trial: false });
      const viewerB = await memberWithSession('viewer', noPlan);
      const b = await call('PATCH', `/api/v1/orgs/${noPlan.slug}`, { token: viewerB.token, body: { name: 'x' } });
      assert.equal(b.json.error.code, 'SUBSCRIPTION_REQUIRED');
      const withPlan = await memberWithSession('viewer');
      const c = await call('PATCH', `/api/v1/orgs/${withPlan.org.slug}`, { token: withPlan.token, body: { name: 'x' } });
      assert.equal(c.json.error.code, 'PERMISSION_DENIED');
      assert.equal((await getOrg(withPlan.org.slug, withPlan.token)).status, 200, 'the handler runs once every check passes');
    });
  });

  describe('② plan states (S4-4)', () => {
    const cases: Array<{ name: string; spec?: SubscriptionSpec; graceUsed?: boolean; cancellationDue?: boolean; open: boolean }> = [
      { name: 'P-01 none', open: false },
      { name: 'P-02 trial running', spec: { status: 'trialing', periodStart: '-1 day', periodEnd: '13 days' }, open: true },
      { name: 'P-03 trial ended: no grace', spec: { status: 'trialing', periodStart: '-15 days', periodEnd: '-1 hour' }, open: false },
      { name: 'P-04 active in period', spec: { status: 'active', periodEnd: '10 days' }, open: true },
      { name: 'P-05 first overdue, within 3 days', spec: { status: 'active', periodEnd: '-1 day' }, open: true },
      { name: 'P-06 first overdue, after 3 days', spec: { status: 'active', periodEnd: '-4 days' }, open: false },
      { name: 'P-07 overdue again (grace already used)', spec: { status: 'active', periodEnd: '-1 day' }, graceUsed: true, open: false },
      { name: 'P-08 cancellation took effect', spec: { status: 'active', periodEnd: '-1 day' }, cancellationDue: true, open: false },
      { name: 'P-09 grace running', spec: { status: 'grace', periodEnd: '-1 day', graceEnds: '2 days' }, open: true },
      { name: 'P-10 grace ended', spec: { status: 'grace', periodEnd: '-4 days', graceEnds: '-1 day' }, open: false },
      { name: 'P-11 pending payment', spec: { status: 'pending_payment' }, open: false },
      { name: 'P-12 expired', spec: { status: 'expired', periodEnd: '-1 day' }, open: false },
    ];
    for (const item of cases) {
      test(`${item.name}: ${item.open ? 'open' : 'SUBSCRIPTION_REQUIRED'}`, async () => {
        const org = await createOrganization({ trial: false });
        const owner = await memberWithSession('owner', org);
        if (item.spec) {
          const subscriptionId = await addSubscription(org.id, item.spec);
          if (item.graceUsed) await markGraceUsed(org.id, subscriptionId);
          if (item.cancellationDue) await addDueCancellation(org.id, subscriptionId, owner.membershipId);
        }
        const result = await getOrg(org.slug, owner.token);
        if (item.open) assert.equal(result.status, 200);
        else assert.deepEqual([result.status, result.json.error.code], [403, 'SUBSCRIPTION_REQUIRED']);
      });
    }
  });
}
