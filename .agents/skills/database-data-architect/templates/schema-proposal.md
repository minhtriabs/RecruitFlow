# Schema Proposal / Đề xuất Schema

> Status: `PROPOSAL` unless explicitly approved by the Project Owner.
> This document does not prove migration, deployment, or runtime verification.

## 1. Context / Bối cảnh
- Request:
- Problem/invariant:
- Owning domain:
- Tenant scope:
- Source documents and status:

## 2. Evidence classification / Phân loại evidence
| Item | Classification (FACT / APPROVED BASELINE / PROPOSAL / ASSUMPTION / UNKNOWN) | Source/evidence |
|---|---|---|

## 3. Requirements and invariants / Yêu cầu và invariant
- Must always be true:
- Must never be true:
- Lifecycle/state rules:
- Cardinality:
- Tenant ownership:

## 4. Proposed model / Model đề xuất
| Entity/table | Purpose | Owner | Tenant-owned? | Lifecycle |
|---|---|---|---|---|

Relationships and cardinality:
- 

Keys and data types:
- 

## 5. DDL proposal / DDL đề xuất
```sql
-- Proposed SQL only. Review naming, PostgreSQL version, lock behavior,
-- migration compatibility, and existing schema before use.
```

## 6. Integrity design / Thiết kế integrity
| Invariant | Mechanism | What it enforces | Limitation |
|---|---|---|---|

## 7. Transaction and concurrency / Transaction và concurrency
- Operation sequence:
- Transaction boundary:
- Lock/isolation strategy:
- Race conditions:
- Conflict mapping/retry:

## 8. Query and index implications / Query và index
| Query pattern | Candidate index | Evidence | Cost/risk |
|---|---|---|---|

## 9. Migration and rollout / Migration và rollout
- Current schema evidence:
- Ordered migration steps:
- Backfill:
- Compatibility:
- Lock/downtime risk:
- Rollback/forward-fix:

## 10. Security, tenant and privacy / Security, tenant và privacy
- Tenant isolation:
- Access-path implications:
- Sensitive data:
- Retention/deletion:
- Audit:

## 11. Alternatives and trade-offs / Phương án và trade-off
| Option | Benefits | Costs/risks | Conditions |
|---|---|---|---|

## 12. Open decisions / Quyết định còn mở
| Decision | Why it matters | Decision owner | Needed by |
|---|---|---|---|

## 13. Verification plan / Kế hoạch verification
| Scenario | Setup | Action | Expected database state | Evidence |
|---|---|---|---|---|

## 14. Recommendation / Khuyến nghị
- Recommended option:
- Rationale:
- Assumptions:
- Risks:
- Owner approval required:
- Implementation status: `NOT IMPLEMENTED` unless evidence says otherwise.
- Verification status: `NOT VERIFIED` unless execution evidence says otherwise.
