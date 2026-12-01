# Constraints and Data Integrity Reference

## 1. Invariant catalogue
Write each invariant in plain language, then classify it:
- Row-local: `NOT NULL`, `CHECK`.
- Unique key: `UNIQUE`, primary key, unique index.
- Referential: foreign key.
- Cross-row/table: unique/partial unique index, exclusion constraint, transaction protocol, trigger, or other explicit mechanism.
- Authorization: application/service boundary; a foreign key is not authorization.
- Temporal/workflow: guarded state transition plus transaction and concurrency strategy.

## 2. Constraint selection
| Requirement | Candidate mechanism | Limitation |
|---|---|---|
| Required value | `NOT NULL` | Does not validate semantic correctness |
| Value range | `CHECK` | NULL passes unless separately prohibited |
| No duplicate key | `UNIQUE` | NULL behavior must be considered |
| Referenced row exists | `FOREIGN KEY` | Does not enforce tenant authorization |
| One active row per scope | Partial unique index | Enforces at most one, not existence |
| Valid state value | `CHECK` or reference table | Does not necessarily validate transition path |
| Cross-row aggregate rule | Explicit transaction/constraint strategy | Must analyze concurrency |

## 3. Tenant-aware references
When both parent and child are tenant-owned, consider composite FK:
```sql
ALTER TABLE candidates
  ADD CONSTRAINT candidates_org_id_id_key
  UNIQUE (organization_id, id);

ALTER TABLE applications
  ADD CONSTRAINT applications_candidate_same_org_fk
  FOREIGN KEY (organization_id, candidate_id)
  REFERENCES candidates (organization_id, id);
```
This is illustrative. Check existing key definitions and migration constraints before adapting.

## 4. Race conditions
An application pre-check such as `SELECT` then `INSERT` is not sufficient to guarantee uniqueness under concurrency. Prefer a database uniqueness invariant where possible, then map the expected constraint conflict to a stable application error. For invariants that cannot be expressed by a constraint, specify lock scope, serialization strategy, and retry behavior.

## 5. Constraint naming and diagnostics
Use stable, descriptive names. Document which constraint protects which invariant so the repository/service layer can classify expected conflicts without parsing unstable error text. Do not expose raw database diagnostics to clients.

## 6. Review questions
- What invalid state does this constraint prevent?
- Can the invalid state still occur through a concurrent transaction?
- Does NULL weaken the intended rule?
- Does the constraint apply to all tenants or only one predicate?
- Does a referenced row need to belong to the same organization?
- How will application code recognize and handle a violation?
