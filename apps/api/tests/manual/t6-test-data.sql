-- Test data for the manual T6 checks (CD-01..CD-06, CF-01..CF-04).
-- Dữ liệu thử cho kiểm tra thủ công T6.
--
-- Run as recruitflow_migrator on a local development database after db:migrate and db:seed (seed 001 must contain
-- candidate.notes.view, T6-1); remove it afterwards with t6-cleanup.sql. Sessions have known tokens (only their
-- SHA-256 is stored), so no sign-in is needed.
-- Chạy bằng recruitflow_migrator trên database phát triển sau db:migrate, db:seed (seed 001 phải có
-- candidate.notes.view, T6-1); xóa bằng t6-cleanup.sql. Session có token đã biết (chỉ lưu SHA-256), nên không cần
-- đăng nhập.
--
--   Owner           T6-owner-manual-session-token-xxxxxxxxxxxxx
--   Recruiter       T6-recruiter-manual-session-token-xxxxxxxxx
--   Hiring Manager  T6-manager-manual-session-token-xxxxxxxxxxx
--   Interviewer     T6-interviewer-manual-session-token-xxxxxxx
--   Viewer          T6-viewer-manual-session-token-xxxxxxxxxxxx
--
-- Organization t6-acme: Starter trial (candidate_files.storage_mb = 2048), the seven default stages, one open job
-- "T6 Accountant" assigned to the Hiring Manager. Candidates: "T6 Lan" (notes, active application in Screening, an
-- interview with the Interviewer), "T6 Minh" (no application), "T6 Old" (archived).
-- Tổ chức t6-acme: dùng thử Starter (dung lượng file 2048 MB), bảy stage mặc định, một job đang mở giao cho Hiring
-- Manager. Ứng viên: "T6 Lan" (có ghi chú, hồ sơ đang ở Screening, một buổi phỏng vấn có Interviewer), "T6 Minh"
-- (chưa có hồ sơ), "T6 Old" (đã lưu trữ).
--
-- Password of all accounts / Mật khẩu của mọi tài khoản: T2-test-pass

BEGIN;

INSERT INTO users (email, password_hash, display_name)
SELECT e, '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', n
FROM (VALUES ('t6.owner@example.com', 'T6 Owner'), ('t6.recruiter@example.com', 'T6 Recruiter'),
             ('t6.manager@example.com', 'T6 Manager'), ('t6.interviewer@example.com', 'T6 Interviewer'),
             ('t6.viewer@example.com', 'T6 Viewer')) AS v(e, n);

INSERT INTO user_sessions (user_id, token_hash, idle_expires_at, absolute_expires_at)
SELECT u.id, sha256(convert_to(t.token, 'UTF8')), now() + interval '8 hours', now() + interval '7 days'
FROM (VALUES
  ('t6.owner@example.com',       'T6-owner-manual-session-token-xxxxxxxxxxxxx'),
  ('t6.recruiter@example.com',   'T6-recruiter-manual-session-token-xxxxxxxxx'),
  ('t6.manager@example.com',     'T6-manager-manual-session-token-xxxxxxxxxxx'),
  ('t6.interviewer@example.com', 'T6-interviewer-manual-session-token-xxxxxxx'),
  ('t6.viewer@example.com',      'T6-viewer-manual-session-token-xxxxxxxxxxxx')
) AS t(email, token)
JOIN users u ON u.email = t.email;

INSERT INTO organizations (name, slug) VALUES ('T6 Acme', 't6-acme');

INSERT INTO organization_memberships (organization_id, user_id, role)
SELECT o.id, u.id, m.role
FROM (VALUES ('t6.owner@example.com', 'owner'), ('t6.recruiter@example.com', 'recruiter'),
             ('t6.manager@example.com', 'hiring_manager'), ('t6.interviewer@example.com', 'interviewer'),
             ('t6.viewer@example.com', 'viewer')) AS m(email, role)
JOIN organizations o ON o.slug = 't6-acme'
JOIN users u ON u.email = m.email;

-- The seven default stages of OR-01 (seed 002). / Bảy stage mặc định.
INSERT INTO pipeline_stages (organization_id, stage_key, name, position, stage_type, is_default, is_active)
SELECT o.id, s.key, s.name, s.position, s.type, s.is_default, TRUE
FROM organizations o,
     (VALUES ('new', 'New', 10, 'active', TRUE), ('screening', 'Screening', 20, 'active', FALSE),
             ('interview', 'Interview', 30, 'active', FALSE), ('offer', 'Offer', 40, 'active', FALSE),
             ('hired', 'Hired', 50, 'hired', FALSE), ('rejected', 'Rejected', 60, 'rejected', FALSE),
             ('withdrawn', 'Withdrawn', 70, 'withdrawn', FALSE)) AS s(key, name, position, type, is_default)
WHERE o.slug = 't6-acme';

-- Trial on Starter with its entitlement snapshot (storage 2048 MB). / Dùng thử Starter kèm bản chụp quyền lợi.
INSERT INTO subscriptions (organization_id, plan_id, status, current_period_start, current_period_end, started_at)
SELECT o.id, p.id, 'trialing', now(), now() + interval '14 days', now()
FROM organizations o JOIN plans p ON p.code = 'starter-monthly'
WHERE o.slug = 't6-acme';

INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
SELECT s.organization_id, s.id, e.entitlement_key, e.entitlement_value, 'starter-monthly'
FROM subscriptions s
JOIN organizations o ON o.id = s.organization_id AND o.slug = 't6-acme'
JOIN plan_entitlements e ON e.plan_id = s.plan_id;

-- One open job, assigned to the Hiring Manager. / Một job đang mở, giao cho Hiring Manager.
INSERT INTO jobs (organization_id, title, employment_type, workplace_type, headcount, status, opened_at,
                  created_by_membership_id, updated_by_membership_id)
SELECT o.id, 'T6 Accountant', 'full_time', 'onsite', 1, 'open', now(), m.id, m.id
FROM organizations o JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
WHERE o.slug = 't6-acme';

INSERT INTO job_assignments (organization_id, job_id, membership_id, assigned_by_membership_id)
SELECT o.id, j.id, hm.id, ow.id
FROM organizations o
JOIN jobs j ON j.organization_id = o.id AND j.title = 'T6 Accountant'
JOIN organization_memberships hm ON hm.organization_id = o.id AND hm.role = 'hiring_manager'
JOIN organization_memberships ow ON ow.organization_id = o.id AND ow.role = 'owner'
WHERE o.slug = 't6-acme';

-- Three candidates, oldest first. / Ba ứng viên, cũ nhất trước.
INSERT INTO candidates (organization_id, full_name, email, notes, status, archived_at, created_by_membership_id,
                        updated_by_membership_id, created_at)
SELECT o.id, c.name, c.email, c.notes, c.status, CASE WHEN c.status = 'archived' THEN now() END, m.id, m.id, now() - c.age
FROM organizations o
JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
CROSS JOIN (VALUES ('T6 Old', NULL, NULL, 'archived', interval '3 days'),
                   ('T6 Minh', 'minh@example.com', NULL, 'active', interval '2 days'),
                   ('T6 Lan', 'lan@example.com', 'Expects 25M VND; one month notice', 'active', interval '1 day'))
           AS c(name, email, notes, status, age)
WHERE o.slug = 't6-acme';

-- Lan applies to the job (Screening), with the first history row and an interview with the Interviewer.
-- Lan ứng tuyển job (Screening), kèm dòng lịch sử đầu tiên và một buổi phỏng vấn có Interviewer.
INSERT INTO applications (organization_id, job_id, candidate_id, stage_id, status, created_by_membership_id, updated_by_membership_id)
SELECT o.id, j.id, c.id, s.id, 'active', m.id, m.id
FROM organizations o
JOIN organization_memberships m ON m.organization_id = o.id AND m.role = 'owner'
JOIN jobs j ON j.organization_id = o.id AND j.title = 'T6 Accountant'
JOIN candidates c ON c.organization_id = o.id AND c.full_name = 'T6 Lan'
JOIN pipeline_stages s ON s.organization_id = o.id AND s.stage_key = 'screening'
WHERE o.slug = 't6-acme';

INSERT INTO application_stage_history (organization_id, application_id, from_stage_id, to_stage_id, changed_by_membership_id)
SELECT a.organization_id, a.id, NULL, a.stage_id, a.created_by_membership_id
FROM applications a JOIN organizations o ON o.id = a.organization_id AND o.slug = 't6-acme';

INSERT INTO interviews (organization_id, application_id, interview_type, scheduled_start, scheduled_end, timezone, created_by_membership_id)
SELECT a.organization_id, a.id, 'phone', now() + interval '1 day', now() + interval '1 day 1 hour', 'Asia/Ho_Chi_Minh', a.created_by_membership_id
FROM applications a JOIN organizations o ON o.id = a.organization_id AND o.slug = 't6-acme';

INSERT INTO interview_participants (organization_id, interview_id, membership_id, participant_role, assigned_by_membership_id)
SELECT i.organization_id, i.id, iv.id, 'interviewer', i.created_by_membership_id
FROM interviews i
JOIN organizations o ON o.id = i.organization_id AND o.slug = 't6-acme'
JOIN organization_memberships iv ON iv.organization_id = o.id AND iv.role = 'interviewer';

COMMIT;
