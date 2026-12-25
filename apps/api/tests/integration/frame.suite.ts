// ⑤ Frame (T1): real privileges of the API role (F-07), the transaction manager (U-06, TX-01..TX-06) and
// frame behaviour: request ID, no-store, 413, /health 503 (U-07).
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import pg from 'pg';
import { withTransaction } from '../../src/shared/database/database.js';
import { context } from '../support/context.js';
import { unique } from '../support/fixtures.js';
import { call } from '../support/http.js';
import { startTestServer } from '../support/test-server.js';

const INSUFFICIENT_PRIVILEGE = '42501';

export function registerFrameTests(): void {
  describe('⑤ API role privileges (F-07, grants G-1..G-7)', () => {
    let app: pg.Client;
    before(async () => {
      app = new pg.Client({ connectionString: context().appUrl });
      await app.connect();
    });
    after(async () => { await app.end(); });

    const denied: Array<[string, string]> = [
      ['read audit_logs (G-2: insert only)', 'SELECT 1 FROM audit_logs LIMIT 1'],
      ['change audit_logs', `UPDATE audit_logs SET action = 'x' WHERE false`],
      ['delete audit_logs', 'DELETE FROM audit_logs WHERE false'],
      ['write plans (G-3)', `INSERT INTO plans (code, name, billing_interval, price_amount, tier_rank) VALUES ('x', 'x', 'monthly', 1, 1)`],
      ['write organization_suspensions (G-1)', `UPDATE organization_suspensions SET lifted_at = now() WHERE false`],
      ['touch billing_access_grants (G-7)', 'SELECT 1 FROM billing_access_grants LIMIT 1'],
      ['delete organizations (soft data, no DELETE)', 'DELETE FROM organizations WHERE false'],
      ['truncate users', 'TRUNCATE users'],
    ];
    for (const [what, sql] of denied) {
      test(`the API role cannot ${what}`, async () => {
        await assert.rejects(app.query(sql), (error: { code?: string }) => error.code === INSUFFICIENT_PRIVILEGE);
      });
    }

    test('the API role can do what its endpoints need (read plans, insert audit rows)', async () => {
      await app.query('SELECT 1 FROM plans LIMIT 1');
      await app.query(`INSERT INTO audit_logs (actor_type, action, metadata) VALUES ('system', 'test.privilege_check', '{}')`);
    });
  });

  describe('⑤ transaction manager (U-06)', () => {
    let pool: pg.Pool;
    before(() => { pool = new pg.Pool({ connectionString: context().appUrl, max: 2 }); });
    after(async () => { await pool.end(); });

    const exists = async (slug: string) =>
      ((await context().db.query('SELECT 1 FROM organizations WHERE slug = $1', [slug])).rowCount ?? 0) > 0;

    test('TX-01: an error thrown by the work rolls everything back and reaches the caller', async () => {
      const slug = unique('tx');
      await assert.rejects(withTransaction(pool, async (tx) => {
        await tx.query('INSERT INTO organizations (name, slug) VALUES ($1, $2)', ['Tx', slug]);
        throw new Error('work failed');
      }), /work failed/);
      assert.equal(await exists(slug), false);
    });

    test('TX-06: a failed statement caught inside the work still ends in ROLLBACK and an error', async () => {
      const slug = unique('tx');
      await assert.rejects(withTransaction(pool, async (tx) => {
        await tx.query('INSERT INTO organizations (name, slug) VALUES ($1, $2)', ['Tx', slug]);
        await tx.query('SELECT 1 / 0').catch(() => undefined); // swallowed on purpose (TX-04 forbids this in real code)
        return 'done';
      }), /rolled back/);
      assert.equal(await exists(slug), false);
    });

    test('a committed transaction is visible; connections go back to the pool after failures', async () => {
      const slug = unique('tx');
      await withTransaction(pool, (tx) => tx.query('INSERT INTO organizations (name, slug) VALUES ($1, $2)', ['Tx', slug]));
      assert.equal(await exists(slug), true);
      assert.equal(pool.totalCount, pool.idleCount, 'no connection is left checked out');
      assert.equal((await pool.query('SELECT 1 AS one')).rows[0].one, 1);
    });

    test('the transaction object cannot be used after the work has ended', async () => {
      let kept: { query: (sql: string) => unknown } | undefined;
      await withTransaction(pool, async (tx) => { kept = tx; });
      assert.throws(() => kept!.query('SELECT 1'), /already ended/);
    });
  });

  describe('⑤ frame behaviour (U-07)', () => {
    test('every answer has an X-Request-Id and Cache-Control: no-store, errors included', async () => {
      for (const [method, path] of [['GET', '/health'], ['GET', '/api/v1/nothing-here'], ['GET', '/api/v1/me']] as const) {
        const result = await call(method, path);
        assert.match(result.headers.get('x-request-id') ?? '', /^[0-9a-f-]{36}$/, path);
        assert.equal(result.headers.get('cache-control'), 'no-store', path);
        if (result.json?.error) assert.equal(result.json.error.requestId, result.headers.get('x-request-id'));
      }
    });

    test('a body above 100 KB: 413 PAYLOAD_TOO_LARGE', async () => {
      const result = await call('POST', '/api/v1/auth/sign-in', { body: { email: 'a@b.c', password: 'x'.repeat(110_000) } });
      assert.deepEqual([result.status, result.json.error.code], [413, 'PAYLOAD_TOO_LARGE']);
    });

    test('an unknown path: 404 NOT_FOUND in the error format', async () => {
      const result = await call('GET', '/api/v1/nothing-here');
      assert.deepEqual([result.status, result.json.error.code], [404, 'NOT_FOUND']);
    });

    test('/health answers 503 without details when the database cannot be reached', async () => {
      const unreachable = new URL(context().appUrl);
      unreachable.pathname = '/rf_missing_database_test';
      const server = await startTestServer(unreachable.toString());
      try {
        const response = await fetch(`${server.baseUrl}/health`);
        assert.equal(response.status, 503);
        assert.deepEqual(await response.json(), { data: { status: 'unavailable' } });
      } finally {
        await server.close();
      }
    });
  });
}
