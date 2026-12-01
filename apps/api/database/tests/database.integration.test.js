import 'dotenv/config';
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

test('the public schema contains the approved 27 tables and expected integrity objects', async () => {
  const tables = await client.query(
    `SELECT count(*)::int AS count FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
  );
  assert.equal(tables.rows[0].count, 27);

  const constraints = await client.query(
    `SELECT contype, count(*)::int AS count FROM pg_constraint
     WHERE connamespace = 'public'::regnamespace GROUP BY contype`,
  );
  const counts = Object.fromEntries(constraints.rows.map((row) => [row.contype, row.count]));
  assert.equal(counts.f, 44);
  assert.equal(counts.c, 102);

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
  assert.equal(ledger.rows[0].count, 6);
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

test('provider event and idempotency identities are unique, and plan prices remain unset', async () => {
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

  const plans = await client.query('SELECT count(*)::int AS count FROM plans');
  assert.equal(plans.rows[0].count, 0);
});

test('global permission seed includes interview.complete and excludes reserved delete/restore grants', async () => {
  const permission = await client.query(
    `SELECT count(*)::int AS count FROM permissions WHERE permission_key = 'interview.complete'`,
  );
  assert.equal(permission.rows[0].count, 1);
  const reserved = await client.query(
    `SELECT count(*)::int AS count FROM role_permissions rp
     JOIN permissions p USING (permission_key)
     WHERE p.permission_key IN ('job.delete', 'candidate.delete', 'application.restore', 'application.delete')`,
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
