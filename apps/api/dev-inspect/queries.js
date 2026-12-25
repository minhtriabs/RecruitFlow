// Read-only queries of zone D. One entry per endpoint: GET /dev/<name>.
// Never select password_hash, token_hash or any token. Add the tables of each new task here (DI-5).
//
// Filters come from the query string and are always bound as parameters:
//   slug   organization slug, LIKE pattern; write * for the wildcard (t3-* for all T3 organizations)
//   email  user email, LIKE pattern, case-insensitive
//   action audit action, LIKE pattern
//   status status column of the main table, exact

/** @typedef {{ description: string, filters: string[], sql: string, order: string }} Query */

/** @type {Record<string, Query>} */
export const queries = {
  users: {
    description: 'Accounts (auth). No password hash.',
    filters: ['email', 'status'],
    sql: `SELECT u.id, u.email, u.display_name, u.status, u.email_verified_at, u.created_at, u.updated_at
          FROM users u
          WHERE ($email::text IS NULL OR u.email ILIKE $email) AND ($status::text IS NULL OR u.status = $status)`,
    order: 'u.created_at DESC',
  },

  sessions: {
    description: 'Sessions (auth). No token hash; "active" applies the same rules as the API.',
    filters: ['email'],
    sql: `SELECT s.id, u.email, s.created_at, s.last_seen_at, s.idle_expires_at, s.absolute_expires_at, s.revoked_at,
                 (s.revoked_at IS NULL AND s.idle_expires_at > now() AND s.absolute_expires_at > now() AND u.status = 'active') AS active
          FROM user_sessions s JOIN users u ON u.id = s.user_id
          WHERE ($email::text IS NULL OR u.email ILIKE $email)`,
    order: 's.created_at DESC',
  },

  organizations: {
    description: 'Organizations with their member count and current subscription.',
    filters: ['slug', 'status'],
    sql: `SELECT o.id, o.slug, o.name, o.timezone, o.status, o.created_at, o.updated_at,
                 (SELECT count(*) FROM organization_memberships m WHERE m.organization_id = o.id AND m.status = 'active')::int AS active_members,
                 (SELECT p.code || ' (' || s.status || ')' FROM subscriptions s JOIN plans p ON p.id = s.plan_id
                  WHERE s.organization_id = o.id AND s.status IN ('trialing','pending_payment','active','past_due','grace')) AS current_subscription
          FROM organizations o
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($status::text IS NULL OR o.status = $status)`,
    order: 'o.created_at DESC',
  },

  memberships: {
    description: 'Memberships: who belongs to which organization, with which role.',
    filters: ['slug', 'email', 'status'],
    sql: `SELECT m.id, o.slug, u.email, u.display_name, m.role, m.status, m.joined_at, m.removed_at
          FROM organization_memberships m
          JOIN organizations o ON o.id = m.organization_id
          JOIN users u ON u.id = m.user_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($email::text IS NULL OR u.email ILIKE $email)
            AND ($status::text IS NULL OR m.status = $status)`,
    order: 'o.slug, m.joined_at',
  },

  suspensions: {
    description: 'Organization suspensions, open and lifted.',
    filters: ['slug'],
    sql: `SELECT x.id, o.slug, o.status AS organization_status, x.reason_code, x.owner_message, x.suspended_at, x.lifted_at
          FROM organization_suspensions x JOIN organizations o ON o.id = x.organization_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug)`,
    order: 'x.suspended_at DESC',
  },

  invitations: {
    description: 'Invitations (T4). No token hash.',
    filters: ['slug', 'email', 'status'],
    sql: `SELECT i.id, o.slug, i.email, i.role, i.status, i.expires_at, i.accepted_at, i.declined_at, i.revoked_at, i.created_at
          FROM invitations i JOIN organizations o ON o.id = i.organization_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($email::text IS NULL OR i.email ILIKE $email)
            AND ($status::text IS NULL OR i.status = $status)`,
    order: 'i.created_at DESC',
  },

  'pipeline-stages': {
    description: 'Pipeline stages per organization.',
    filters: ['slug'],
    sql: `SELECT ps.id, o.slug, ps.stage_key, ps.name, ps.position, ps.stage_type, ps.is_default, ps.is_active
          FROM pipeline_stages ps JOIN organizations o ON o.id = ps.organization_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug)`,
    order: 'o.slug, ps.position',
  },

  'audit-logs': {
    description: 'Audit rows, newest first, with the actor email when the actor is a customer user.',
    filters: ['slug', 'email', 'action'],
    sql: `SELECT a.id, a.occurred_at, o.slug, a.actor_type, u.email AS actor_email, a.action, a.resource_type, a.resource_id,
                 a.metadata, a.correlation_id
          FROM audit_logs a
          LEFT JOIN organizations o ON o.id = a.organization_id
          LEFT JOIN users u ON a.actor_type = 'customer_user' AND u.id = a.actor_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($email::text IS NULL OR u.email ILIKE $email)
            AND ($action::text IS NULL OR a.action LIKE $action)`,
    order: 'a.occurred_at DESC',
  },

  plans: {
    description: 'Plan catalog with entitlements (seed 003).',
    filters: ['status'],
    sql: `SELECT p.id, p.code, p.name, p.billing_interval, p.price_amount::text AS price_amount, p.currency, p.tier_rank, p.is_active,
                 (SELECT jsonb_object_agg(e.entitlement_key, e.entitlement_value) FROM plan_entitlements e WHERE e.plan_id = p.id) AS entitlements
          FROM plans p
          WHERE ($status::text IS NULL OR p.is_active = ($status = 'active'))`,
    order: 'p.tier_rank, p.billing_interval',
  },

  subscriptions: {
    description: 'Subscriptions with their plan and entitlement snapshot.',
    filters: ['slug', 'status'],
    sql: `SELECT s.id, o.slug, p.code AS plan_code, s.status, s.current_period_start, s.current_period_end, s.grace_ends_at,
                 s.started_at, s.cancelled_at, s.ended_at, s.version,
                 (SELECT jsonb_object_agg(e.entitlement_key, e.entitlement_value) FROM subscription_entitlements e WHERE e.subscription_id = s.id) AS entitlements
          FROM subscriptions s
          JOIN organizations o ON o.id = s.organization_id
          JOIN plans p ON p.id = s.plan_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($status::text IS NULL OR s.status = $status)`,
    order: 's.created_at DESC',
  },

  jobs: {
    description: 'Jobs (T5) with active assignees and application counts.',
    filters: ['slug', 'status'],
    sql: `SELECT j.id, o.slug, j.title, j.status, j.version, j.headcount, j.salary_min::text AS salary_min, j.salary_max::text AS salary_max,
                 j.opened_at, j.closed_at, j.cancelled_at, j.created_at, j.updated_at,
                 (SELECT string_agg(u.email, ', ' ORDER BY ja.assigned_at) FROM job_assignments ja
                  JOIN organization_memberships m ON m.id = ja.membership_id JOIN users u ON u.id = m.user_id
                  WHERE ja.job_id = j.id AND ja.revoked_at IS NULL) AS assignees,
                 (SELECT count(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'active')::int AS active_applications,
                 (SELECT count(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'hired')::int AS hired
          FROM jobs j JOIN organizations o ON o.id = j.organization_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($status::text IS NULL OR j.status = $status)`,
    order: 'j.created_at DESC',
  },

  'job-assignments': {
    description: 'Job assignments (T5), active and revoked.',
    filters: ['slug', 'email'],
    sql: `SELECT ja.id, o.slug, j.title AS job, u.email, m.role, m.status AS member_status, ja.assigned_at, ja.revoked_at
          FROM job_assignments ja
          JOIN organizations o ON o.id = ja.organization_id
          JOIN jobs j ON j.id = ja.job_id
          JOIN organization_memberships m ON m.id = ja.membership_id
          JOIN users u ON u.id = m.user_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($email::text IS NULL OR u.email ILIKE $email)`,
    order: 'ja.assigned_at DESC',
  },

  applications: {
    description: 'Applications with job, candidate and current stage (written by T5 when a job is closed, cancelled or reopened; by T7 later).',
    filters: ['slug', 'status'],
    sql: `SELECT a.id, o.slug, j.title AS job, c.full_name AS candidate, ps.stage_key AS stage, a.status, a.version, a.applied_at, a.updated_at
          FROM applications a
          JOIN organizations o ON o.id = a.organization_id
          JOIN jobs j ON j.id = a.job_id
          JOIN candidates c ON c.id = a.candidate_id
          JOIN pipeline_stages ps ON ps.id = a.stage_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($status::text IS NULL OR a.status = $status)`,
    order: 'a.updated_at DESC',
  },

  'stage-history': {
    description: 'Application stage history, newest first; reason job_closed, job_cancelled, job_reopened come from T5.',
    filters: ['slug', 'email'],
    sql: `SELECT h.id, o.slug, j.title AS job, c.full_name AS candidate, f.stage_key AS from_stage, t.stage_key AS to_stage,
                 h.reason, u.email AS changed_by, h.changed_at
          FROM application_stage_history h
          JOIN organizations o ON o.id = h.organization_id
          JOIN applications a ON a.id = h.application_id
          JOIN jobs j ON j.id = a.job_id
          JOIN candidates c ON c.id = a.candidate_id
          LEFT JOIN pipeline_stages f ON f.id = h.from_stage_id
          JOIN pipeline_stages t ON t.id = h.to_stage_id
          JOIN organization_memberships m ON m.id = h.changed_by_membership_id
          JOIN users u ON u.id = m.user_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($email::text IS NULL OR u.email ILIKE $email)`,
    order: 'h.changed_at DESC, h.id DESC',
  },

  candidates: {
    description: 'Candidates (T6) with notes length, application and active file counts. Notes text is not shown.',
    filters: ['slug', 'status'],
    sql: `SELECT c.id, o.slug, c.full_name, c.email, c.phone, c.status, c.archived_at, c.version,
                 length(c.notes) AS notes_length,
                 (SELECT count(*) FROM applications a WHERE a.candidate_id = c.id)::int AS applications,
                 (SELECT count(*) FROM applications a WHERE a.candidate_id = c.id AND a.status = 'active')::int AS active_applications,
                 (SELECT count(*) FROM candidate_files f WHERE f.candidate_id = c.id AND f.status = 'active')::int AS active_files,
                 c.created_at, c.updated_at
          FROM candidates c JOIN organizations o ON o.id = c.organization_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($status::text IS NULL OR c.status = $status)`,
    order: 'c.created_at DESC',
  },

  'candidate-files': {
    description: 'Candidate files (T6): metadata only, active and deleted; storage key shown for the local driver.',
    filters: ['slug', 'status'],
    sql: `SELECT f.id, o.slug, c.full_name AS candidate, f.original_file_name, f.mime_type, f.size_bytes::text AS size_bytes,
                 f.status, f.storage_provider, f.storage_key, u.email AS uploaded_by, f.created_at, f.deleted_at
          FROM candidate_files f
          JOIN organizations o ON o.id = f.organization_id
          JOIN candidates c ON c.id = f.candidate_id
          JOIN organization_memberships m ON m.id = f.uploaded_by_membership_id
          JOIN users u ON u.id = m.user_id
          WHERE ($slug::text IS NULL OR o.slug LIKE $slug) AND ($status::text IS NULL OR f.status = $status)`,
    order: 'f.created_at DESC',
  },

};
