// ① Sign-in, sign-out, GET /me and the session rules (T2: ID-01..03, T2-1..T2-5, T2-JSON; S4-2; S-1..S-10).
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { describe, test } from 'node:test';
import { context, slow } from '../support/context.js';
import { addMember, createOrganization, createSession, createUser, PASSWORD, sessionRow, sha256 } from '../support/fixtures.js';
import { call, sessionTokenOf } from '../support/http.js';

const signIn = (email: string, password = PASSWORD) => call('POST', '/api/v1/auth/sign-in', { body: { email, password } });
const me = (token?: string) => call('GET', '/api/v1/me', token === undefined ? {} : { token });

async function sessionCount(userId: string): Promise<number> {
  const result = await context().db.query<{ n: number }>('SELECT count(*)::int AS n FROM user_sessions WHERE user_id = $1', [userId]);
  return result.rows[0]!.n;
}

export function registerSessionTests(): void {
  describe('① sessions (T2)', () => {
    test('T2-M01 sign-in: 200, profile only, cookie attributes, SHA-256 stored (S-9)', async () => {
      const user = await createUser();
      const result = await signIn(user.email);
      assert.equal(result.status, 200);
      assert.deepEqual(Object.keys(result.json.data.user).sort(), ['displayName', 'email', 'emailVerified', 'id']);
      const cookie = result.headers.get('set-cookie') ?? '';
      for (const part of ['__Host-recruitflow_session=', 'HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=604800']) {
        assert.ok(cookie.includes(part), `cookie has ${part}`);
      }
      const token = sessionTokenOf(result)!;
      const stored = await context().db.query<{ token_hash: Buffer }>('SELECT token_hash FROM user_sessions WHERE user_id = $1', [user.id]);
      assert.deepEqual(stored.rows[0]!.token_hash, sha256(token));
      const plain = await context().db.query(`SELECT 1 FROM user_sessions WHERE token_hash = convert_to($1, 'UTF8')`, [token]);
      assert.equal(plain.rowCount, 0, 'the plain token is not stored');
    });

    test('T2-M02/M03 wrong password, unknown email, suspended account: same 401, no session', async () => {
      const active = await createUser();
      const suspended = await createUser({ status: 'suspended' });
      const answers = [await signIn(active.email, 'wrong-password'), await signIn('nobody@example.test'), await signIn(suspended.email)];
      for (const answer of answers) {
        assert.equal(answer.status, 401);
        assert.equal(answer.json.error.code, 'INVALID_CREDENTIALS');
        assert.equal(answer.json.error.message, answers[0]!.json.error.message);
        assert.equal(sessionTokenOf(answer), undefined);
      }
      assert.equal(await sessionCount(active.id), 0);
      assert.equal(await sessionCount(suspended.id), 0);
    });

    test('T2-M04 email normalized; every sign-in starts a new, independent session (T2-3)', async () => {
      const user = await createUser();
      const first = await signIn(`  ${user.email.toUpperCase()} `);
      const second = await signIn(user.email);
      assert.equal(first.status, 200);
      assert.equal(second.status, 200);
      assert.notEqual(sessionTokenOf(first), sessionTokenOf(second));
      assert.equal((await me(sessionTokenOf(first))).status, 200);
      assert.equal((await me(sessionTokenOf(second))).status, 200);
    });

    test('T2-M05..M08 validation 422, non-JSON 400, broken JSON 400, missing Origin 403', async () => {
      const missing = await call('POST', '/api/v1/auth/sign-in', { body: {} });
      assert.equal(missing.status, 422);
      assert.deepEqual(missing.json.error.fields, { email: 'REQUIRED', password: 'REQUIRED' });
      const form = await call('POST', '/api/v1/auth/sign-in', { rawBody: 'email=a&password=b', contentType: 'application/x-www-form-urlencoded' });
      assert.equal(form.status, 400);
      assert.equal(form.json.error.code, 'MALFORMED_REQUEST');
      const broken = await call('POST', '/api/v1/auth/sign-in', { rawBody: '{"email":', contentType: 'application/json' });
      assert.equal(broken.status, 400);
      assert.ok(broken.json.error.requestId);
      const noOrigin = await call('POST', '/api/v1/auth/sign-in', { body: { email: 'a@b.c', password: 'x' }, origin: false });
      assert.equal(noOrigin.status, 403);
      assert.equal((await call('GET', '/health', { origin: false })).status, 200, 'GET is not checked for Origin');
    });

    test('T2-M09 /me lists active and suspended organizations of active memberships only', async () => {
      const user = await createUser();
      const active = await createOrganization();
      const suspended = await createOrganization({ status: 'suspended' });
      const terminated = await createOrganization({ status: 'terminated' });
      const removedFrom = await createOrganization();
      await addMember(active.id, user.id, 'owner');
      await addMember(suspended.id, user.id, 'recruiter');
      await addMember(terminated.id, user.id, 'viewer');
      await addMember(removedFrom.id, user.id, 'recruiter', 'removed');
      const { token } = await createSession(user.id);
      const result = await me(token);
      assert.equal(result.status, 200);
      const links = result.json.data.organizations.map((o: { slug: string; status: string; role: string }) => `${o.slug}:${o.status}:${o.role}`).sort();
      assert.deepEqual(links, [`${active.slug}:active:owner`, `${suspended.slug}:suspended:recruiter`].sort());
    });

    test('T2-M10 /me without a cookie, with a malformed or unknown token: 401', async () => {
      for (const token of [undefined, 'short', 'x'.repeat(43)]) {
        const result = await me(token);
        assert.equal(result.status, 401);
        assert.equal(result.json.error.code, 'UNAUTHENTICATED');
      }
    });

    test('T2-M11/M12 sign-out always 204, revokes only its own session (T2-1)', async () => {
      const user = await createUser();
      const a = await createSession(user.id);
      const b = await createSession(user.id);
      const out = await call('POST', '/api/v1/auth/sign-out', { token: a.token });
      assert.equal(out.status, 204);
      assert.match(out.headers.get('set-cookie') ?? '', /__Host-recruitflow_session=;/);
      assert.equal((await me(a.token)).status, 401);
      assert.equal((await me(b.token)).status, 200);
      for (const options of [{}, { token: 'broken' }, { token: a.token }]) {
        assert.equal((await call('POST', '/api/v1/auth/sign-out', options)).status, 204);
      }
      assert.equal((await me(b.token)).status, 200, 'other sign-outs did not touch session b');
    });

    test('S-1 a recently used session is not written on every request', async () => {
      const user = await createUser();
      const session = await createSession(user.id, { created: '-1 minute' });
      const before = await sessionRow(session);
      assert.equal((await me(session.token)).status, 200);
      const after = await sessionRow(session);
      assert.deepEqual(after!.last_seen_at, before!.last_seen_at);
    });

    test('S-2 after 5 minutes the idle limit moves to now + 8 h', async () => {
      const user = await createUser();
      const session = await createSession(user.id, { created: '-6 minutes', idleExpires: '1 hour' });
      assert.equal((await me(session.token)).status, 200);
      const row = await sessionRow(session);
      const hours = (row!.idle_expires_at.getTime() - row!.now.getTime()) / 3_600_000;
      assert.ok(hours > 7.99 && hours <= 8, `idle limit is ${hours} h ahead`);
      assert.ok(row!.now.getTime() - row!.last_seen_at.getTime() < 60_000);
    });

    test('S-3 the idle limit never passes the absolute limit', async () => {
      const user = await createUser();
      const session = await createSession(user.id, { created: '-6 minutes', idleExpires: '1 hour', absoluteExpires: '2 hours' });
      assert.equal((await me(session.token)).status, 200);
      const row = await sessionRow(session);
      assert.deepEqual(row!.idle_expires_at, row!.absolute_expires_at);
    });

    test('S-4/S-5 idle limit or absolute limit passed: 401, nothing refreshed', async () => {
      const user = await createUser();
      const idle = await createSession(user.id, { created: '-9 hours', idleExpires: '-1 hour', absoluteExpires: '6 days' });
      const absolute = await createSession(user.id, { created: '-8 days', idleExpires: '-1 day', absoluteExpires: '-1 day' });
      for (const session of [idle, absolute]) {
        const before = await sessionRow(session);
        assert.equal((await me(session.token)).status, 401);
        assert.deepEqual((await sessionRow(session))!.idle_expires_at, before!.idle_expires_at);
      }
    });

    test('S-6 a session expires on time (3 s wait)', async () => {
      const user = await createUser();
      const session = await createSession(user.id, { idleExpires: '2 seconds' });
      assert.equal((await me(session.token)).status, 200);
      await wait(3_000);
      assert.equal((await me(session.token)).status, 401);
    });

    test('S-7 suspending the account ends its sessions at once and blocks sign-in', async () => {
      const user = await createUser();
      const session = await createSession(user.id);
      assert.equal((await me(session.token)).status, 200);
      await context().db.query(`UPDATE users SET status = 'suspended' WHERE id = $1`, [user.id]);
      assert.equal((await me(session.token)).status, 401);
      assert.equal((await signIn(user.email)).status, 401);
    });

    test('S-8 a revoked session: 401; signing it out again is still 204', async () => {
      const user = await createUser();
      const session = await createSession(user.id, { revoked: true });
      assert.equal((await me(session.token)).status, 401);
      assert.equal((await call('POST', '/api/v1/auth/sign-out', { token: session.token })).status, 204);
    });

    test('S-10 slow: a real session reaches its idle limit in real time, then a request is sent with it', { skip: slow }, async () => {
      const user = await createUser();
      const token = sessionTokenOf(await signIn(user.email))!;
      assert.equal((await me(token)).status, 200);
      // Shorten only the idle limit of this real session, then let real time pass it.
      await context().db.query(`UPDATE user_sessions SET idle_expires_at = now() + interval '5 seconds' WHERE token_hash = $1`, [sha256(token)]);
      const before = await sessionRow({ token });
      await wait(6_000);
      const expired = await me(token);
      assert.equal(expired.status, 401);
      assert.equal(expired.json.error.code, 'UNAUTHENTICATED');
      const after = await sessionRow({ token });
      assert.deepEqual(after!.last_seen_at, before!.last_seen_at, 'an expired session is not refreshed');
      assert.equal(after!.revoked_at, null);
      assert.equal((await call('POST', '/api/v1/auth/sign-out', { token })).status, 204);
      assert.notEqual((await sessionRow({ token }))!.revoked_at, null, 'sign-out also revokes an expired session (F-1)');
      assert.equal((await signIn(user.email)).status, 200, 'the user can sign in again');
    });
  });
}
