-- Runtime privileges of the API role (recruitflow_app) for the 33 tables of migrations 000-007.
-- Quyền runtime của role API (recruitflow_app) cho 33 bảng của migration 000-007.
--
-- Run as the owner of the tables (recruitflow_migrator) on each database the API uses.
-- Chạy bằng role sở hữu bảng (recruitflow_migrator) trên từng database mà API dùng.
--
-- Repeatable: it revokes everything first, then grants exactly this list, in one transaction.
-- Chạy lại được: thu hồi hết rồi cấp đúng danh sách này, trong một transaction.
--
-- Source: contracts/08-data-ownership.md (which endpoint writes which table) and the migrations.
-- A task whose endpoints need another privilege changes this file in the same task.
-- Nguồn: contract 08 và các migration. Task nào cần thêm quyền thì sửa file này trong cùng task.
--
-- Not applied by db:migrate. / db:migrate không chạy file này.

BEGIN;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM recruitflow_app;
REVOKE ALL ON SEQUENCE invoice_number_seq FROM recruitflow_app;

-- auth
GRANT SELECT, INSERT, UPDATE ON users, user_sessions, user_tokens TO recruitflow_app;

-- organizations
GRANT SELECT, INSERT, UPDATE ON organizations, organization_memberships, invitations TO recruitflow_app;
-- billing_access_grants: no privilege; billing is managed by the Owner only and the table is not used in V1 (G-7).
-- VI: không cấp quyền; chỉ Owner quản lý billing, bảng không dùng trong V1 (G-7).
-- organization_suspensions: written by platform scripts as the owner role (decision G-1).
GRANT SELECT ON organization_suspensions, organization_roles, permissions, role_permissions TO recruitflow_app;

-- recruitment (job_assignments, candidate_files: soft delete, so no DELETE)
GRANT SELECT, INSERT, UPDATE ON jobs, job_assignments, candidates, candidate_files, applications TO recruitflow_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON pipeline_stages TO recruitflow_app;
GRANT SELECT, INSERT ON application_stage_history TO recruitflow_app;

-- interviews (interview_participants: soft delete, so no DELETE)
GRANT SELECT, INSERT, UPDATE ON interviews, interview_participants, interview_feedback TO recruitflow_app;

-- billing (plans, plan_entitlements: written by platform scripts as the owner role)
GRANT SELECT ON plans, plan_entitlements TO recruitflow_app;
GRANT SELECT, INSERT, UPDATE ON subscriptions, subscription_changes, invoices,
      payment_attempts, payment_provider_events TO recruitflow_app;
GRANT SELECT, INSERT, DELETE ON subscription_entitlements TO recruitflow_app;
GRANT SELECT, INSERT ON overdue_extensions, invoice_items TO recruitflow_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON idempotency_records TO recruitflow_app;
GRANT USAGE ON SEQUENCE invoice_number_seq TO recruitflow_app;

-- audit (append only; V1 has no API that reads it)
GRANT INSERT ON audit_logs TO recruitflow_app;

COMMIT;

-- Check / Kiểm tra: 32 rows (no billing_access_grants since G-7 / không có billing_access_grants từ G-7),
-- and invoice_seq_usage = true.
-- SELECT table_name, string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
-- FROM information_schema.role_table_grants
-- WHERE grantee = 'recruitflow_app' AND table_schema = 'public'
-- GROUP BY table_name ORDER BY table_name;
-- SELECT has_sequence_privilege('recruitflow_app', 'public.invoice_number_seq', 'USAGE') AS invoice_seq_usage;
