-- Test data for the manual T7 checks (AP-01..AP-09, DB-01).
-- Dữ liệu thử cho kiểm tra thủ công T7.
--
-- Run as recruitflow_migrator on a local development database after db:migrate and db:seed; remove it afterwards
-- with t7-cleanup.sql. Sessions have known tokens (only their SHA-256 is stored), so no sign-in is needed.
-- Chạy bằng recruitflow_migrator trên database phát triển sau db:migrate, db:seed; xóa bằng t7-cleanup.sql.
-- Session có token đã biết (chỉ lưu SHA-256), nên không cần đăng nhập.
--
--   Owner           T7-owner-manual-session-token-xxxxxxxxxxxxx
--   Recruiter       T7-recruiter-manual-session-token-xxxxxxxxx
--   Hiring Manager  T7-manager-manual-session-token-xxxxxxxxxxx
--   Interviewer     T7-interviewer-manual-session-token-xxxxxxx
--   Viewer          T7-viewer-manual-session-token-xxxxxxxxxxxx
--
-- Organization t7-acme: Starter trial, the seven default stages, one open job "T7 Accountant" assigned to the Hiring
-- Manager. Candidates: "T7 Lan" (no application yet), "T7 Minh" (active application in Interview, an interview
-- tomorrow with the Interviewer), "T7 Hoa" (application rejected from Offer).
-- Tổ chức t7-acme: dùng thử Starter, bảy stage mặc định, một job đang mở giao cho Hiring Manager. Ứng viên: "T7 Lan"
-- (chưa có hồ sơ), "T7 Minh" (hồ sơ đang ở Interview, có buổi phỏng vấn ngày mai với Interviewer), "T7 Hoa" (hồ sơ
-- bị loại từ Offer).
--
-- Password of all accounts / Mật khẩu của mọi tài khoản: T2-test-pass

BEGIN;

INSERT INTO users (email, password_hash, display_name)
SELECT e, '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', n
FROM (VALUES ('t7.owner@example.com', 'T7 Owner'), ('t7.recruiter@example.com', 'T7 Recruiter'),
             ('t7.manager@example.com', 'T7 Manager'), ('t7.interviewer@example.com', 'T7 Interviewer'),
             ('t7.viewer@example.com', 'T7 Viewer')) AS v(e, n);

INSERT INTO user_sessions (user_id, token_hash, idle_expires_at, absolute_expires_at)
SELECT u.id, sha256(convert_to(t.token, 'UTF8')), now() + interval '8 hours', now() + interval '7 days'
FROM (VALUES
  ('t7.owner@example.com',       'T7-owner-manual-session-token-xxxxxxxxxxxxx'),
  ('t7.recruiter@example.com',   'T7-recruiter-manual-session-token-xxxxxxxxx'),
  ('t7.manager@example.com',     'T7-manager-manual-session-token-xxxxxxxxxxx'),
  ('t7.interviewer@example.com', 'T7-interviewer-manual-session-token-xxxxxxx'),
  ('t7.viewer@example.com',      'T7-viewer-manual-session-token-xxxxxxxxxxxx')
) AS t(email, token)
JOIN users u ON u.email = t.email;

INSERT INTO organizations (name, slug) VALUES ('T7 Acme', 't7-acme');

INSERT INTO organization_memberships (organization_id, user_id, role)
SELECT o.id, u.id, m.role
FROM (VALUES ('t7.owner@example.com', 'owner'), ('t7.recruiter@example.com', 'recruiter'),
             ('t7.manager@example.com', 'hiring_manager'), ('t7.interviewer@example.com', 'interviewer'),
             ('t7.viewer@example.com', 'viewer')) AS m(email, role)
JOIN organizations o ON o.slug = 't7-acme'
JOIN users u ON u.email = m.email;

-- The seven default stages of OR-01 (seed 002). / Bảy stage mặc định.
INSERT INTO pipeline_stages (organization_id, stage_key, name, position, stage_type, is_default, is_active)
SELECT o.id, s.key, s.name, s.position, s.type, s.is_default, TRUE
FROM organizations o,
     (VALUES ('new', 'New', 10, 'active', TRUE), ('screening', 'Screening', 20, 'active', FALSE),
             ('interview', 'Interview', 30, 'active', FALSE), ('offer', 'Offer', 40, 'active', FALSE),
             ('hired', 'Hired', 50, 'hired', FALSE), ('rejected', 'Rejected', 60, 'rejected', FALSE),
             ('withdrawn', 'Withdrawn', 70, 'withdrawn', FALSE)) AS s(key, name, position, type, is_default)
WHERE o.slug = 't7-acme';

-- Trial on Starter with its entitlement snapshot. / Dùng thử Starter kèm bản chụp quyền lợi.
INSERT INTO subscriptions (organization_id, plan_id, status, current_period_start, current_period_end, started_at)
SELECT o.id, p.id, 'trialing', now(), now() + interval '14 days', now()
FROM organizations o JOIN plans p ON p.code = 'starter-monthly'
WHERE o.slug = 't7-acme';

INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
SELECT s.organization_id, s.id, e.entitlement_key, e.entitlement_value, 'starter-monthly'
FROM subscriptions s
JOIN organizations o ON o.id = s.organization_id AND o.slug = 't7-acme'
JOIN plan_entitlements e ON e.plan_id = s.plan_id;

-- One open job, assigned to the Hiring Manager. / Một job đang mở, giao cho Hiring Manager.
INSERT INTO jobs (organization_id, title, employment_type, workplace_type, headcount, status, opened_at,
                  created_by_membership_id, updated_by_membership_id)
SELECT o.id, 'T7 Accountant', 'full_time', 'onsite', 1, 'open', now(), m.id, m.id
FROM organizations o JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
WHERE o.slug = 't7-acme';

INSERT INTO job_assignments (organization_id, job_id, membership_id, assigned_by_membership_id)
SELECT o.id, j.id, hm.id, ow.id
FROM organizations o
JOIN jobs j ON j.organization_id = o.id AND j.title = 'T7 Accountant'
JOIN organization_memberships hm ON hm.organization_id = o.id AND hm.role = 'hiring_manager'
JOIN organization_memberships ow ON ow.organization_id = o.id AND ow.role = 'owner'
WHERE o.slug = 't7-acme';

INSERT INTO candidates (organization_id, full_name, created_by_membership_id, updated_by_membership_id, created_at)
SELECT o.id, c.name, m.id, m.id, now() - c.age
FROM organizations o
JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
CROSS JOIN (VALUES ('T7 Hoa', interval '3 days'), ('T7 Minh', interval '2 days'), ('T7 Lan', interval '1 day')) AS c(name, age)
WHERE o.slug = 't7-acme';

-- Minh: active in Interview (version 1). Hoa: New → Offer → Rejected (version 3).
-- Minh: đang ở Interview (version 1). Hoa: New → Offer → Rejected (version 3).
INSERT INTO applications (organization_id, job_id, candidate_id, stage_id, status, version, source,
                          created_by_membership_id, updated_by_membership_id, created_at)
SELECT o.id, j.id, c.id, s.id, a.status, a.version, a.source, m.id, m.id, now() - a.age
FROM organizations o
JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
JOIN jobs j ON j.organization_id = o.id AND j.title = 'T7 Accountant'
CROSS JOIN (VALUES ('T7 Minh', 'interview', 'active', 1, 'TopCV', interval '2 days'),
                   ('T7 Hoa', 'rejected', 'rejected', 3, NULL, interval '3 days')) AS a(name, stage, status, version, source, age)
JOIN candidates c ON c.organization_id = o.id AND c.full_name = a.name
JOIN pipeline_stages s ON s.organization_id = o.id AND s.stage_key = a.stage
WHERE o.slug = 't7-acme';

INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id, reason, changed_at)
SELECT a.organization_id, a.id, f.id, t.id, a.created_by_membership_id, h.reason, now() - h.ago
FROM applications a
JOIN organizations o ON o.id = a.organization_id AND o.slug = 't7-acme'
JOIN candidates c ON c.id = a.candidate_id
JOIN (VALUES ('T7 Minh', NULL, 'interview', NULL, interval '2 days'),
             ('T7 Hoa', NULL, 'new', NULL, interval '3 days'),
             ('T7 Hoa', 'new', 'offer', NULL, interval '2 days'),
             ('T7 Hoa', 'offer', 'rejected', 'Salary too high', interval '1 day')) AS h(name, from_key, to_key, reason, ago)
  ON h.name = c.full_name
LEFT JOIN pipeline_stages f ON f.organization_id = a.organization_id AND f.stage_key = h.from_key
JOIN pipeline_stages t ON t.organization_id = a.organization_id AND t.stage_key = h.to_key;

-- Minh's interview tomorrow, with the Interviewer. / Buổi phỏng vấn của Minh ngày mai, có Interviewer.
INSERT INTO interviews (organization_id, application_id, interview_type, scheduled_start, scheduled_end, timezone, created_by_membership_id)
SELECT a.organization_id, a.id, 'phone', now() + interval '1 day', now() + interval '1 day 1 hour', 'Asia/Ho_Chi_Minh', a.created_by_membership_id
FROM applications a
JOIN organizations o ON o.id = a.organization_id AND o.slug = 't7-acme'
JOIN candidates c ON c.id = a.candidate_id AND c.full_name = 'T7 Minh';

INSERT INTO interview_participants (organization_id, interview_id, membership_id, participant_role, assigned_by_membership_id)
SELECT i.organization_id, i.id, iv.id, 'interviewer', i.created_by_membership_id
FROM interviews i
JOIN organizations o ON o.id = i.organization_id AND o.slug = 't7-acme'
JOIN organization_memberships iv ON iv.organization_id = o.id AND iv.role = 'interviewer';

COMMIT;
