-- Test data for the manual T4 checks (MB-01, MB-02, MB-04, IV-01..IV-06).
-- Dữ liệu thử cho kiểm tra thủ công T4.
--
-- Run as recruitflow_migrator on a local development database after db:migrate and db:seed; remove it afterwards
-- with t4-cleanup.sql. Sessions have known tokens (only their SHA-256 is stored), so no sign-in is needed.
-- Chạy bằng recruitflow_migrator trên database phát triển sau db:migrate, db:seed; xóa bằng t4-cleanup.sql.
-- Session có token đã biết (chỉ lưu SHA-256), nên không cần đăng nhập.
--
--   Owner      T4-owner-manual-session-token-xxxxxxxxxxxxx
--   Admin      T4-admin-manual-session-token-xxxxxxxxxxxxx
--   Viewer     T4-viewer-manual-session-token-xxxxxxxxxxxx
--
-- Password of all accounts / Mật khẩu của mọi tài khoản: T2-test-pass

BEGIN;

INSERT INTO users (email, password_hash, display_name)
SELECT e, '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', n
FROM (VALUES ('t4.owner@example.com', 'T4 Owner'), ('t4.admin@example.com', 'T4 Admin'),
             ('t4.viewer@example.com', 'T4 Viewer'), ('t4.recruiter@example.com', 'T4 Recruiter')) AS v(e, n);

INSERT INTO user_sessions (user_id, token_hash, idle_expires_at, absolute_expires_at)
SELECT u.id, sha256(convert_to(t.token, 'UTF8')), now() + interval '8 hours', now() + interval '7 days'
FROM (VALUES
  ('t4.owner@example.com',  'T4-owner-manual-session-token-xxxxxxxxxxxxx'),
  ('t4.admin@example.com',  'T4-admin-manual-session-token-xxxxxxxxxxxxx'),
  ('t4.viewer@example.com', 'T4-viewer-manual-session-token-xxxxxxxxxxxx')
) AS t(email, token)
JOIN users u ON u.email = t.email;

INSERT INTO organizations (name, slug) VALUES ('T4 Acme', 't4-acme');

INSERT INTO organization_memberships (organization_id, user_id, role)
SELECT o.id, u.id, m.role
FROM (VALUES ('t4.owner@example.com', 'owner'), ('t4.admin@example.com', 'admin'),
             ('t4.viewer@example.com', 'viewer'), ('t4.recruiter@example.com', 'recruiter')) AS m(email, role)
JOIN organizations o ON o.slug = 't4-acme'
JOIN users u ON u.email = m.email;

-- Trial on Starter: members.max = 5, so 4 members leave one seat. / Dùng thử Starter: còn đúng 1 chỗ.
INSERT INTO subscriptions (organization_id, plan_id, status, current_period_start, current_period_end, started_at)
SELECT o.id, p.id, 'trialing', now(), now() + interval '14 days', now()
FROM organizations o JOIN plans p ON p.code = 'starter-monthly'
WHERE o.slug = 't4-acme';

INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
SELECT s.organization_id, s.id, e.entitlement_key, e.entitlement_value, 'starter-monthly'
FROM subscriptions s
JOIN organizations o ON o.id = s.organization_id AND o.slug = 't4-acme'
JOIN plan_entitlements e ON e.plan_id = s.plan_id;

COMMIT;
