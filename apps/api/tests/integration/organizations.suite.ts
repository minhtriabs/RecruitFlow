// ③ Organizations (T3: OR-01..OR-06, T3-1..T3-7, contract 01 U-1..U-4) and separation between organizations.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import pg from 'pg';
import { provisionDefaultStages } from '../../src/modules/recruitment/index.js';
import { registerOrganization } from '../../src/modules/organizations/organization/organization.service.js';
import { context } from '../support/context.js';
import { auditCount, createOrganization, createSession, createUser, memberWithSession, unique } from '../support/fixtures.js';
import { call, sessionTokenOf } from '../support/http.js';
import { TEST_SUPPORT_CONTACT } from '../support/test-server.js';

function registration(overrides: Record<string, unknown> = {}) {
  const slug = unique('reg');
  return {
    displayName: 'New Owner', email: `  ${slug.toUpperCase()}@Example.TEST `, password: 'secret6',
    organizationName: 'New Co', slug, timezone: 'Asia/Ho_Chi_Minh', ...overrides,
  };
}

async function rows(sql: string, params: unknown[]): Promise<number> {
  return (await context().db.query(sql, params)).rowCount ?? 0;
}

export function registerOrganizationTests(): void {
  describe('③ OR-01 register', () => {
    test('creates user, organization, Owner, 7 stages, session and one audit row', async () => {
      const body = registration();
      const result = await call('POST', '/api/v1/organizations/register', { body });
      assert.equal(result.status, 201);
      const { user, organization } = result.json.data;
      assert.equal(user.email, body.email.trim().toLowerCase());
      assert.equal(organization.slug, body.slug);
      const token = sessionTokenOf(result)!;
      assert.equal((await call('GET', '/api/v1/me', { token })).status, 200);
      const stages = await context().db.query<{ n: number; d: number }>(
        'SELECT count(*)::int AS n, count(*) FILTER (WHERE is_default)::int AS d FROM pipeline_stages WHERE organization_id = $1',
        [organization.id],
      );
      assert.deepEqual(stages.rows[0], { n: 7, d: 1 });
      assert.equal(await rows(`SELECT 1 FROM organization_memberships WHERE organization_id = $1 AND user_id = $2 AND role = 'owner'`, [organization.id, user.id]), 1);
      const audit = await context().db.query('SELECT action, actor_id, metadata FROM audit_logs WHERE organization_id = $1', [organization.id]);
      assert.equal(audit.rowCount, 1);
      assert.deepEqual(audit.rows[0], { action: 'organization.created', actor_id: user.id, metadata: { via: 'register', slug: body.slug } });
      assert.equal(await rows('SELECT 1 FROM subscriptions WHERE organization_id = $1', [organization.id]), 0, 'no trial (T3-5)');
    });

    test('email taken: 409 on email; slug taken: 409 on slug; nothing is saved', async () => {
      const existing = await createUser();
      const takenEmail = await call('POST', '/api/v1/organizations/register', { body: registration({ email: existing.email }) });
      assert.deepEqual([takenEmail.status, takenEmail.json.error.fields], [409, { email: 'DUPLICATE' }]);
      const org = await createOrganization();
      const newEmail = `${unique('rollback')}@example.test`;
      const takenSlug = await call('POST', '/api/v1/organizations/register', { body: registration({ email: newEmail, slug: org.slug }) });
      assert.deepEqual([takenSlug.status, takenSlug.json.error.fields], [409, { slug: 'DUPLICATE' }]);
      assert.equal(await rows('SELECT 1 FROM users WHERE email = $1', [newEmail]), 0, 'the account was rolled back');
    });

    test('slug in upper case, unknown time zone, wrong case, short password: 422', async () => {
      const cases: Array<[Record<string, unknown>, Record<string, string>]> = [
        [{ slug: 'Upper-Case' }, { slug: 'INVALID' }],
        [{ timezone: 'Mars/Base' }, { timezone: 'INVALID' }],
        [{ timezone: 'asia/ho_chi_minh' }, { timezone: 'INVALID' }],
        [{ password: '12345' }, { password: 'TOO_SHORT' }],
      ];
      for (const [override, fields] of cases) {
        const result = await call('POST', '/api/v1/organizations/register', { body: registration(override) });
        assert.equal(result.status, 422, JSON.stringify(override));
        assert.deepEqual(result.json.error.fields, fields);
      }
    });
  });

  describe('③ OR-02 create', () => {
    test('needs a session; creates the organization with its Owner and stages', async () => {
      const slug = unique('second');
      assert.equal((await call('POST', '/api/v1/organizations', { body: { name: 'Second', slug, timezone: 'UTC' } })).status, 401);
      const user = await createUser();
      const { token } = await createSession(user.id);
      const result = await call('POST', '/api/v1/organizations', { token, body: { name: 'Second', slug, timezone: 'UTC' } });
      assert.equal(result.status, 201);
      assert.equal(await rows('SELECT 1 FROM pipeline_stages WHERE organization_id = $1', [result.json.data.id]), 7);
      // F-04: exactly one default stage, and the audit row names the creator and the path.
      const defaults = await context().db.query(`SELECT stage_key FROM pipeline_stages WHERE organization_id = $1 AND is_default`, [result.json.data.id]);
      assert.deepEqual(defaults.rows, [{ stage_key: 'new' }]);
      const audit = await context().db.query(`SELECT actor_id, metadata FROM audit_logs WHERE organization_id = $1 AND action = 'organization.created'`, [result.json.data.id]);
      assert.deepEqual(audit.rows, [{ actor_id: user.id, metadata: { via: 'create', slug } }]);
      const duplicate = await call('POST', '/api/v1/organizations', { token, body: { name: 'Again', slug, timezone: 'UTC' } });
      assert.deepEqual([duplicate.status, duplicate.json.error.fields], [409, { slug: 'DUPLICATE' }]);
    });
  });

  describe('③ OR-01 rollback when a later step fails (F-04)', () => {
    let pool: pg.Pool;
    before(() => { pool = new pg.Pool({ connectionString: context().appUrl, max: 2 }); });
    after(async () => { await pool.end(); });

    for (const [when, failingStep] of [
      ['before the stages', async () => { throw new Error('injected failure'); }],
      ['after the stages', async (transaction: Parameters<typeof provisionDefaultStages>[0], organizationId: string) => {
        await provisionDefaultStages(transaction, organizationId);
        throw new Error('injected failure');
      }],
    ] as const) {
      test(`a failure ${when} leaves no user, organization, membership, stage, session or audit row`, async () => {
        const slug = unique('rollback');
        const email = `${slug}@example.test`;
        await assert.rejects(
          registerOrganization(pool, { provisionDefaultStages: failingStep }, {
            displayName: 'Rollback', email, password: 'secret6', organizationName: 'Rollback Co', slug, timezone: 'UTC',
          }, { requestId: '00000000-0000-0000-0000-000000000000' }),
          /injected failure/,
        );
        assert.equal(await rows('SELECT 1 FROM users WHERE email = $1', [email]), 0);
        assert.equal(await rows('SELECT 1 FROM organizations WHERE slug = $1', [slug]), 0);
        assert.equal(await rows(`SELECT 1 FROM audit_logs WHERE metadata->>'slug' = $1`, [slug]), 0);
        assert.equal(await rows('SELECT 1 FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE u.email = $1', [email]), 0);
        assert.equal(await rows('SELECT 1 FROM pipeline_stages ps JOIN organizations o ON o.id = ps.organization_id WHERE o.slug = $1', [slug]), 0);
      });
    }
  });

  describe('③ OR-04 get organization (F-03)', () => {
    test('returns exactly the organization of the caller, every field', async () => {
      const { org, token } = await memberWithSession('viewer');
      const result = await call('GET', `/api/v1/orgs/${org.slug}`, { token });
      assert.equal(result.status, 200);
      const stored = (await context().db.query(
        'SELECT id, name, slug, timezone, status, created_at FROM organizations WHERE id = $1', [org.id],
      )).rows[0];
      assert.deepEqual(result.json.data, {
        id: stored.id, name: stored.name, slug: stored.slug, timezone: stored.timezone, status: stored.status,
        createdAt: stored.created_at.toISOString(),
      });
    });
  });

  describe('③ OR-03..OR-05', () => {
    test('OR-03 /o/me: role, membership and the organization', async () => {
      const { org, membershipId, token } = await memberWithSession('recruiter');
      const result = await call('GET', `/api/v1/orgs/${org.slug}/me`, { token });
      assert.equal(result.status, 200);
      assert.equal(result.json.data.membershipId, membershipId);
      assert.equal(result.json.data.role, 'recruiter');
      assert.equal(result.json.data.organization.id, org.id);
    });

    test('OR-05 empty body or slug only: 422 request REQUIRED (U-1)', async () => {
      const { org, token } = await memberWithSession('owner');
      for (const body of [{}, { slug: 'other' }]) {
        const result = await call('PATCH', `/api/v1/orgs/${org.slug}`, { token, body });
        assert.deepEqual([result.status, result.json.error.fields], [422, { request: 'REQUIRED' }]);
      }
    });

    test('OR-05 equal values: 200, no audit, updated_at kept (U-3)', async () => {
      const { org, token } = await memberWithSession('owner');
      const before = await context().db.query('SELECT name, timezone, updated_at FROM organizations WHERE id = $1', [org.id]);
      const result = await call('PATCH', `/api/v1/orgs/${org.slug}`, { token, body: { name: before.rows[0].name, timezone: before.rows[0].timezone } });
      assert.equal(result.status, 200);
      assert.equal(await auditCount(org.id, 'organization.updated'), 0);
      const after = await context().db.query('SELECT updated_at FROM organizations WHERE id = $1', [org.id]);
      assert.deepEqual(after.rows[0].updated_at, before.rows[0].updated_at);
    });

    test('OR-05 changes only what differs; the slug sent is ignored; audit lists changed fields only (U-4)', async () => {
      const { org, user, token } = await memberWithSession('admin');
      const result = await call('PATCH', `/api/v1/orgs/${org.slug}`, { token, body: { name: '  Renamed ', timezone: 'Asia/Ho_Chi_Minh', slug: 'hack' } });
      assert.equal(result.status, 200);
      assert.equal(result.json.data.name, 'Renamed');
      assert.equal(result.json.data.slug, org.slug);
      const audit = await context().db.query(`SELECT actor_id, metadata FROM audit_logs WHERE organization_id = $1 AND action = 'organization.updated'`, [org.id]);
      assert.equal(audit.rowCount, 1);
      assert.equal(audit.rows[0].actor_id, user.id);
      assert.deepEqual(Object.keys(audit.rows[0].metadata.changes), ['name']);
      const tz = await call('PATCH', `/api/v1/orgs/${org.slug}`, { token, body: { timezone: 'Nowhere/City' } });
      assert.deepEqual([tz.status, tz.json.error.fields], [422, { timezone: 'INVALID' }]);
    });
  });

  describe('③ OR-06 suspension notice (T3-1, T3-2)', () => {
    test('Owner of a suspended organization sees the notice with SUPPORT_CONTACT', async () => {
      const org = await createOrganization({ status: 'suspended' });
      const { token } = await memberWithSession('owner', org);
      const result = await call('GET', `/api/v1/orgs/${org.slug}/suspension`, { token });
      assert.equal(result.status, 200);
      assert.equal(result.json.data.reasonCode, 'policy_violation');
      assert.equal(result.json.data.supportContact, TEST_SUPPORT_CONTACT);
    });

    test('other member while suspended: ORGANIZATION_SUSPENDED; Owner not suspended: null; other member not suspended: PERMISSION_DENIED', async () => {
      const suspended = await createOrganization({ status: 'suspended' });
      const member = await memberWithSession('admin', suspended);
      const a = await call('GET', `/api/v1/orgs/${suspended.slug}/suspension`, { token: member.token });
      assert.deepEqual([a.status, a.json.error.code], [403, 'ORGANIZATION_SUSPENDED']);
      const active = await createOrganization();
      const owner = await memberWithSession('owner', active);
      const b = await call('GET', `/api/v1/orgs/${active.slug}/suspension`, { token: owner.token });
      assert.deepEqual([b.status, b.json.data], [200, null]);
      const viewer = await memberWithSession('viewer', active);
      const c = await call('GET', `/api/v1/orgs/${active.slug}/suspension`, { token: viewer.token });
      assert.deepEqual([c.status, c.json.error.code], [403, 'PERMISSION_DENIED']);
    });
  });

  describe('③ separation between organizations', () => {
    test('a member of A gets 404 on every endpoint of B and cannot change it', async () => {
      const a = await memberWithSession('owner');
      const b = await createOrganization();
      const nameBefore = (await context().db.query('SELECT name FROM organizations WHERE id = $1', [b.id])).rows[0].name;
      for (const [method, path, body] of [
        ['GET', '', undefined], ['PATCH', '', { name: 'Taken over' }], ['GET', '/me', undefined], ['GET', '/suspension', undefined],
      ] as const) {
        const result = await call(method, `/api/v1/orgs/${b.slug}${path}`, { token: a.token, ...(body && { body }) });
        assert.equal(result.status, 404, `${method} ${path}`);
      }
      const nameAfter = (await context().db.query('SELECT name FROM organizations WHERE id = $1', [b.id])).rows[0].name;
      assert.equal(nameAfter, nameBefore);
      assert.equal(await auditCount(b.id), 0);
    });
  });
}
