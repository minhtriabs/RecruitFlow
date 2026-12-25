-- Removes the data of t3-test-data.sql and everything the T3 checks created: organizations whose slug starts
-- with "t3-" and accounts whose email matches "t3.%@example.com", with their sessions, stages, subscriptions
-- and audit rows.
-- Xóa dữ liệu của t3-test-data.sql và mọi thứ các bước kiểm tra T3 tạo ra: tổ chức có slug bắt đầu bằng "t3-",
-- tài khoản có email dạng "t3.%@example.com", cùng session, stage, subscription và dòng audit của chúng.
--
-- DEVELOPMENT ONLY. Run as recruitflow_migrator (the table owner) on the same local database.
-- CHỈ DÙNG KHI PHÁT TRIỂN. Chạy bằng recruitflow_migrator (chủ sở hữu bảng) trên cùng database local.
--
-- EN: audit_logs is append-only. To remove the test rows, this script switches its guard trigger off and on
--     again inside one transaction; other sessions never see it off. Never do this outside a test database.
-- VI: audit_logs chỉ cho thêm. Để xóa dòng thử, script tắt trigger bảo vệ rồi bật lại trong cùng một
--     transaction; phiên khác không bao giờ thấy trigger bị tắt. Không làm việc này ngoài database thử.

BEGIN;

-- F-09: inside the transaction, so that a refusal also cancels every statement below. Stop at once on a production-named database. / Dừng ngay nếu tên database là production.
DO $$
BEGIN
  IF current_database() ~* '(^|[_-])(prod|production)([_-]|$)' THEN
    RAISE EXCEPTION 'Refusing to clean up %: this script is for development databases only.', current_database();
  END IF;
END
$$;

CREATE TEMP TABLE t3_orgs ON COMMIT DROP AS SELECT id FROM organizations WHERE slug LIKE 't3-%';
CREATE TEMP TABLE t3_users ON COMMIT DROP AS SELECT id FROM users WHERE email LIKE 't3.%@example.com';

ALTER TABLE audit_logs DISABLE TRIGGER trg_audit_logs_append_only;
DELETE FROM audit_logs
  WHERE organization_id IN (SELECT id FROM t3_orgs) OR actor_id IN (SELECT id FROM t3_users);
ALTER TABLE audit_logs ENABLE TRIGGER trg_audit_logs_append_only;

DELETE FROM subscription_entitlements WHERE organization_id IN (SELECT id FROM t3_orgs);
DELETE FROM subscriptions WHERE organization_id IN (SELECT id FROM t3_orgs);
DELETE FROM organization_suspensions WHERE organization_id IN (SELECT id FROM t3_orgs);
DELETE FROM pipeline_stages WHERE organization_id IN (SELECT id FROM t3_orgs);
DELETE FROM organization_memberships
  WHERE organization_id IN (SELECT id FROM t3_orgs) OR user_id IN (SELECT id FROM t3_users);
DELETE FROM organizations WHERE id IN (SELECT id FROM t3_orgs);
DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM t3_users);
DELETE FROM users WHERE id IN (SELECT id FROM t3_users);

COMMIT;
