# RecruitFlow — Database V1.0 Spec

> **Archived design source (2026-11), kept for reference.** The status lines below describe this original package. The files that run are in [../migrations/](../migrations/README.md) and [../seeds/](../seeds/README.md); the current database status is in [../README.md](../README.md). / **Bản gốc thiết kế lưu trữ (2026-11), giữ để tham khảo.** Các dòng trạng thái bên dưới nói về gói ban đầu này. File được chạy nằm ở `../migrations/` và `../seeds/`; trạng thái database hiện tại ở `../README.md`.

## Status
- Table inventory and design baseline: approved by Project Owner.
- PostgreSQL migration DDL: authored, not executed.
- Seeds: authored, not executed.
- Verification: pending.

## Package structure
- `migrations/`: ordered domain migrations. Each table DDL includes named constraints and a `COMMENT ON TABLE` description.
- `spec/tables/`: one specification file per table.
- `seeds/`: non-destructive system seed and per-Organization pipeline provisioning reference.
- `docs/`: table catalog, foundation policy and verification plan.

## Apply to a disposable database first
```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/000_database_foundation.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/001_identity_organization.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/002_recruitment.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/003_interview.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/004_billing.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/005_audit.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f seeds/001_permissions_and_role_permissions.sql
```

`002_organization_pipeline_provisioning.sql` is a reference fragment to run for each Organization inside its creation transaction. Replace `:organization_id` with the actual UUID using the migration runner's parameter mechanism.

## Important
Do not apply to production before review and fresh-database execution. This package does not claim Verified status. Applied migrations must never be edited; corrections require a new migration.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-25 | Archive note at the top (R1); the original status lines are kept unchanged / ghi chú lưu trữ ở đầu file; giữ nguyên các dòng trạng thái gốc | `DRAFT` | Claude Code | Documentation only / Chỉ sửa tài liệu |
