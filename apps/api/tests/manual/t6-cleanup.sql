-- Removes the data of t6-test-data.sql and everything the T6 checks created: organizations whose slug starts with
-- "t6-" and accounts whose email matches "t6.%@example.com", with their candidates, files, jobs, applications,
-- interviews, stages and audit rows. Files stored by the local storage (FILE_STORAGE_DIR) are not removed here:
-- delete the folder <FILE_STORAGE_DIR>/<organization id> by hand if you want them gone.
-- Xóa dữ liệu của t6-test-data.sql và mọi thứ các bước kiểm tra T6 tạo ra. File đã lưu ở kho cục bộ
-- (FILE_STORAGE_DIR) không bị xóa ở đây: tự xóa thư mục <FILE_STORAGE_DIR>/<id tổ chức> nếu muốn.
--
-- DEVELOPMENT ONLY. Run as recruitflow_migrator on the same local database. Like t5-cleanup.sql, it switches the
-- append-only guards of audit_logs and application_stage_history off and on inside one transaction.
-- CHỈ DÙNG KHI PHÁT TRIỂN. Như t5-cleanup.sql, script tắt rồi bật lại trigger chỉ-thêm của audit_logs và
-- application_stage_history trong một transaction.

BEGIN;

-- F-09: refuse production-named databases; inside the transaction, so a refusal cancels everything below.
DO $$
BEGIN
  IF current_database() ~* '(^|[_-])(prod|production)([_-]|$)' THEN
    RAISE EXCEPTION 'Refusing to clean up %: this script is for development databases only.', current_database();
  END IF;
END
$$;

CREATE TEMP TABLE t6_orgs ON COMMIT DROP AS SELECT id FROM organizations WHERE slug LIKE 't6-%';
CREATE TEMP TABLE t6_users ON COMMIT DROP AS SELECT id FROM users WHERE email LIKE 't6.%@example.com';

ALTER TABLE audit_logs DISABLE TRIGGER trg_audit_logs_append_only;
DELETE FROM audit_logs
  WHERE organization_id IN (SELECT id FROM t6_orgs) OR actor_id IN (SELECT id FROM t6_users);
ALTER TABLE audit_logs ENABLE TRIGGER trg_audit_logs_append_only;

ALTER TABLE application_stage_history DISABLE TRIGGER trg_application_stage_history_append_only;
DELETE FROM application_stage_history WHERE organization_id IN (SELECT id FROM t6_orgs);
ALTER TABLE application_stage_history ENABLE TRIGGER trg_application_stage_history_append_only;

DELETE FROM interview_participants WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM interviews WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM applications WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM candidate_files WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM candidates WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM job_assignments WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM jobs WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM pipeline_stages WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM invitations WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM subscription_entitlements WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM subscriptions WHERE organization_id IN (SELECT id FROM t6_orgs);
DELETE FROM organization_memberships
  WHERE organization_id IN (SELECT id FROM t6_orgs) OR user_id IN (SELECT id FROM t6_users);
DELETE FROM organizations WHERE id IN (SELECT id FROM t6_orgs);
DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM t6_users);
DELETE FROM users WHERE id IN (SELECT id FROM t6_users);

COMMIT;
