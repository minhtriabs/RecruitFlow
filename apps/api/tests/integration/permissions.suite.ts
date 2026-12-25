// ② Permission matrix by role (T1-PERM-01; contract 02, seed 001, migrations 006-007).
// requireOwner has no route before T4 (MB-04). Billing belongs to the Owner alone (T4-2a, 2026-12-15).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Role } from '../../src/modules/organizations/index.js';
import { context } from '../support/context.js';
import { createOrganization, memberWithSession } from '../support/fixtures.js';
import { call } from '../support/http.js';

const ROLES: Role[] = ['owner', 'admin', 'recruiter', 'hiring_manager', 'interviewer', 'viewer'];
const BILLING = ['payment.manage', 'subscription.manage'];

export function registerPermissionTests(): void {
  describe('② permissions (T1-PERM-01)', () => {
    test('GET /o needs organization.view: all six roles pass', async () => {
      const org = await createOrganization();
      for (const role of ROLES) {
        const { token } = await memberWithSession(role, org);
        assert.equal((await call('GET', `/api/v1/orgs/${org.slug}`, { token })).status, 200, role);
      }
    });

    test('PATCH /o needs organization.update: only owner and admin', async () => {
      const org = await createOrganization();
      for (const role of ROLES) {
        const { token } = await memberWithSession(role, org);
        const result = await call('PATCH', `/api/v1/orgs/${org.slug}`, { token, body: { name: `Renamed by ${role}` } });
        const allowed = role === 'owner' || role === 'admin';
        assert.equal(result.status, allowed ? 200 : 403, role);
        if (!allowed) assert.equal(result.json.error.code, 'PERMISSION_DENIED');
      }
    });

    test('GET /o/me returns exactly the permissions of the seed for each role', async () => {
      const org = await createOrganization();
      for (const role of ROLES) {
        const { token } = await memberWithSession(role, org);
        const result = await call('GET', `/api/v1/orgs/${org.slug}/me`, { token });
        const seeded = await context().db.query<{ key: string }>(
          'SELECT permission_key::text AS key FROM role_permissions WHERE role = $1 ORDER BY 1',
          [role],
        );
        assert.deepEqual(result.json.data.permissions, seeded.rows.map((r) => r.key).sort(), role);
      }
    });

    test('billing permissions belong to the Owner only; an Admin never has them (T4-2a)', async () => {
      const org = await createOrganization();
      for (const role of ROLES) {
        const { token } = await memberWithSession(role, org);
        const permissions = (await call('GET', `/api/v1/orgs/${org.slug}/me`, { token })).json.data.permissions as string[];
        for (const key of BILLING) assert.equal(permissions.includes(key), role === 'owner', `${role}: ${key}`);
      }
    });

    test('an old billing_access_grants row gives an Admin nothing (the table is not used in V1)', async () => {
      const org = await createOrganization();
      const owner = await memberWithSession('owner', org);
      const admin = await memberWithSession('admin', org);
      await context().db.query(
        'INSERT INTO billing_access_grants (organization_id, membership_id, granted_by_membership_id) VALUES ($1, $2, $3)',
        [org.id, admin.membershipId, owner.membershipId],
      );
      const permissions = (await call('GET', `/api/v1/orgs/${org.slug}/me`, { token: admin.token })).json.data.permissions as string[];
      for (const key of BILLING) assert.ok(!permissions.includes(key), `admin has no ${key}`);
    });
  });
}
