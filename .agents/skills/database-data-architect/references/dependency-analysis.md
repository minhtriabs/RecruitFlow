# Data Dependency Analysis Reference

## 1. Ownership map
For every table/aggregate, record:
- Owning domain/module.
- Tenant ownership.
- Authoritative writer.
- Readers/consumers.
- Foreign-key dependencies.
- API/service boundaries.
- Lifecycle and deletion dependencies.

## 2. Change impact map
When a schema/domain change is proposed, inspect:
- Direct FK dependencies.
- Queries, joins, indexes, views, and functions.
- API payloads and repository/service contracts.
- Background jobs, webhooks, reports, and exports.
- Existing migrations and seed data.
- Tests, fixtures, and operational dashboards.
- Privacy/retention and audit obligations.

## 3. Dependency direction
Avoid accidental ownership inversion. A domain should not gain authority over another domain's data merely because it can join its table. Prefer explicit ownership and stable references. Shared reference data needs a named owner and change policy.

## 4. Cross-domain consistency
Classify each relationship:
- Same transaction / strong consistency.
- Asynchronous/eventual consistency.
- Snapshot/denormalized copy.
- External provider state requiring reconciliation.

For each, specify source of truth, allowed inconsistency window, failure handling, and repair process.

## 5. RecruitFlow examples to assess, not assume
Potential areas include:
- Organization ownership across jobs, candidates, applications, and pipeline stages.
- Application references to candidate/job within the same organization.
- Subscription/invoice/payment amount and state consistency.
- Audit/history records tied to the actor and organization.
- File metadata and retention dependencies.

Treat these as review prompts. Confirm actual approved schemas and policies before making implementation claims.
