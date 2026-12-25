// F-01: reads apps/api/.env.test (test credentials only), never apps/api/.env. Shell values win.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const testEnvFile = fileURLToPath(new URL('../../.env.test', import.meta.url));
if (existsSync(testEnvFile)) dotenv.config({ path: testEnvFile, override: false });
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import pg from 'pg';
import { provisionOrganizationPipeline } from '../scripts/organization-pipeline.js';

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;
const url = databaseUrl ? new URL(databaseUrl) : null;
const databaseName = url ? decodeURIComponent(url.pathname.replace(/^\//, '')) : '';
if (!url || !['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname.toLowerCase())) {
  throw new Error('Database integration tests require a local PostgreSQL database.');
}
if (!/_test$/i.test(databaseName) || process.env.NODE_ENV === 'production') {
  throw new Error('Database integration tests require a non-production database ending in _test.');
}

const client = new Client({ connectionString: databaseUrl, application_name: 'recruitflow-db-tests' });
let fixtureNumber = 0;

before(async () => client.connect());
beforeEach(async () => client.query('BEGIN'));
afterEach(async () => client.query('ROLLBACK'));
after(async () => client.end());

async function createOrganization(label = 'org') {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
  const result = await client.query(
    'INSERT INTO organizations(name, slug) VALUES ($1, $2) RETURNING id',
    [`Test ${label} ${suffix}`, `test-${label}-${suffix}`],
  );
  return result.rows[0].id;
}

async function createMembership(organizationId, role = 'owner') {
  fixtureNumber += 1;
  const suffix = randomUUID();
  const user = await client.query(
    `INSERT INTO users(email, password_hash, display_name)
     VALUES ($1, '$test-only-hash', $2) RETURNING id`,
    [`test-${fixtureNumber}-${suffix}@example.invalid`, `Test User ${fixtureNumber}`],
  );
  const membership = await client.query(
    `INSERT INTO organization_memberships(organization_id, user_id, role)
     VALUES ($1, $2, $3) RETURNING id`,
    [organizationId, user.rows[0].id, role],
  );
  return membership.rows[0].id;
}

async function expectSqlState(operation, expectedCode) {
  const savepoint = `expected_error_${fixtureNumber + 1}`;
  await client.query(`SAVEPOINT ${savepoint}`);
  let caught;
  try {
    await operation();
  } catch (error) {
    caught = error;
  }
  await client.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
  await client.query(`RELEASE SAVEPOINT ${savepoint}`);
  assert.ok(caught, `Expected PostgreSQL SQLSTATE ${expectedCode}`);
  assert.equal(caught.code, expectedCode, caught.message);
}

// Like expectSqlState, but also checks which rule rejected the statement.
async function expectRejected(sql, params, expectedCode, expectedConstraint) {
  await client.query('SAVEPOINT expected_rejection');
  let caught;
  try {
    await client.query(sql, params);
  } catch (error) {
    caught = error;
  }
  await client.query('ROLLBACK TO SAVEPOINT expected_rejection');
  await client.query('RELEASE SAVEPOINT expected_rejection');
  assert.ok(caught, `Expected ${expectedConstraint} to reject the statement`);
  assert.equal(caught.code, expectedCode, caught.message);
  assert.equal(caught.constraint, expectedConstraint, caught.message);
}

async function insertId(sql, params) {
  return (await client.query(`${sql} RETURNING id`, params)).rows[0].id;
}

async function createPlan(tierRank) {
  return insertId(
    `INSERT INTO plans(code, name, billing_interval, price_amount, tier_rank)
     VALUES ($1, 'Test plan', 'monthly', 100, $2)`,
    [`test-${randomUUID()}`, tierRank],
  );
}

async function createSubscription(organizationId, planId, status = 'active') {
  return insertId(
    `INSERT INTO subscriptions(organization_id, plan_id, status, current_period_start, current_period_end)
     VALUES ($1, $2, $3, now(), now() + interval '30 days')`,
    [organizationId, planId, status],
  );
}

const INSERT_INVOICE = `INSERT INTO invoices(organization_id, subscription_id, invoice_number, purpose, status,
   subtotal_amount, credit_amount, total_amount, period_start, period_end, voided_at)
  VALUES ($1, $2, $3, $4, $5::text, $6::bigint, $7::bigint, $6::bigint - $7::bigint, $8, $9,
          CASE WHEN $5::text = 'void' THEN now() END)`;

function invoiceParams(organizationId, subscriptionId, options = {}) {
  const { purpose = 'initial', status = 'open', subtotal = 100, credit = 0, period = [null, null] } = options;
  return [organizationId, subscriptionId, `test-${randomUUID()}`, purpose, status, subtotal, credit, ...period];
}

async function createApplication(organizationId, membershipId) {
  await provisionOrganizationPipeline(client, organizationId);
  const stages = await client.query(
    'SELECT id FROM pipeline_stages WHERE organization_id = $1 AND stage_key = $2',
    [organizationId, 'new'],
  );
  const job = await client.query(
    `INSERT INTO jobs(organization_id, title, employment_type, workplace_type,
                      created_by_membership_id, updated_by_membership_id)
     VALUES ($1, 'Test role', 'full_time', 'remote', $2, $2) RETURNING id`,
    [organizationId, membershipId],
  );
  const candidate = await client.query(
    `INSERT INTO candidates(organization_id, full_name, created_by_membership_id, updated_by_membership_id)
     VALUES ($1, 'Test Candidate', $2, $2) RETURNING id`,
    [organizationId, membershipId],
  );
  const application = await client.query(
    `INSERT INTO applications(organization_id, job_id, candidate_id, stage_id,
                             created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $4, $5, $5) RETURNING id`,
    [organizationId, job.rows[0].id, candidate.rows[0].id, stages.rows[0].id, membershipId],
  );
  return {
    stageId: stages.rows[0].id,
    applicationId: application.rows[0].id,
    jobId: job.rows[0].id,
    candidateId: candidate.rows[0].id,
  };
}

test('the public schema contains the approved 33 tables and expected integrity objects', async () => {
  const tables = await client.query(
    `SELECT count(*)::int AS count FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
  );
  assert.equal(tables.rows[0].count, 33);

  const constraints = await client.query(
    `SELECT contype, count(*)::int AS count FROM pg_constraint
     WHERE connamespace = 'public'::regnamespace GROUP BY contype`,
  );
  const counts = Object.fromEntries(constraints.rows.map((row) => [row.contype, row.count]));
  assert.equal(counts.f, 58);
  assert.equal(counts.c, 130);

  const triggerCount = await client.query(
    `SELECT count(*)::int AS count
     FROM pg_trigger t
     JOIN pg_class c ON c.oid = t.tgrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE NOT t.tgisinternal AND n.nspname = 'public'`,
  );
  assert.equal(triggerCount.rows[0].count, 4);

  const ledger = await client.query(
    'SELECT count(*)::int AS count FROM recruitflow_meta.schema_migrations',
  );
  assert.equal(ledger.rows[0].count, 8);
});

test('organization pipeline provisioning creates exactly seven stages and one default', async () => {
  const organizationId = await createOrganization();
  const membershipId = await createMembership(organizationId);
  await client.query('SAVEPOINT provisioning');
  await provisionOrganizationPipeline(client, organizationId);
  const result = await client.query(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE is_default)::int AS defaults,
            array_agg(stage_key ORDER BY position) AS keys
     FROM pipeline_stages WHERE organization_id = $1`,
    [organizationId],
  );
  assert.equal(result.rows[0].total, 7);
  assert.equal(result.rows[0].defaults, 1);
  assert.deepEqual(result.rows[0].keys, ['new', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn']);
  await client.query('ROLLBACK TO SAVEPOINT provisioning');
  await client.query('RELEASE SAVEPOINT provisioning');
  assert.ok(membershipId, 'fixture membership created for the organization transaction context');
});

test('tenant-aware invitation foreign key rejects a membership from another organization', async () => {
  const organizationA = await createOrganization('a');
  const organizationB = await createOrganization('b');
  const memberA = await createMembership(organizationA);
  const memberB = await createMembership(organizationB, 'recruiter');

  await expectSqlState(() => client.query(
    `INSERT INTO invitations(organization_id, email, role, token_hash, invited_by_membership_id, expires_at)
     VALUES ($1, 'invite@example.invalid', 'viewer', $2, $3, now() + interval '7 days')`,
    [organizationA, Buffer.alloc(32, 1), memberB],
  ), '23503');

  const valid = await client.query(
    `INSERT INTO invitations(organization_id, email, role, token_hash, invited_by_membership_id, expires_at)
     VALUES ($1, 'valid@example.invalid', 'viewer', $2, $3, now() + interval '7 days') RETURNING id`,
    [organizationA, Buffer.alloc(32, 2), memberA],
  );
  assert.ok(valid.rows[0].id);
});

test('tenant-aware Application foreign keys reject a Candidate from another organization', async () => {
  const organizationA = await createOrganization('a');
  const organizationB = await createOrganization('b');
  const memberA = await createMembership(organizationA);
  const memberB = await createMembership(organizationB);
  await provisionOrganizationPipeline(client, organizationA);
  const stage = await client.query(
    `SELECT id FROM pipeline_stages WHERE organization_id = $1 AND stage_key = 'new'`,
    [organizationA],
  );
  const job = await client.query(
    `INSERT INTO jobs(organization_id, title, employment_type, workplace_type,
                      created_by_membership_id, updated_by_membership_id)
     VALUES ($1, 'Tenant A role', 'full_time', 'remote', $2, $2) RETURNING id`,
    [organizationA, memberA],
  );
  const candidate = await client.query(
    `INSERT INTO candidates(organization_id, full_name, created_by_membership_id, updated_by_membership_id)
     VALUES ($1, 'Tenant B candidate', $2, $2) RETURNING id`,
    [organizationB, memberB],
  );

  await expectSqlState(() => client.query(
    `INSERT INTO applications(organization_id, job_id, candidate_id, stage_id,
                             created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $4, $5, $5)`,
    [organizationA, job.rows[0].id, candidate.rows[0].id, stage.rows[0].id, memberA],
  ), '23503');
});

test('user email normalization and uniqueness are enforced', async () => {
  const email = `unique-${randomUUID()}@example.invalid`;
  await client.query(
    `INSERT INTO users(email, password_hash, display_name) VALUES ($1, 'hash', 'First')`,
    [email],
  );
  await expectSqlState(
    () => client.query(`INSERT INTO users(email, password_hash, display_name) VALUES ($1, 'hash', 'Duplicate')`, [email]),
    '23505',
  );
  await expectSqlState(
    () => client.query(`INSERT INTO users(email, password_hash, display_name) VALUES ($1, 'hash', 'Unnormalized')`, [` ${email.toUpperCase()} `]),
    '23514',
  );
});

test('organization slug uniqueness is enforced', async () => {
  const organizationId = await createOrganization();
  const existing = await client.query('SELECT slug FROM organizations WHERE id = $1', [organizationId]);
  await expectSqlState(
    () => client.query('INSERT INTO organizations(name, slug) VALUES ($1, $2)', ['Duplicate slug', existing.rows[0].slug]),
    '23505',
  );
});

test('invitation token and pending organization/email uniqueness are enforced', async () => {
  const organizationId = await createOrganization();
  const membershipId = await createMembership(organizationId);
  const token = Buffer.alloc(32, 3);
  await client.query(
    `INSERT INTO invitations(organization_id, email, role, token_hash, invited_by_membership_id, expires_at)
     VALUES ($1, 'one@example.invalid', 'viewer', $2, $3, now() + interval '7 days')`,
    [organizationId, token, membershipId],
  );
  await expectSqlState(() => client.query(
    `INSERT INTO invitations(organization_id, email, role, token_hash, invited_by_membership_id, expires_at)
     VALUES ($1, 'two@example.invalid', 'viewer', $2, $3, now() + interval '7 days')`,
    [organizationId, token, membershipId],
  ), '23505');
  await expectSqlState(() => client.query(
    `INSERT INTO invitations(organization_id, email, role, token_hash, invited_by_membership_id, expires_at)
     VALUES ($1, 'one@example.invalid', 'viewer', $2, $3, now() + interval '7 days')`,
    [organizationId, Buffer.alloc(32, 4), membershipId],
  ), '23505');
});

test('PostgreSQL allows at most one active Owner in an organization', async () => {
  const organizationId = await createOrganization();
  await createMembership(organizationId, 'owner');
  await expectSqlState(() => createMembership(organizationId, 'owner'), '23505');
});

test('organization slug is immutable at the database boundary', async () => {
  const organizationId = await createOrganization();
  await expectSqlState(
    () => client.query('UPDATE organizations SET slug = $2 WHERE id = $1', [organizationId, `changed-${randomUUID()}`]),
    '55000',
  );
});

test('interview rejects an invalid schedule and duplicate active coordinators', async () => {
  const organizationId = await createOrganization();
  const coordinatorA = await createMembership(organizationId);
  const coordinatorB = await createMembership(organizationId, 'interviewer');
  const { applicationId } = await createApplication(organizationId, coordinatorA);
  await expectSqlState(() => client.query(
    `INSERT INTO interviews(organization_id, application_id, interview_type, scheduled_start,
                            scheduled_end, timezone, created_by_membership_id)
     VALUES ($1, $2, 'phone', now() + interval '2 days', now() + interval '1 day',
             'Asia/Ho_Chi_Minh', $3)`,
    [organizationId, applicationId, coordinatorA],
  ), '23514');
  const interview = await client.query(
    `INSERT INTO interviews(organization_id, application_id, interview_type, scheduled_start,
                            scheduled_end, timezone, created_by_membership_id)
     VALUES ($1, $2, 'phone', now() + interval '1 day', now() + interval '2 days',
             'Asia/Ho_Chi_Minh', $3) RETURNING id`,
    [organizationId, applicationId, coordinatorA],
  );
  await client.query(
    `INSERT INTO interview_participants(organization_id, interview_id, membership_id,
                                       participant_role, assigned_by_membership_id)
     VALUES ($1, $2, $3, 'coordinator', $3)`,
    [organizationId, interview.rows[0].id, coordinatorA],
  );
  await expectSqlState(() => client.query(
    `INSERT INTO interview_participants(organization_id, interview_id, membership_id,
                                       participant_role, assigned_by_membership_id)
     VALUES ($1, $2, $3, 'coordinator', $4)`,
    [organizationId, interview.rows[0].id, coordinatorB, coordinatorA],
  ), '23505');
});

test('active Job assignments and Applications are unique', async () => {
  const organizationId = await createOrganization();
  const membershipId = await createMembership(organizationId);
  const { stageId, jobId, candidateId } = await createApplication(organizationId, membershipId);
  await client.query(
    `INSERT INTO job_assignments(organization_id, job_id, membership_id, assigned_by_membership_id)
     VALUES ($1, $2, $3, $3)`,
    [organizationId, jobId, membershipId],
  );
  await expectSqlState(() => client.query(
    `INSERT INTO job_assignments(organization_id, job_id, membership_id, assigned_by_membership_id)
     VALUES ($1, $2, $3, $3)`,
    [organizationId, jobId, membershipId],
  ), '23505');
  await expectSqlState(() => client.query(
    `INSERT INTO applications(organization_id, job_id, candidate_id, stage_id,
                             created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $4, $5, $5)`,
    [organizationId, jobId, candidateId, stageId, membershipId],
  ), '23505');
});

test('provider event and idempotency identities are unique, and the seeded plan catalog is the approved one', async () => {
  await client.query(
    `INSERT INTO payment_provider_events(provider, provider_event_id, event_type, payload)
     VALUES ('momo', $1, 'payment.success', '{}'::jsonb)`,
    ['event-' + randomUUID()],
  );
  const eventId = 'duplicate-' + randomUUID();
  await client.query(
    `INSERT INTO payment_provider_events(provider, provider_event_id, event_type, payload)
     VALUES ('vnpay', $1, 'payment.success', '{}'::jsonb)`,
    [eventId],
  );
  await expectSqlState(() => client.query(
    `INSERT INTO payment_provider_events(provider, provider_event_id, event_type, payload)
     VALUES ('vnpay', $1, 'payment.success', '{}'::jsonb)`,
    [eventId],
  ), '23505');

  const idempotency = ['test-scope', 'create-job', 'key-' + randomUUID()];
  await client.query(
    `INSERT INTO idempotency_records(scope_key, operation, idempotency_key, request_hash, expires_at)
     VALUES ($1, $2, $3, $4, now() + interval '1 day')`,
    [...idempotency, Buffer.alloc(32, 5)],
  );
  await expectSqlState(() => client.query(
    `INSERT INTO idempotency_records(scope_key, operation, idempotency_key, request_hash, expires_at)
     VALUES ($1, $2, $3, $4, now() + interval '1 day')`,
    [...idempotency, Buffer.alloc(32, 5)],
  ), '23505');

  // Seed 003: the approved V1 catalog (G-1 to G-6, 2026-12-10), three entitlements per plan.
  const plans = await client.query(
    `SELECT p.code, p.billing_interval, p.price_amount::int AS price_amount, p.tier_rank, p.is_active,
            jsonb_object_agg(e.entitlement_key, e.entitlement_value ORDER BY e.entitlement_key) AS entitlements
     FROM plans p JOIN plan_entitlements e ON e.plan_id = p.id
     GROUP BY p.id ORDER BY p.tier_rank, p.billing_interval`,
  );
  const limits = {
    starter: { members: 5, jobs: 3, storage: 2048 },
    growth: { members: 20, jobs: 15, storage: 10240 },
    business: { members: 60, jobs: null, storage: 51200 },
  };
  const monthly = { starter: 490000, growth: 1490000, business: 3490000 };
  const expected = Object.entries(limits).flatMap(([tier, limit], index) =>
    ['monthly', 'yearly'].map((interval) => ({
      code: `${tier}-${interval}`,
      billing_interval: interval,
      price_amount: interval === 'monthly' ? monthly[tier] : monthly[tier] * 10,
      tier_rank: (index + 1) * 10,
      is_active: true,
      entitlements: {
        'candidate_files.storage_mb': { max: limit.storage },
        'jobs.open.max': { max: limit.jobs },
        'members.max': { max: limit.members },
      },
    })),
  );
  assert.deepEqual(plans.rows, expected);
});

// application.restore is no longer reserved: granted to Owner, Admin, Recruiter since T5-19b (checked in the matrix test).
test('global permission seed includes interview.complete and excludes reserved delete grants', async () => {
  const permission = await client.query(
    `SELECT count(*)::int AS count FROM permissions WHERE permission_key = 'interview.complete'`,
  );
  assert.equal(permission.rows[0].count, 1);
  const reserved = await client.query(
    `SELECT count(*)::int AS count FROM role_permissions rp
     JOIN permissions p USING (permission_key)
     WHERE p.permission_key IN ('job.delete', 'candidate.delete', 'application.delete')`,
  );
  assert.equal(reserved.rows[0].count, 0);
});

test('application stage history rejects updates and deletes', async () => {
  const organizationId = await createOrganization();
  const membershipId = await createMembership(organizationId);
  const { stageId, applicationId } = await createApplication(organizationId, membershipId);
  const history = await client.query(
    `INSERT INTO application_stage_history(organization_id, application_id, to_stage_id, changed_by_membership_id)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [organizationId, applicationId, stageId, membershipId],
  );
  const historyId = history.rows[0].id;
  await expectSqlState(
    () => client.query('UPDATE application_stage_history SET reason = $2 WHERE id = $1', [historyId, 'tamper']),
    '55000',
  );
  await expectSqlState(() => client.query('DELETE FROM application_stage_history WHERE id = $1', [historyId]), '55000');
});

test('audit log rejects updates and deletes', async () => {
  const organizationId = await createOrganization();
  const row = await client.query(
    `INSERT INTO audit_logs(organization_id, actor_type, action)
     VALUES ($1, 'system', 'test.event') RETURNING id`,
    [organizationId],
  );
  const id = row.rows[0].id;
  await expectSqlState(() => client.query('UPDATE audit_logs SET action = $2 WHERE id = $1', [id, 'tamper']), '55000');
  await expectSqlState(() => client.query('DELETE FROM audit_logs WHERE id = $1', [id]), '55000');
});

test('submitted interview feedback rejects updates and deletes', async () => {
  const organizationId = await createOrganization();
  const membershipId = await createMembership(organizationId);
  const { applicationId } = await createApplication(organizationId, membershipId);
  const interview = await client.query(
    `INSERT INTO interviews(organization_id, application_id, interview_type, scheduled_start,
                            scheduled_end, timezone, created_by_membership_id)
     VALUES ($1, $2, 'phone', now() + interval '1 day', now() + interval '2 days',
             'Asia/Ho_Chi_Minh', $3) RETURNING id`,
    [organizationId, applicationId, membershipId],
  );
  const participant = await client.query(
    `INSERT INTO interview_participants(organization_id, interview_id, membership_id,
                                       participant_role, assigned_by_membership_id)
     VALUES ($1, $2, $3, 'interviewer', $3) RETURNING id`,
    [organizationId, interview.rows[0].id, membershipId],
  );
  const feedback = await client.query(
    `INSERT INTO interview_feedback(organization_id, interview_participant_id, recommendation,
                                   status, submitted_at)
     VALUES ($1, $2, 'yes', 'submitted', now()) RETURNING id`,
    [organizationId, participant.rows[0].id],
  );
  const id = feedback.rows[0].id;
  await expectSqlState(() => client.query('UPDATE interview_feedback SET notes = $2 WHERE id = $1', [id, 'tamper']), '55000');
  await expectSqlState(() => client.query('DELETE FROM interview_feedback WHERE id = $1', [id]), '55000');
});

// Migration 006 -------------------------------------------------------------

const INSERT_GRANT = `INSERT INTO billing_access_grants(organization_id, membership_id, granted_by_membership_id)
  VALUES ($1, $2, $3)`;

test('billing access allows one active grant per member and keeps revoked grants', async () => {
  const organizationId = await createOrganization();
  const owner = await createMembership(organizationId);
  const admin = await createMembership(organizationId, 'admin');
  const grantId = await insertId(INSERT_GRANT, [organizationId, admin, owner]);

  await expectRejected(INSERT_GRANT, [organizationId, admin, owner], '23505', 'uq_billing_access_active');
  await expectRejected(INSERT_GRANT, [organizationId, owner, owner], '23514', 'ck_billing_access_not_self');

  await client.query(
    'UPDATE billing_access_grants SET revoked_at = now(), revoked_by_membership_id = $2 WHERE id = $1',
    [grantId, owner],
  );
  await insertId(INSERT_GRANT, [organizationId, admin, owner]);
  const grants = await client.query(
    'SELECT count(*)::int AS count FROM billing_access_grants WHERE membership_id = $1',
    [admin],
  );
  assert.equal(grants.rows[0].count, 2);
});

test('billing access rejects a member, granter or revoker from another organization', async () => {
  const organizationId = await createOrganization('a');
  const owner = await createMembership(organizationId);
  const admin = await createMembership(organizationId, 'admin');
  const outsider = await createMembership(await createOrganization('b'));

  await expectRejected(INSERT_GRANT, [organizationId, outsider, owner], '23503', 'fk_billing_access_member');
  await expectRejected(INSERT_GRANT, [organizationId, admin, outsider], '23503', 'fk_billing_access_granter');
  const grantId = await insertId(INSERT_GRANT, [organizationId, admin, owner]);
  await expectRejected(
    'UPDATE billing_access_grants SET revoked_at = now(), revoked_by_membership_id = $2 WHERE id = $1',
    [grantId, outsider], '23503', 'fk_billing_access_revoker',
  );
});

test('an organization has one open suspension, always with a message', async () => {
  const insert = `INSERT INTO organization_suspensions(organization_id, reason_code, owner_message)
    VALUES ($1, 'policy_violation', $2)`;
  const organizationId = await createOrganization();
  await expectRejected(insert, [organizationId, '  '], '23514', 'ck_org_suspensions_message');
  const suspensionId = await insertId(insert, [organizationId, 'First']);
  await expectRejected(insert, [organizationId, 'Second'], '23505', 'uq_org_suspensions_active');
  await client.query('UPDATE organization_suspensions SET lifted_at = now() WHERE id = $1', [suspensionId]);
  await insertId(insert, [organizationId, 'Second']);
});

test('the first overdue grace is given once per organization, also for a later subscription', async () => {
  const insert = `INSERT INTO overdue_extensions(organization_id, subscription_id, starts_at, ends_at)
    VALUES ($1, $2, now(), now() + interval '3 days')`;
  const organizationId = await createOrganization();
  const planId = await createPlan(1);
  const first = await createSubscription(organizationId, planId, 'expired');
  const second = await createSubscription(organizationId, planId);
  await insertId(insert, [organizationId, first]);
  await expectRejected(insert, [organizationId, second], '23505', 'uq_overdue_extensions_org');
});

// Migration 007 -------------------------------------------------------------

test('an application status always matches the type of its stage', async () => {
  const organizationId = await createOrganization();
  const { applicationId } = await createApplication(organizationId, await createMembership(organizationId));
  const stages = await client.query(
    'SELECT stage_key, id FROM pipeline_stages WHERE organization_id = $1',
    [organizationId],
  );
  const stage = Object.fromEntries(stages.rows.map((row) => [row.stage_key, row.id]));
  const move = 'UPDATE applications SET stage_id = $2, status = $3 WHERE id = $1';

  await expectRejected(move, [applicationId, stage.offer, 'rejected'], '23503', 'fk_applications_stage_status');
  await expectRejected(move, [applicationId, stage.hired, 'active'], '23503', 'fk_applications_stage_status');
  await client.query(move, [applicationId, stage.screening, 'active']);
  await client.query(move, [applicationId, stage.hired, 'hired']);
});

test('final and default stages stay unique and enabled', async () => {
  const organizationId = await createOrganization();
  await provisionOrganizationPipeline(client, organizationId);
  const disable = 'UPDATE pipeline_stages SET is_active = FALSE WHERE organization_id = $1 AND stage_key = $2';

  await expectRejected(disable, [organizationId, 'hired'], '23514', 'ck_pipeline_stages_terminal_enabled');
  await expectRejected(disable, [organizationId, 'new'], '23514', 'ck_pipeline_stages_default');
  await expectRejected(
    `INSERT INTO pipeline_stages(organization_id, stage_key, name, position, stage_type)
     VALUES ($1, 'rejected_2', 'Rejected 2', 99, 'rejected')`,
    [organizationId], '23505', 'uq_pipeline_stages_terminal',
  );
  assert.equal((await client.query(disable, [organizationId, 'offer'])).rowCount, 1);
});

test('a subscription has one unpaid invoice and invoice amounts add up', async () => {
  const organizationId = await createOrganization();
  const subscriptionId = await createSubscription(organizationId, await createPlan(1));
  const params = (options) => invoiceParams(organizationId, subscriptionId, options);
  const period = ['2027-01-01T00:00:00Z', '2027-02-01T00:00:00Z'];

  await expectRejected(INSERT_INVOICE, params({ purpose: 'renewal' }), '23514', 'ck_invoices_renewal_period');
  await expectRejected(INSERT_INVOICE, params({ purpose: 'renewal', period, credit: 10 }), '23514', 'ck_invoices_credit');
  await expectRejected(INSERT_INVOICE, params({ purpose: 'upgrade', credit: 101 }), '23514', 'ck_invoices_amounts');

  await insertId(INSERT_INVOICE, params({ purpose: 'upgrade', credit: 40, status: 'void' }));
  await insertId(INSERT_INVOICE, params({ purpose: 'upgrade', credit: 40 }));
  await expectRejected(INSERT_INVOICE, params({ purpose: 'renewal', period }), '23505', 'uq_invoices_one_unpaid');
});

test('a subscription has one pending change of a consistent kind', async () => {
  const organizationId = await createOrganization();
  const owner = await createMembership(organizationId);
  const [low, high] = [await createPlan(1), await createPlan(2)];
  const subscriptionId = await createSubscription(organizationId, low);
  const invoiceId = await insertId(INSERT_INVOICE, invoiceParams(organizationId, subscriptionId, { purpose: 'upgrade' }));
  const insert = `INSERT INTO subscription_changes(organization_id, subscription_id, change_type, from_plan_id,
      target_plan_id, invoice_id, effective_at, requested_by_membership_id)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`;
  const params = (type, target, invoice, effectiveAt) =>
    [organizationId, subscriptionId, type, low, target, invoice, effectiveAt, owner];
  const later = '2027-02-01T00:00:00Z';

  await expectRejected(insert, params('upgrade', high, null, null), '23514', 'ck_subscription_changes_timing');
  await expectRejected(insert, params('cancellation', high, null, later), '23514', 'ck_subscription_changes_target');
  await expectRejected(insert, params('interval_change', low, null, later), '23514', 'ck_subscription_changes_target');

  const upgradeId = await insertId(insert, params('upgrade', high, invoiceId, null));
  await expectRejected(insert, params('cancellation', null, null, later), '23505', 'uq_subscription_changes_pending');
  await client.query("UPDATE subscription_changes SET status = 'cancelled', resolved_at = now() WHERE id = $1", [upgradeId]);
  await insertId(insert, params('cancellation', null, null, later));
});

test('a trial needs an end date and counts as the current subscription', async () => {
  const organizationId = await createOrganization();
  const planId = await createPlan(1);
  await expectRejected(
    "INSERT INTO subscriptions(organization_id, plan_id, status) VALUES ($1, $2, 'trialing')",
    [organizationId, planId], '23514', 'ck_subscriptions_trial_period',
  );
  await createSubscription(organizationId, planId, 'trialing');
  await expectRejected(
    'INSERT INTO subscriptions(organization_id, plan_id) VALUES ($1, $2)',
    [organizationId, planId], '23505', 'uq_subscriptions_one_current_per_org',
  );
});

test('a user has one usable link per purpose', async () => {
  const userId = await insertId(
    "INSERT INTO users(email, password_hash, display_name) VALUES ($1, '$test-only-hash', 'Token User')",
    [`token-${randomUUID()}@example.invalid`],
  );
  const insert = `INSERT INTO user_tokens(user_id, purpose, token_hash, expires_at)
    VALUES ($1, $2, $3, now() + interval '1 hour')`;
  const tokenId = await insertId(insert, [userId, 'password_reset', Buffer.alloc(32, 11)]);
  await insertId(insert, [userId, 'email_verification', Buffer.alloc(32, 12)]);
  await expectRejected(insert, [userId, 'password_reset', Buffer.alloc(32, 13)], '23505', 'uq_user_tokens_active');
  await expectRejected(insert, [userId, 'other', Buffer.alloc(32, 14)], '23514', 'ck_user_tokens_purpose');
  await client.query('UPDATE user_tokens SET used_at = now() WHERE id = $1', [tokenId]);
  await insertId(insert, [userId, 'password_reset', Buffer.alloc(32, 13)]);
});

test('candidates start at version 1', async () => {
  const organizationId = await createOrganization();
  const { candidateId } = await createApplication(organizationId, await createMembership(organizationId));
  const candidate = await client.query('SELECT version FROM candidates WHERE id = $1', [candidateId]);
  assert.equal(candidate.rows[0].version, 1);
  await expectRejected('UPDATE candidates SET version = 0 WHERE id = $1', [candidateId], '23514', 'ck_candidates_version');
});

test('role ranks are Owner 30, Admin 20 and 10 for the others', async () => {
  const roles = await client.query('SELECT role, rank FROM organization_roles');
  assert.deepEqual(Object.fromEntries(roles.rows.map((row) => [row.role, row.rank])), {
    owner: 30, admin: 20, recruiter: 10, hiring_manager: 10, interviewer: 10, viewer: 10,
  });
});

test('the permission seed matches the approved matrix', async () => {
  const counts = await client.query(
    `SELECT (SELECT count(*)::int FROM permissions) AS permissions,
            (SELECT count(*)::int FROM role_permissions) AS mappings`,
  );
  assert.deepEqual(counts.rows[0], { permissions: 39, mappings: 141 });

  const rolesWith = async (key) => (await client.query(
    'SELECT role FROM role_permissions WHERE permission_key = $1 ORDER BY role',
    [key],
  )).rows.map((row) => row.role);
  const everyRole = ['admin', 'hiring_manager', 'interviewer', 'owner', 'recruiter', 'viewer'];

  assert.deepEqual(await rolesWith('subscription.manage'), ['owner']);
  assert.deepEqual(await rolesWith('payment.manage'), ['owner']);
  assert.deepEqual(await rolesWith('pipeline.manage'), ['admin', 'owner']);
  assert.deepEqual(await rolesWith('job.reopen'), ['admin', 'owner', 'recruiter']);
  assert.deepEqual(await rolesWith('application.restore'), ['admin', 'owner', 'recruiter']);
  assert.deepEqual(await rolesWith('candidate.notes.view'), ['admin', 'hiring_manager', 'owner', 'recruiter']);
  for (const action of ['create', 'update_draft', 'submit']) {
    assert.deepEqual(await rolesWith(`interview_feedback.${action}`), everyRole);
  }
});
