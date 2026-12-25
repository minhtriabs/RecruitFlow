-- Removes the data of t4-test-data.sql and everything the T4 checks created: organizations whose slug starts with
-- "t4-" and accounts whose email matches "t4.%@example.com", with their invitations, sessions and audit rows.
-- Xóa dữ liệu của t4-test-data.sql và mọi thứ các bước kiểm tra T4 tạo ra.
--
-- DEVELOPMENT ONLY. Run as recruitflow_migrator on the same local database. Like t3-cleanup.sql, it switches the
-- append-only guard of audit_logs off and on inside one transaction.
-- CHỈ DÙNG KHI PHÁT TRIỂN. Như t3-cleanup.sql, script tắt rồi bật lại trigger của audit_logs trong một transaction.

BEGIN;

-- F-09: refuse production-named databases; inside the transaction, so a refusal cancels everything below.
DO $$
BEGIN
  IF current_database() ~* '(^|[_-])(prod|production)([_-]|$)' THEN
    RAISE EXCEPTION 'Refusing to clean up %: this script is for development databases only.', current_database();
  END IF;
END
$$;

CREATE TEMP TABLE t4_orgs ON COMMIT DROP AS SELECT id FROM organizations WHERE slug LIKE 't4-%';
CREATE TEMP TABLE t4_users ON COMMIT DROP AS SELECT id FROM users WHERE email LIKE 't4.%@example.com';

ALTER TABLE audit_logs DISABLE TRIGGER trg_audit_logs_append_only;
DELETE FROM audit_logs
  WHERE organization_id IN (SELECT id FROM t4_orgs) OR actor_id IN (SELECT id FROM t4_users);
ALTER TABLE audit_logs ENABLE TRIGGER trg_audit_logs_append_only;

DELETE FROM invitations WHERE organization_id IN (SELECT id FROM t4_orgs);
DELETE FROM subscription_entitlements WHERE organization_id IN (SELECT id FROM t4_orgs);
DELETE FROM subscriptions WHERE organization_id IN (SELECT id FROM t4_orgs);
DELETE FROM pipeline_stages WHERE organization_id IN (SELECT id FROM t4_orgs);
DELETE FROM organization_memberships
  WHERE organization_id IN (SELECT id FROM t4_orgs) OR user_id IN (SELECT id FROM t4_users);
DELETE FROM organizations WHERE id IN (SELECT id FROM t4_orgs);
DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM t4_users);
DELETE FROM users WHERE id IN (SELECT id FROM t4_users);

COMMIT;
