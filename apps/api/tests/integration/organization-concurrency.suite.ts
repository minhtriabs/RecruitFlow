// ④ Two PATCH /o at the same time (OR-05, U-2): a test transaction holds the row lock so that both requests
// are proven to wait (pg_stat_activity), then releases it and checks that no change and no audit row is lost.
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { describe, test } from 'node:test';
import { context, slow } from '../support/context.js';
import { memberWithSession } from '../support/fixtures.js';
import { call, type CallResult } from '../support/http.js';

async function waitingRequests(): Promise<number> {
  // pg_locks, because pg_stat_activity hides the wait columns of other roles from a non-superuser.
  const result = await context().db.query<{ n: number }>(
    `SELECT count(DISTINCT l.pid)::int AS n
     FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
     WHERE NOT l.granted AND a.datname = current_database() AND a.application_name = 'recruitflow-api'`,
  );
  return result.rows[0]!.n;
}

/** Sends the bodies while the organization row is locked; resolves once all answered. */
async function patchWhileLocked(slug: string, organizationId: string, token: string, bodies: object[], holdMs = 0) {
  const holder = await context().db.connect();
  try {
    await holder.query('BEGIN');
    await holder.query('SELECT 1 FROM organizations WHERE id = $1 FOR UPDATE', [organizationId]);
    const pending: Promise<CallResult>[] = [];
    for (const body of bodies) {
      pending.push(call('PATCH', `/api/v1/orgs/${slug}`, { token, body }));
      // Keeps the arrival order known: each request is waiting on the lock before the next one is sent.
      for (let tries = 0; tries < 100 && (await waitingRequests()) < pending.length; tries += 1) await wait(20);
    }
    const waiting = await waitingRequests();
    if (holdMs > 0) await wait(holdMs);
    await holder.query('ROLLBACK');
    return { waiting, answers: await Promise.all(pending) };
  } finally {
    holder.release();
  }
}

async function audits(organizationId: string) {
  const result = await context().db.query<{ metadata: { changes: Record<string, { from: string; to: string }> } }>(
    `SELECT metadata FROM audit_logs WHERE organization_id = $1 AND action = 'organization.updated' ORDER BY occurred_at, id`,
    [organizationId],
  );
  return result.rows.map((row) => row.metadata.changes);
}

export function registerOrganizationConcurrencyTests(): void {
  describe('④ concurrent PATCH /o', () => {
    test('C-1 two different names: both wait, both 200, audit rows chain from -> to', async () => {
      const { org, token } = await memberWithSession('owner');
      const original = (await context().db.query('SELECT name FROM organizations WHERE id = $1', [org.id])).rows[0].name;
      const { waiting, answers } = await patchWhileLocked(org.slug, org.id, token, [{ name: 'Name A' }, { name: 'Name B' }]);
      assert.equal(waiting, 2, 'both requests waited on the row lock');
      assert.deepEqual(answers.map((a) => a.status), [200, 200]);
      const changes = await audits(org.id);
      assert.equal(changes.length, 2);
      assert.equal(changes[0]!.name!.from, original);
      assert.equal(changes[1]!.name!.from, changes[0]!.name!.to, 'the second change starts from the first result');
      const final = (await context().db.query('SELECT name FROM organizations WHERE id = $1', [org.id])).rows[0].name;
      assert.equal(final, changes[1]!.name!.to);
    });

    test('C-2 the same new name twice: one change, one audit row (U-3)', async () => {
      const { org, token } = await memberWithSession('owner');
      const { waiting, answers } = await patchWhileLocked(org.slug, org.id, token, [{ name: 'Same' }, { name: 'Same' }]);
      assert.equal(waiting, 2);
      assert.deepEqual(answers.map((a) => a.status), [200, 200]);
      assert.equal((await audits(org.id)).length, 1);
    });

    test('C-3 name and time zone at the same time: neither change is lost', async () => {
      const { org, token } = await memberWithSession('owner');
      const { waiting } = await patchWhileLocked(org.slug, org.id, token, [{ name: 'Renamed' }, { timezone: 'Asia/Tokyo' }]);
      assert.equal(waiting, 2);
      const row = (await context().db.query('SELECT name, timezone FROM organizations WHERE id = $1', [org.id])).rows[0];
      assert.deepEqual(row, { name: 'Renamed', timezone: 'Asia/Tokyo' });
      assert.deepEqual((await audits(org.id)).map((c) => Object.keys(c)), [['name'], ['timezone']]);
    });

    test('C-4 slow: a lock held past the 10 s statement limit ends the request with 500 and changes nothing', { skip: slow }, async () => {
      const { org, token } = await memberWithSession('owner');
      const { answers } = await patchWhileLocked(org.slug, org.id, token, [{ name: 'Too late' }], 11_000);
      assert.equal(answers[0]!.status, 500);
      assert.equal(answers[0]!.json.error.code, 'INTERNAL_ERROR');
      const row = (await context().db.query('SELECT name FROM organizations WHERE id = $1', [org.id])).rows[0];
      assert.notEqual(row.name, 'Too late');
      assert.equal((await audits(org.id)).length, 0);
    });
  });
}
