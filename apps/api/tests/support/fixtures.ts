// Test data written directly as recruitflow_migrator (WF-08). Every name is unique per call, so tests never share rows.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { hashPassword } from '../../src/modules/auth/index.js';
import type { Role } from '../../src/modules/organizations/index.js';
import { context } from './context.js';

export const PASSWORD = 'Test-pass-1';
let passwordHash: Promise<string> | undefined;

function db() {
  return context().db;
}

export function unique(label: string): string {
  return `${label}-${randomUUID().replaceAll('-', '').slice(0, 10)}`;
}

export function sha256(token: string): Buffer {
  return createHash('sha256').update(token).digest();
}

export function newToken(): string {
  return randomBytes(32).toString('base64url');
}

export async function createUser(options: { email?: string; status?: 'active' | 'suspended' } = {}): Promise<{ id: string; email: string }> {
  passwordHash ??= hashPassword(PASSWORD);
  const email = options.email ?? `${unique('user')}@example.test`;
  const result = await db().query<{ id: string }>(
    'INSERT INTO users (email, password_hash, display_name, status) VALUES ($1, $2, $3, $4) RETURNING id',
    [email, await passwordHash, `Test ${email}`, options.status ?? 'active'],
  );
  return { id: result.rows[0]!.id, email };
}

export interface SessionTimes {
  /** SQL interval expressions relative to now(), for example '-9 hours'. */
  created?: string;
  lastSeen?: string;
  idleExpires?: string;
  absoluteExpires?: string;
  revoked?: boolean;
}

/** A session row with a known token; times are SQL intervals from now() so the CHECK rules of user_sessions hold. */
export async function createSession(userId: string, times: SessionTimes = {}): Promise<{ id: string; token: string }> {
  const token = newToken();
  const result = await db().query<{ id: string }>(
    `INSERT INTO user_sessions (user_id, token_hash, created_at, last_seen_at, idle_expires_at, absolute_expires_at, revoked_at)
     VALUES ($1, $2, now() + $3::interval, now() + $4::interval, now() + $5::interval, now() + $6::interval,
             CASE WHEN $7::boolean THEN now() END)
     RETURNING id`,
    [userId, sha256(token), times.created ?? '0', times.lastSeen ?? times.created ?? '0',
      times.idleExpires ?? '8 hours', times.absoluteExpires ?? '7 days', times.revoked ?? false],
  );
  return { id: result.rows[0]!.id, token };
}

export async function createOrganization(options: { status?: 'active' | 'suspended' | 'terminated'; trial?: boolean } = {}): Promise<{ id: string; slug: string }> {
  const slug = unique('org');
  const result = await db().query<{ id: string }>(
    'INSERT INTO organizations (name, slug, status) VALUES ($1, $2, $3) RETURNING id',
    [`Org ${slug}`, slug, options.status ?? 'active'],
  );
  const id = result.rows[0]!.id;
  if (options.status === 'suspended') {
    await db().query(
      `INSERT INTO organization_suspensions (organization_id, reason_code, owner_message) VALUES ($1, 'policy_violation', 'Test suspension')`,
      [id],
    );
  }
  if (options.trial ?? true) await addSubscription(id, { status: 'trialing', periodStart: '-1 day', periodEnd: '13 days' });
  return { id, slug };
}

export async function addMember(organizationId: string, userId: string, role: Role, status: 'active' | 'suspended' | 'removed' = 'active'): Promise<string> {
  const result = await db().query<{ id: string }>(
    `INSERT INTO organization_memberships (organization_id, user_id, role, status, removed_at)
     VALUES ($1, $2, $3, $4::text, CASE WHEN $4::text = 'removed' THEN now() END) RETURNING id`,
    [organizationId, userId, role, status],
  );
  return result.rows[0]!.id;
}

/** A signed-in member of a new organization: the usual starting point of a test. */
export async function memberWithSession(role: Role, organization?: { id: string; slug: string }) {
  const org = organization ?? (await createOrganization());
  const user = await createUser();
  const membershipId = await addMember(org.id, user.id, role);
  const { token } = await createSession(user.id);
  return { org, user, membershipId, token };
}

export interface SubscriptionSpec {
  status: 'trialing' | 'pending_payment' | 'active' | 'past_due' | 'grace' | 'expired' | 'cancelled';
  /** SQL intervals from now(); omit periodEnd for a subscription without a period. */
  periodStart?: string;
  periodEnd?: string;
  graceEnds?: string;
}

export async function addSubscription(organizationId: string, spec: SubscriptionSpec): Promise<string> {
  const result = await db().query<{ id: string }>(
    `INSERT INTO subscriptions (organization_id, plan_id, status, current_period_start, current_period_end, grace_ends_at)
     SELECT $1, p.id, $2::text, now() + $3::interval, now() + $4::interval, now() + $5::interval
     FROM plans p WHERE p.code = 'starter-monthly'
     RETURNING id`,
    [organizationId, spec.status, spec.periodStart ?? (spec.periodEnd ? '-30 days' : null), spec.periodEnd ?? null, spec.graceEnds ?? null],
  );
  if (!result.rows[0]) throw new Error('Plan starter-monthly is missing: the seed did not run.');
  return result.rows[0].id;
}

export async function markGraceUsed(organizationId: string, subscriptionId: string): Promise<void> {
  await db().query(
    `INSERT INTO overdue_extensions (organization_id, subscription_id, starts_at, ends_at)
     VALUES ($1, $2, now() - interval '60 days', now() - interval '57 days')`,
    [organizationId, subscriptionId],
  );
}

export async function addDueCancellation(organizationId: string, subscriptionId: string, requestedBy: string): Promise<void> {
  await db().query(
    `INSERT INTO subscription_changes (organization_id, subscription_id, change_type, from_plan_id, effective_at, requested_by_membership_id, requested_at)
     SELECT $1, $2, 'cancellation', s.plan_id, now() - interval '1 hour', $3, now() - interval '2 days'
     FROM subscriptions s WHERE s.id = $2`,
    [organizationId, subscriptionId, requestedBy],
  );
}

export async function auditCount(organizationId: string, action?: string): Promise<number> {
  const result = await db().query<{ count: number }>(
    'SELECT count(*)::int AS count FROM audit_logs WHERE organization_id = $1 AND ($2::text IS NULL OR action = $2)',
    [organizationId, action ?? null],
  );
  return result.rows[0]!.count;
}

export async function sessionRow(sessionIdOrToken: { id?: string; token?: string }) {
  const result = await db().query<{ id: string; last_seen_at: Date; idle_expires_at: Date; absolute_expires_at: Date; revoked_at: Date | null; now: Date }>(
    `SELECT id, last_seen_at, idle_expires_at, absolute_expires_at, revoked_at, now() AS now FROM user_sessions
     WHERE ($1::uuid IS NULL OR id = $1) AND ($2::bytea IS NULL OR token_hash = $2)`,
    [sessionIdOrToken.id ?? null, sessionIdOrToken.token ? sha256(sessionIdOrToken.token) : null],
  );
  return result.rows[0];
}

/** The invitation token of the newest email sent to `email` by the development mailer (T4-1). */
export async function invitationTokenFor(email: string): Promise<string> {
  const { readdir, readFile } = await import('node:fs/promises');
  const path = await import('node:path');
  const files = (await readdir(context().mailDir)).filter((f) => f.endsWith('.txt')).sort().reverse();
  for (const file of files) {
    const text = await readFile(path.join(context().mailDir, file), 'utf8');
    if (text.split('\n', 1)[0] === `To: ${email}`) {
      const match = text.match(/#token=([A-Za-z0-9_-]{43})/);
      if (match) return match[1]!;
    }
  }
  throw new Error(`No invitation email for ${email}`);
}

/** Members of a role in a new organization with a trial, each signed in. */
export async function invitationFixture(memberLimit?: number) {
  const owner = await memberWithSession('owner');
  if (memberLimit !== undefined) {
    // A snapshot with the wanted limit on the trial subscription created by createOrganization.
    await context().db.query(
      `INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
       SELECT organization_id, id, 'members.max', jsonb_build_object('max', $2::int), 'starter-monthly'
       FROM subscriptions WHERE organization_id = $1`,
      [owner.org.id, memberLimit],
    );
  }
  return owner;
}

// ---- T5: jobs and pipeline stages -------------------------------------------------------------------------------

/** The seven default stages of OR-01 (seed 002), which createOrganization does not add. */
export async function addDefaultStages(organizationId: string): Promise<Record<string, string>> {
  const result = await db().query<{ stage_key: string; id: string }>(
    `INSERT INTO pipeline_stages (organization_id, stage_key, name, position, stage_type, is_default, is_active)
     VALUES ($1, 'new', 'New', 10, 'active', TRUE, TRUE), ($1, 'screening', 'Screening', 20, 'active', FALSE, TRUE),
            ($1, 'interview', 'Interview', 30, 'active', FALSE, TRUE), ($1, 'offer', 'Offer', 40, 'active', FALSE, TRUE),
            ($1, 'hired', 'Hired', 50, 'hired', FALSE, TRUE), ($1, 'rejected', 'Rejected', 60, 'rejected', FALSE, TRUE),
            ($1, 'withdrawn', 'Withdrawn', 70, 'withdrawn', FALSE, TRUE)
     RETURNING stage_key, id`,
    [organizationId],
  );
  return Object.fromEntries(result.rows.map((r) => [r.stage_key, r.id]));
}

/** A signed-in member of a new organization that has its default stages. */
export async function recruitmentFixture(role: Role = 'owner') {
  const member = await memberWithSession(role);
  const stages = await addDefaultStages(member.org.id);
  return { ...member, stages };
}

/** `jobs.open.max` on the trial subscription made by createOrganization; null means no limit. */
export async function setOpenJobLimit(organizationId: string, limit: number | null): Promise<void> {
  await db().query(
    `INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
     SELECT organization_id, id, 'jobs.open.max', jsonb_build_object('max', $2::int), 'starter-monthly'
     FROM subscriptions WHERE organization_id = $1`,
    [organizationId, limit],
  );
}

export async function createJobRow(
  organizationId: string, membershipId: string,
  options: { title?: string; status?: 'draft' | 'open' | 'paused' | 'closed' | 'cancelled'; opened?: boolean; createdAgo?: string } = {},
): Promise<string> {
  const status = options.status ?? 'open';
  const result = await db().query<{ id: string }>(
    `INSERT INTO jobs (organization_id, title, employment_type, workplace_type, headcount, status, opened_at, closed_at,
                       cancelled_at, created_by_membership_id, updated_by_membership_id, created_at)
     VALUES ($1, $2, 'full_time', 'onsite', 1, $3::text, CASE WHEN $4::boolean THEN now() END,
             CASE WHEN $3::text = 'closed' THEN now() END, CASE WHEN $3::text = 'cancelled' THEN now() END, $5, $5,
             now() - $6::interval)
     RETURNING id`,
    // Jobs are listed newest first; tests that check the order give each job its own creation time.
    [organizationId, options.title ?? unique('Job'), status, options.opened ?? status !== 'draft', membershipId, options.createdAgo ?? '0'],
  );
  return result.rows[0]!.id;
}

export async function assignJob(organizationId: string, jobId: string, membershipId: string, assignedBy: string): Promise<void> {
  await db().query(
    'INSERT INTO job_assignments (organization_id, job_id, membership_id, assigned_by_membership_id) VALUES ($1, $2, $3, $4)',
    [organizationId, jobId, membershipId, assignedBy],
  );
}

/** A candidate and an application in the given stage, with its first history row, as AP-02 would write them (T7). */
export async function createApplication(
  organizationId: string, jobId: string, stageId: string, membershipId: string,
  status: 'active' | 'hired' | 'rejected' | 'withdrawn' = 'active',
): Promise<string> {
  const candidate = await db().query<{ id: string }>(
    `INSERT INTO candidates (organization_id, full_name, created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $3) RETURNING id`,
    [organizationId, unique('Candidate'), membershipId],
  );
  const application = await db().query<{ id: string }>(
    `INSERT INTO applications (organization_id, job_id, candidate_id, stage_id, status, created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6) RETURNING id`,
    [organizationId, jobId, candidate.rows[0]!.id, stageId, status, membershipId],
  );
  const id = application.rows[0]!.id;
  await db().query(
    `INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id)
     VALUES ($1, $2, NULL, $3, $4)`,
    [organizationId, id, stageId, membershipId],
  );
  return id;
}

/** An interview of the application with the member as active participant (for the Interviewer scope, READ-03). */
export async function addInterviewParticipant(organizationId: string, applicationId: string, membershipId: string, createdBy: string): Promise<void> {
  const interview = await db().query<{ id: string }>(
    `INSERT INTO interviews (organization_id, application_id, interview_type, scheduled_start, scheduled_end, timezone, created_by_membership_id)
     VALUES ($1, $2, 'phone', now() + interval '1 day', now() + interval '1 day 1 hour', 'Asia/Ho_Chi_Minh', $3) RETURNING id`,
    [organizationId, applicationId, createdBy],
  );
  await db().query(
    `INSERT INTO interview_participants (organization_id, interview_id, membership_id, participant_role, assigned_by_membership_id)
     VALUES ($1, $2, $3, 'interviewer', $4)`,
    [organizationId, interview.rows[0]!.id, membershipId, createdBy],
  );
}

// ---- T6: candidates and files -----------------------------------------------------------------------------------

export async function createCandidateRow(
  organizationId: string, membershipId: string,
  options: { fullName?: string; email?: string | null; notes?: string | null; status?: 'active' | 'archived'; createdAgo?: string } = {},
): Promise<string> {
  const status = options.status ?? 'active';
  const result = await db().query<{ id: string }>(
    `INSERT INTO candidates (organization_id, full_name, email, notes, status, archived_at, created_by_membership_id,
                             updated_by_membership_id, created_at)
     VALUES ($1, $2, $3, $4, $5::text, CASE WHEN $5::text = 'archived' THEN now() END, $6, $6, now() - $7::interval)
     RETURNING id`,
    [organizationId, options.fullName ?? unique('Candidate'), options.email ?? null, options.notes ?? null, status, membershipId,
      options.createdAgo ?? '0'],
  );
  return result.rows[0]!.id;
}

/** An application of an existing candidate, with its first history row, as AP-02 would write them (T7). */
export async function applyCandidate(
  organizationId: string, jobId: string, candidateId: string, stageId: string, membershipId: string,
  status: 'active' | 'hired' | 'rejected' | 'withdrawn' = 'active',
): Promise<string> {
  const application = await db().query<{ id: string }>(
    `INSERT INTO applications (organization_id, job_id, candidate_id, stage_id, status, created_by_membership_id, updated_by_membership_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6) RETURNING id`,
    [organizationId, jobId, candidateId, stageId, status, membershipId],
  );
  const id = application.rows[0]!.id;
  await db().query(
    `INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id)
     VALUES ($1, $2, NULL, $3, $4)`,
    [organizationId, id, stageId, membershipId],
  );
  return id;
}

/** `candidate_files.storage_mb` on the trial subscription made by createOrganization; null means no limit. */
export async function setFileStorageLimit(organizationId: string, limitMb: number | null): Promise<void> {
  await db().query(
    `INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
     SELECT organization_id, id, 'candidate_files.storage_mb', jsonb_build_object('max', $2::int), 'starter-monthly'
     FROM subscriptions WHERE organization_id = $1`,
    [organizationId, limitMb],
  );
}

/** The smallest files the type check of T6-7 accepts: a PDF header, and a ZIP that names word/document.xml. */
export function samplePdf(extraBytes = 0): Buffer {
  return Buffer.concat([Buffer.from('%PDF-1.7\n% test file\n', 'latin1'), Buffer.alloc(extraBytes, 0x20), Buffer.from('\n%%EOF\n', 'latin1')]);
}

export function sampleDocx(): Buffer {
  return Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(26), Buffer.from('[Content_Types].xml word/document.xml', 'latin1')]);
}

/** A multipart body with one part named `file` (CF-01). */
export function fileForm(bytes: Buffer, fileName: string, partName = 'file', contentType = 'application/octet-stream'): FormData {
  const form = new FormData();
  form.append(partName, new Blob([bytes], { type: contentType }), fileName);
  return form;
}

// ---- T7: applications and dashboard ------------------------------------------------------------------------------

/** An interview of the application; `startsIn` is an SQL interval from now (negative for the past). */
export async function addInterview(
  organizationId: string, applicationId: string, createdBy: string,
  options: { startsIn?: string; status?: 'scheduled' | 'completed' | 'cancelled'; participants?: string[] } = {},
): Promise<string> {
  const status = options.status ?? 'scheduled';
  const interview = await db().query<{ id: string }>(
    `INSERT INTO interviews (organization_id, application_id, interview_type, status, scheduled_start, scheduled_end, timezone,
                             created_by_membership_id, completed_at, cancelled_at)
     VALUES ($1, $2, 'phone', $3::text, now() + $4::interval, now() + $4::interval + interval '1 hour', 'Asia/Ho_Chi_Minh', $5,
             CASE WHEN $3::text = 'completed' THEN now() END, CASE WHEN $3::text = 'cancelled' THEN now() END)
     RETURNING id`,
    [organizationId, applicationId, status, options.startsIn ?? '1 day', createdBy],
  );
  const id = interview.rows[0]!.id;
  for (const membershipId of options.participants ?? []) {
    await db().query(
      `INSERT INTO interview_participants (organization_id, interview_id, membership_id, participant_role, assigned_by_membership_id)
       VALUES ($1, $2, $3, 'interviewer', $4)`,
      [organizationId, id, membershipId, createdBy],
    );
  }
  return id;
}
