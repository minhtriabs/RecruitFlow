# `user_sessions`

**Domain:** Identity & Organization  
**Version:** Database V1.0  
**Migration:** `migrations/001_identity_organization.sql`  
**Status:** Approved design baseline; DDL authored; execution verification pending.

## Responsibility
Server-side session persistence; stores only SHA-256 token digest.

## Key relationships
See the table DDL for named foreign keys. Tenant-owned relationships use composite foreign keys `(organization_id, resource_id)` where cross-tenant references must be impossible.

## Constraints and invariants
Session validity checks User status, revocation, idle expiry and absolute expiry.

## DDL organization
The migration declares the primary key, foreign keys, unique constraints, check constraints and indexes. Constraint names use `pk_`, `fk_`, `uq_`, `ck_`, and index names use `idx_` / `uq_`.

## Application-level responsibilities
Cross-row workflow rules, authorization, transaction boundaries and provider verification are not assumed to be guaranteed by a local CHECK constraint. See `docs/FOUNDATION_AND_POLICIES.md`.
