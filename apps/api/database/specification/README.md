# RecruitFlow — Database V1.0 Spec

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
