// ⑦ Invitations (T4: IV-01..IV-06; T4-1, T4-3, T4-4, T4-8, T4-9, T4-13..T4-17; Q-10).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { context } from '../support/context.js';
import {
  addMember, auditCount, createSession, createUser, invitationFixture, invitationTokenFor, memberWithSession, PASSWORD,
  sha256, unique,
} from '../support/fixtures.js';
import { call, sessionTokenOf } from '../support/http.js';

const invite = (slug: string, token: string, email: string, role = 'recruiter') =>
  call('POST', `/api/v1/orgs/${slug}/invitations`, { token, body: { email, role } });
const newEmail = () => `${unique('inv')}@example.test`;

export function registerInvitationTests(): void {
  describe('⑦ IV-02 invite', () => {
    test('creates a 7-day invitation, never returns the token, stores only its hash, writes the email (T4-1, T4-9)', async () => {
      const owner = await invitationFixture();
      const email = newEmail();
      const result = await invite(owner.org.slug, owner.token, `  ${email.toUpperCase()} `);
      assert.equal(result.status, 201);
      assert.equal(result.json.data.email, email);
      assert.equal(result.json.data.status, 'pending');
      assert.equal(result.json.data.invitedBy.membershipId, owner.membershipId);
      assert.ok(!JSON.stringify(result.json).includes('token'));
      const days = (new Date(result.json.data.expiresAt).getTime() - new Date(result.json.data.createdAt).getTime()) / 86_400_000;
      assert.ok(Math.abs(days - 7) < 0.01);
      const token = await invitationTokenFor(email);
      const stored = await context().db.query('SELECT token_hash FROM invitations WHERE id = $1', [result.json.data.id]);
      assert.deepEqual(stored.rows[0].token_hash, sha256(token));
      assert.equal(await auditCount(owner.org.id, 'invitation.created'), 1);
    });

    test('only the Owner invites an Admin (Q-10); a member or pending email is a duplicate', async () => {
      const owner = await invitationFixture();
      const admin = await memberWithSession('admin', owner.org);
      assert.equal((await invite(owner.org.slug, admin.token, newEmail(), 'admin')).status, 403);
      assert.equal((await invite(owner.org.slug, owner.token, newEmail(), 'admin')).status, 201);
      const dupMember = await invite(owner.org.slug, owner.token, admin.user.email);
      assert.deepEqual([dupMember.status, dupMember.json.error.fields], [409, { email: 'DUPLICATE' }]);
      const email = newEmail();
      await invite(owner.org.slug, owner.token, email);
      assert.equal((await invite(owner.org.slug, owner.token, email)).status, 409);
      assert.equal((await invite(owner.org.slug, owner.token, newEmail(), 'owner')).status, 422);
    });

    test('an expired pending invitation does not block inviting again', async () => {
      const owner = await invitationFixture();
      const email = newEmail();
      const first = await invite(owner.org.slug, owner.token, email);
      await context().db.query(`UPDATE invitations SET created_at = now() - interval '8 days', expires_at = now() - interval '1 day' WHERE id = $1`, [first.json.data.id]);
      assert.equal((await invite(owner.org.slug, owner.token, email)).status, 201);
      const old = await context().db.query('SELECT status FROM invitations WHERE id = $1', [first.json.data.id]);
      assert.equal(old.rows[0].status, 'expired');
    });

    test('members.max counts active and suspended members, the Owner and pending invitations (T4-4)', async () => {
      const owner = await invitationFixture(4);
      await addMember(owner.org.id, (await createUser()).id, 'viewer');
      await addMember(owner.org.id, (await createUser()).id, 'viewer', 'suspended');
      await addMember(owner.org.id, (await createUser()).id, 'viewer', 'removed');
      assert.equal((await invite(owner.org.slug, owner.token, newEmail())).status, 201, '3 + 1 = 4 seats');
      const full = await invite(owner.org.slug, owner.token, newEmail());
      assert.deepEqual([full.status, full.json.error.code], [403, 'ENTITLEMENT_REQUIRED']);
    });

    test('two invitations at once cannot both take the last seat', async () => {
      const owner = await invitationFixture(2);
      const results = await Promise.all([newEmail(), newEmail()].map((email) => invite(owner.org.slug, owner.token, email)));
      assert.deepEqual(results.map((r) => r.status).sort(), [201, 403]);
    });

    test('no plan: 403 SUBSCRIPTION_REQUIRED before anything else (zone C3)', async () => {
      const owner = await invitationFixture();
      await context().db.query(`UPDATE subscriptions SET status = 'expired' WHERE organization_id = $1`, [owner.org.id]);
      assert.equal((await invite(owner.org.slug, owner.token, newEmail())).json.error.code, 'SUBSCRIPTION_REQUIRED');
    });
  });

  describe('⑦ IV-01, IV-03 list and revoke', () => {
    test('lists with paging; overdue pending shown as expired; revoke works only while pending', async () => {
      const owner = await invitationFixture();
      const a = await invite(owner.org.slug, owner.token, newEmail());
      const b = await invite(owner.org.slug, owner.token, newEmail());
      await context().db.query(`UPDATE invitations SET created_at = now() - interval '8 days', expires_at = now() - interval '1 day' WHERE id = $1`, [b.json.data.id]);
      const list = await call('GET', `/api/v1/orgs/${owner.org.slug}/invitations`, { token: owner.token });
      const statusOf = (id: string) => list.json.data.find((i: { id: string }) => i.id === id).status;
      assert.equal(statusOf(a.json.data.id), 'pending');
      assert.equal(statusOf(b.json.data.id), 'expired');
      const expiredOnly = await call('GET', `/api/v1/orgs/${owner.org.slug}/invitations?status=expired`, { token: owner.token });
      assert.deepEqual(expiredOnly.json.data.map((i: { id: string }) => i.id), [b.json.data.id]);
      const revoke = await call('POST', `/api/v1/orgs/${owner.org.slug}/invitations/${a.json.data.id}/revoke`, { token: owner.token });
      assert.deepEqual([revoke.status, revoke.json.data.status], [200, 'revoked']);
      const again = await call('POST', `/api/v1/orgs/${owner.org.slug}/invitations/${a.json.data.id}/revoke`, { token: owner.token });
      assert.deepEqual([again.status, again.json.error.code], [409, 'INVALID_STATE']);
      const other = await invitationFixture();
      assert.equal((await call('POST', `/api/v1/orgs/${other.org.slug}/invitations/${b.json.data.id}/revoke`, { token: other.token })).status, 404);
    });
  });

  describe('⑦ IV-04..IV-06 respond to an invitation', () => {
    test('new account: lookup, accept with the email as default name, signed in at once, email verified (T4-14, T4-15, T4-17)', async () => {
      const owner = await invitationFixture();
      const email = newEmail();
      await invite(owner.org.slug, owner.token, email, 'hiring_manager');
      const token = await invitationTokenFor(email);
      const lookup = await call('POST', '/api/v1/invitations/lookup', { body: { token } });
      assert.equal(lookup.status, 200);
      assert.equal(lookup.json.data.accountExists, false);
      assert.equal(lookup.json.data.role, 'hiring_manager');
      const accept = await call('POST', '/api/v1/invitations/accept', { body: { token, password: 'secret6' } });
      assert.equal(accept.status, 200);
      assert.deepEqual(accept.json.data.organization, { slug: owner.org.slug, name: `Org ${owner.org.slug}`, role: 'hiring_manager', status: 'active' });
      const session = sessionTokenOf(accept)!;
      assert.equal((await call('GET', `/api/v1/orgs/${owner.org.slug}/me`, { token: session })).json.data.role, 'hiring_manager');
      const user = await context().db.query('SELECT display_name, email_verified_at FROM users WHERE email = $1', [email]);
      assert.equal(user.rows[0].display_name, email);
      assert.notEqual(user.rows[0].email_verified_at, null);
      const used = await call('POST', '/api/v1/invitations/accept', { body: { token, password: 'secret6' } });
      assert.deepEqual([used.status, used.json.error.code], [410, 'INVITATION_UNAVAILABLE']);
    });

    test('new account without a password: 422; with a display name: kept', async () => {
      const owner = await invitationFixture();
      const email = newEmail();
      await invite(owner.org.slug, owner.token, email);
      const token = await invitationTokenFor(email);
      const noPassword = await call('POST', '/api/v1/invitations/accept', { body: { token } });
      assert.deepEqual([noPassword.status, noPassword.json.error.fields], [422, { password: 'REQUIRED' }]);
      assert.equal((await call('POST', '/api/v1/invitations/accept', { body: { token, password: 'secret6', displayName: 'Minh Anh' } })).status, 200);
      assert.equal((await context().db.query('SELECT display_name FROM users WHERE email = $1', [email])).rows[0].display_name, 'Minh Anh');
    });

    test('existing account must be signed in with the invited email (T4-16); a removed member is reactivated', async () => {
      const owner = await invitationFixture();
      const existing = await createUser();
      const membershipId = await addMember(owner.org.id, existing.id, 'viewer', 'removed');
      await invite(owner.org.slug, owner.token, existing.email, 'recruiter');
      const token = await invitationTokenFor(existing.email);
      assert.equal((await call('POST', '/api/v1/invitations/lookup', { body: { token } })).json.data.accountExists, true);
      assert.equal((await call('POST', '/api/v1/invitations/accept', { body: { token } })).status, 401);
      const someoneElse = await createUser();
      const wrong = await createSession(someoneElse.id);
      assert.equal((await call('POST', '/api/v1/invitations/accept', { body: { token }, token: wrong.token })).status, 403);
      const right = await createSession(existing.id);
      const accept = await call('POST', '/api/v1/invitations/accept', { body: { token }, token: right.token });
      assert.equal(accept.status, 200);
      assert.equal(sessionTokenOf(accept), undefined, 'no new session for an existing account');
      const row = await context().db.query('SELECT id, role, status, removed_at FROM organization_memberships WHERE organization_id = $1 AND user_id = $2', [owner.org.id, existing.id]);
      assert.deepEqual(row.rows, [{ id: membershipId, role: 'recruiter', status: 'active', removed_at: null }]);
      assert.equal((await call('POST', '/api/v1/auth/sign-in', { body: { email: existing.email, password: PASSWORD } })).status, 200);
    });

    test('accepting checks again: no plan → 403 SUBSCRIPTION_REQUIRED; suspended organization → 410 (T4-4, T4-8)', async () => {
      const owner = await invitationFixture();
      const email = newEmail();
      await invite(owner.org.slug, owner.token, email);
      const token = await invitationTokenFor(email);
      await context().db.query(`UPDATE subscriptions SET status = 'expired' WHERE organization_id = $1`, [owner.org.id]);
      const noPlan = await call('POST', '/api/v1/invitations/accept', { body: { token, password: 'secret6' } });
      assert.deepEqual([noPlan.status, noPlan.json.error.code], [403, 'SUBSCRIPTION_REQUIRED']);
      assert.equal((await context().db.query('SELECT 1 FROM users WHERE email = $1', [email])).rowCount, 0, 'nothing saved');
      await context().db.query(`UPDATE organizations SET status = 'suspended' WHERE id = $1`, [owner.org.id]);
      assert.equal((await call('POST', '/api/v1/invitations/lookup', { body: { token } })).status, 410);
    });

    test('decline: 204 once, then 410; a malformed token is a 422', async () => {
      const owner = await invitationFixture();
      const email = newEmail();
      await invite(owner.org.slug, owner.token, email);
      const token = await invitationTokenFor(email);
      assert.equal((await call('POST', '/api/v1/invitations/decline', { body: { token } })).status, 204);
      assert.equal((await call('POST', '/api/v1/invitations/decline', { body: { token } })).status, 410);
      assert.equal((await call('POST', '/api/v1/invitations/lookup', { body: { token: 'short' } })).status, 422);
    });
  });
}
