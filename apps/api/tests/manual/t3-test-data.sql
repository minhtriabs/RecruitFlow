-- Test data for the manual T3 checks (OR-01 to OR-06).
-- Dữ liệu thử cho kiểm tra thủ công T3 (OR-01 đến OR-06).
--
-- Run as recruitflow_migrator on a local development database, never in production, after db:migrate and
-- db:seed (the trials use plan starter-monthly of seed 003). Remove it afterwards with t3-cleanup.sql.
-- Chạy bằng recruitflow_migrator trên database phát triển local, không bao giờ trên production, sau db:migrate
-- và db:seed (dùng thử theo gói starter-monthly của seed 003). Xóa sau khi thử bằng t3-cleanup.sql.
--
-- EN: The sessions are created here with known tokens, so T3 is checked without calling sign-in (T3-0).
--     The database keeps only the SHA-256 of each token, as the API does.
-- VI: Session được tạo sẵn với token đã biết, nên kiểm tra T3 không cần gọi đăng nhập (T3-0).
--     Database chỉ lưu SHA-256 của token, giống API.
--
--   Owner     T3-owner-manual-session-token-xxxxxxxxxxxxx
--   Viewer    T3-viewer-manual-session-token-xxxxxxxxxxxx
--   Outsider  T3-outsider-manual-session-token-xxxxxxxxxx
--
-- Password of all accounts / Mật khẩu của mọi tài khoản: T2-test-pass

BEGIN;

INSERT INTO users (email, password_hash, display_name) VALUES
  ('t3.owner@example.com',    '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', 'T3 Owner'),
  ('t3.viewer@example.com',   '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', 'T3 Viewer'),
  ('t3.outsider@example.com', '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', 'T3 Outsider');

INSERT INTO user_sessions (user_id, token_hash, idle_expires_at, absolute_expires_at)
SELECT u.id, sha256(convert_to(t.token, 'UTF8')), now() + interval '8 hours', now() + interval '7 days'
FROM (VALUES
  ('t3.owner@example.com',    'T3-owner-manual-session-token-xxxxxxxxxxxxx'),
  ('t3.viewer@example.com',   'T3-viewer-manual-session-token-xxxxxxxxxxxx'),
  ('t3.outsider@example.com', 'T3-outsider-manual-session-token-xxxxxxxxxx')
) AS t(email, token)
JOIN users u ON u.email = t.email;

-- t3-acme: active, trial. t3-nosub: active, no subscription. t3-beta: suspended. t3-other: another tenant, trial.
INSERT INTO organizations (name, slug) VALUES
  ('T3 Acme', 't3-acme'), ('T3 No Subscription', 't3-nosub'), ('T3 Other', 't3-other');
INSERT INTO organizations (name, slug, status) VALUES ('T3 Beta', 't3-beta', 'suspended');
INSERT INTO organization_suspensions (organization_id, reason_code, owner_message)
  SELECT id, 'policy_violation', 'Manual T3 test: suspended for a policy violation' FROM organizations WHERE slug = 't3-beta';

INSERT INTO organization_memberships (organization_id, user_id, role)
SELECT o.id, u.id, m.role
FROM (VALUES
  ('t3-acme',  't3.owner@example.com',    'owner'),
  ('t3-nosub', 't3.owner@example.com',    'owner'),
  ('t3-beta',  't3.owner@example.com',    'owner'),
  ('t3-acme',  't3.viewer@example.com',   'viewer'),
  ('t3-beta',  't3.viewer@example.com',   'recruiter'),
  ('t3-other', 't3.outsider@example.com', 'owner')
) AS m(slug, email, role)
JOIN organizations o ON o.slug = m.slug
JOIN users u ON u.email = m.email;

INSERT INTO subscriptions (organization_id, plan_id, status, current_period_start, current_period_end, started_at)
SELECT o.id, p.id, 'trialing', now(), now() + interval '14 days', now()
FROM organizations o JOIN plans p ON p.code = 'starter-monthly'
WHERE o.slug IN ('t3-acme', 't3-other');

COMMIT;
