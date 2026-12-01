# `applications`

**Domain:** Recruitment  
**Version:** Database V1.0  
**Migration:** `migrations/002_recruitment.sql`  
**Status:** Approved design baseline; DDL authored; execution verification pending.

## Responsibility
Connects a Candidate to a Job in one Organization.

## Key relationships
See the table DDL for named foreign keys. Tenant-owned relationships use composite foreign keys `(organization_id, resource_id)` where cross-tenant references must be impossible.

## Constraints and invariants
Only one active Application per organization/job/candidate; reapply after rejected/withdrawn creates a new row.

## DDL organization
The migration declares the primary key, foreign keys, unique constraints, check constraints and indexes. Constraint names use `pk_`, `fk_`, `uq_`, `ck_`, and index names use `idx_` / `uq_`.

## Application-level responsibilities
Cross-row workflow rules, authorization, transaction boundaries and provider verification are not assumed to be guaranteed by a local CHECK constraint. See `docs/FOUNDATION_AND_POLICIES.md`.
