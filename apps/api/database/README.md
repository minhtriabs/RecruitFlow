# RecruitFlow Database V1.0

The approved design source is preserved at `specification/`. Runtime migrations and seeds are copied to `migrations/` and `seeds/`; migration source order is numeric and the global seed runs after all six migrations.

## Local setup

1. Create a local PostgreSQL 15+ database and separate migration/runtime roles. The migration role owns the schema and database objects. The application role should receive only the privileges it needs; do not use a PostgreSQL superuser for runtime traffic.
2. Set `DATABASE_URL` in the shell or in an untracked `.env` in `apps/api`. Commands reject remote hosts, production mode, and production-named databases.
3. From `apps/api`, run `npm run db:migrate`, then `npm run db:seed`.
4. Run integration checks only against a disposable database whose name ends in `_test`: `npm run db:test`.

The migration runner applies migrations in lexical/numeric order, serializes runners with a PostgreSQL advisory lock, stores SHA-256 checksums in `recruitflow_meta.schema_migrations`, and wraps each migration and ledger insert in one transaction. A changed applied migration is rejected; use a new forward migration. Migration history and SQL are not rewritten on failure.

The internal ledger is outside `public`; the approved application schema remains exactly 27 public tables.

## Seeds

- `001_permissions_and_role_permissions.sql`: global reference data. It is repeatable and does not grant reserved delete/restore permissions.
- `002_organization_pipeline_provisioning.sql`: organization provisioning data. It is a reference fragment. Call `provisionOrganizationPipeline(transactionClient, organizationId)` from `scripts/organization-pipeline.js` inside the same transaction that creates the organization and initial Owner. This helper does not create its own transaction.
- No development/test user, organization, session, plan, price, invoice, or payment records are seeded.

## Verification and limitations

`npm run db:test` refuses databases not named with the `_test` suffix. Tests inspect the actual PostgreSQL catalog and exercise tenant-aware foreign keys, unique constraints, immutable slugs, append-only history/audit, submitted feedback immutability, pipeline provisioning, and permission seeds. A passing local test run is implementation evidence, not independent verification or production approval.

The schema does not enforce all application-level invariants. In particular, exactly one active Owner and initial Organization/Owner/pipeline atomicity require application transaction logic. The source package has no rollback scripts; recovery is forward-only and must be reviewed before production.
