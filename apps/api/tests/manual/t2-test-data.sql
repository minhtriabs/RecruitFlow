-- Test data for the manual T2 checks (sign-in, sign-out, GET /me).
-- Dữ liệu thử cho kiểm tra thủ công T2 (đăng nhập, đăng xuất, GET /me).
--
-- Run as recruitflow_migrator on a local development database, never in production.
-- Chạy bằng recruitflow_migrator trên database phát triển local, không bao giờ trên production.
-- Remove it afterwards with t2-cleanup.sql. / Xóa sau khi thử bằng t2-cleanup.sql.
--
-- Password of both accounts / Mật khẩu của cả hai tài khoản: T2-test-pass

BEGIN;

INSERT INTO users (email, password_hash, display_name) VALUES
  ('t2.alice@example.com', '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', 'T2 Alice');
INSERT INTO users (email, password_hash, display_name, status) VALUES
  ('t2.sam@example.com', '$argon2id$v=19$m=65536,t=3,p=4$okjwkA5fyszFPne38FVgbQ$TZROxRxUDjoscuK0XP6AhSE4jgfXPOy+rU+pYulMMRA', 'T2 Sam', 'suspended');

INSERT INTO organizations (name, slug) VALUES ('T2 Acme', 't2-acme'), ('T2 Delta', 't2-delta');
INSERT INTO organizations (name, slug, status) VALUES ('T2 Beta', 't2-beta', 'suspended'), ('T2 Gamma', 't2-gamma', 'terminated');
INSERT INTO organization_suspensions (organization_id, reason_code, owner_message)
  SELECT id, 'other', 'Manual T2 test data' FROM organizations WHERE slug = 't2-beta';

-- Alice: owner of Acme (active), recruiter of Beta (suspended organization),
-- viewer of Gamma (terminated organization), removed from Delta.
INSERT INTO organization_memberships (organization_id, user_id, role)
  SELECT o.id, u.id, 'owner' FROM organizations o, users u WHERE o.slug = 't2-acme' AND u.email = 't2.alice@example.com';
INSERT INTO organization_memberships (organization_id, user_id, role)
  SELECT o.id, u.id, 'recruiter' FROM organizations o, users u WHERE o.slug = 't2-beta' AND u.email = 't2.alice@example.com';
INSERT INTO organization_memberships (organization_id, user_id, role)
  SELECT o.id, u.id, 'viewer' FROM organizations o, users u WHERE o.slug = 't2-gamma' AND u.email = 't2.alice@example.com';
INSERT INTO organization_memberships (organization_id, user_id, role, status, removed_at)
  SELECT o.id, u.id, 'recruiter', 'removed', now() FROM organizations o, users u WHERE o.slug = 't2-delta' AND u.email = 't2.alice@example.com';

COMMIT;

-- Expected GET /me organizations for Alice: t2-acme (active, owner) and t2-beta (suspended, recruiter).
-- GET /me của Alice mong đợi: t2-acme (active, owner) và t2-beta (suspended, recruiter).
