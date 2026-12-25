-- Test data for the manual T5 checks (JB-01..JB-07, PL-01..PL-05).
-- Dữ liệu thử cho kiểm tra thủ công T5.
--
-- Run as recruitflow_migrator on a local development database after db:migrate and db:seed (seed 001 must contain
-- job.reopen, T5-19b); remove it afterwards with t5-cleanup.sql. Sessions have known tokens (only their SHA-256 is
-- stored), so no sign-in is needed.
-- Chạy bằng recruitflow_migrator trên database phát triển sau db:migrate, db:seed (seed 001 phải có job.reopen,
-- T5-19b); xóa bằng t5-cleanup.sql. Session có token đã biết (chỉ lưu SHA-256), nên không cần đăng nhập.
--
--   Owner           T5-owner-manual-session-token-xxxxxxxxxxxxx
--   Recruiter       T5-recruiter-manual-session-token-xxxxxxxxx
--   Hiring Manager  T5-manager-manual-session-token-xxxxxxxxxxx
--   Viewer          T5-viewer-manual-session-token-xxxxxxxxxxxx
--
-- Organization t5-acme: Starter trial (jobs.open.max = 3), the seven default stages, two open jobs and one paused
-- job "T5 Paused job" with one active application in the Interview stage.
-- Tổ chức t5-acme: dùng thử Starter (tối đa 3 job đang mở), bảy stage mặc định, hai job đang mở và một job tạm dừng
-- có một hồ sơ đang ở stage Interview.
--
-- Password of all accounts / Mật khẩu của mọi tài khoản: T2-test-pass

BEGIN;

INSERT INTO users (email, password_hash, display_name)
SELECT e, '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', n
FROM (VALUES ('t5.owner@example.com', 'T5 Owner'), ('t5.recruiter@example.com', 'T5 Recruiter'),
             ('t5.manager@example.com', 'T5 Manager'), ('t5.viewer@example.com', 'T5 Viewer')) AS v(e, n);

INSERT INTO user_sessions (user_id, token_hash, idle_expires_at, absolute_expires_at)
SELECT u.id, sha256(convert_to(t.token, 'UTF8')), now() + interval '8 hours', now() + interval '7 days'
FROM (VALUES
  ('t5.owner@example.com',     'T5-owner-manual-session-token-xxxxxxxxxxxxx'),
  ('t5.recruiter@example.com', 'T5-recruiter-manual-session-token-xxxxxxxxx'),
  ('t5.manager@example.com',   'T5-manager-manual-session-token-xxxxxxxxxxx'),
  ('t5.viewer@example.com',    'T5-viewer-manual-session-token-xxxxxxxxxxxx')
) AS t(email, token)
JOIN users u ON u.email = t.email;

INSERT INTO organizations (name, slug) VALUES ('T5 Acme', 't5-acme');

INSERT INTO organization_memberships (organization_id, user_id, role)
SELECT o.id, u.id, m.role
FROM (VALUES ('t5.owner@example.com', 'owner'), ('t5.recruiter@example.com', 'recruiter'),
             ('t5.manager@example.com', 'hiring_manager'), ('t5.viewer@example.com', 'viewer')) AS m(email, role)
JOIN organizations o ON o.slug = 't5-acme'
JOIN users u ON u.email = m.email;

-- The seven default stages of OR-01 (seed 002). / Bảy stage mặc định.
INSERT INTO pipeline_stages (organization_id, stage_key, name, position, stage_type, is_default, is_active)
SELECT o.id, s.key, s.name, s.position, s.type, s.is_default, TRUE
FROM organizations o,
     (VALUES ('new', 'New', 10, 'active', TRUE), ('screening', 'Screening', 20, 'active', FALSE),
             ('interview', 'Interview', 30, 'active', FALSE), ('offer', 'Offer', 40, 'active', FALSE),
             ('hired', 'Hired', 50, 'hired', FALSE), ('rejected', 'Rejected', 60, 'rejected', FALSE),
             ('withdrawn', 'Withdrawn', 70, 'withdrawn', FALSE)) AS s(key, name, position, type, is_default)
WHERE o.slug = 't5-acme';

-- Trial on Starter with its entitlement snapshot: jobs.open.max = 3. / Dùng thử Starter: tối đa 3 job đang mở.
INSERT INTO subscriptions (organization_id, plan_id, status, current_period_start, current_period_end, started_at)
SELECT o.id, p.id, 'trialing', now(), now() + interval '14 days', now()
FROM organizations o JOIN plans p ON p.code = 'starter-monthly'
WHERE o.slug = 't5-acme';

INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
SELECT s.organization_id, s.id, e.entitlement_key, e.entitlement_value, 'starter-monthly'
FROM subscriptions s
JOIN organizations o ON o.id = s.organization_id AND o.slug = 't5-acme'
JOIN plan_entitlements e ON e.plan_id = s.plan_id;

-- Two open jobs (2 of 3 slots used) and one paused job. / Hai job đang mở (dùng 2/3 chỗ) và một job tạm dừng.
INSERT INTO jobs (organization_id, title, employment_type, workplace_type, headcount, status, opened_at,
                  created_by_membership_id, updated_by_membership_id, created_at)
SELECT o.id, j.title, 'full_time', j.workplace, 1, j.status, now() - interval '10 days', m.id, m.id, now() - j.age
FROM organizations o
JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
CROSS JOIN (VALUES ('T5 Open job A', 'onsite', 'open', interval '3 days'),
                   ('T5 Open job B', 'remote', 'open', interval '2 days'),
                   ('T5 Paused job', 'hybrid', 'paused', interval '1 day')) AS j(title, workplace, status, age)
WHERE o.slug = 't5-acme';

-- One candidate with an active application in Interview on the paused job, and its first history row.
-- Một ứng viên có hồ sơ đang ở Interview của job tạm dừng, kèm dòng lịch sử đầu tiên.
INSERT INTO candidates (organization_id, full_name, created_by_membership_id, updated_by_membership_id)
SELECT o.id, 'T5 Candidate', m.id, m.id
FROM organizations o JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
WHERE o.slug = 't5-acme';

INSERT INTO applications (organization_id, job_id, candidate_id, stage_id, status, created_by_membership_id, updated_by_membership_id)
SELECT o.id, j.id, c.id, s.id, 'active', m.id, m.id
FROM organizations o
JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
JOIN jobs j ON j.organization_id = o.id AND j.title = 'T5 Paused job'
JOIN candidates c ON c.organization_id = o.id AND c.full_name = 'T5 Candidate'
JOIN pipeline_stages s ON s.organization_id = o.id AND s.stage_key = 'interview'
WHERE o.slug = 't5-acme';

INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id)
SELECT a.organization_id, a.id, NULL, a.stage_id, a.created_by_membership_id
FROM applications a JOIN organizations o ON o.id = a.organization_id AND o.slug = 't5-acme';

COMMIT;
