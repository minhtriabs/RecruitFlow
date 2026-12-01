# Relational Schema Design Reference

## 1. Model business meaning before tables
For each entity, define:
- Meaning and lifecycle.
- Owning domain and tenant.
- Identity and natural/business keys.
- Cardinality and optionality.
- Whether records are mutable, append-only, soft-deleted, archived, or physically deleted.
- Source of truth and cross-domain references.

Do not create tables solely because a UI screen exists.

## 2. Keys
- Use a primary key for stable row identity.
- Use unique constraints for genuine business uniqueness.
- Consider composite tenant-aware keys when they prevent invalid cross-tenant references.
- Avoid exposing internal key choice as an API contract without a reason.
- Do not use UUIDs as a substitute for authorization or tenant isolation.

## 3. Normalization and denormalization
Normalize to avoid update anomalies and ambiguous ownership. Denormalize only for a measured or explicit requirement, and define:
- Authoritative source.
- Update mechanism.
- Consistency window.
- Reconciliation strategy.
- Failure recovery.

## 4. Tenant ownership
For each tenant-owned table, decide whether `organization_id` is stored directly. For tenant-scoped references, consider:
```sql
UNIQUE (organization_id, id)
```
and a composite foreign key:
```sql
FOREIGN KEY (organization_id, candidate_id)
  REFERENCES candidates (organization_id, id)
```
This prevents a row from referencing a record owned by another organization when all participating constraints are correctly defined. It does not enforce user permissions or protect queries that omit tenant predicates.

## 5. Lifecycle and state
Represent lifecycle states explicitly. Define:
- Allowed states.
- Allowed transitions.
- Terminal/reopenable states.
- Actor/permission requirements (owned by application authorization).
- State history requirements.
- Atomicity between current state and history.

Avoid free-form status strings when a controlled domain is required. Database CHECK constraints can constrain allowed values but do not by themselves encode every valid transition.

## 6. Cardinality and uniqueness
Translate business statements precisely:
- “At most one” → uniqueness.
- “At least one” → existence requirement; often requires workflow/transaction design or deferred validation.
- “Exactly one” → both at-most-one and at-least-one.
- “One active row” → partial uniqueness only if the active predicate is exact and stable.

A partial unique index is not a complete implementation of an exactly-one invariant.

## 7. Data types
Choose types according to domain semantics:
- `timestamptz` for instants; define timezone display policy separately.
- `numeric` for exact decimal arithmetic; integer minor units may be suitable for bounded currencies/amount rules.
- `text` plus explicit constraints where appropriate.
- Avoid floating-point types for money.
- Define enum/check strategy with migration evolution in mind.

## 8. Review checklist
- Can a row exist without its required owner?
- Can a reference cross tenant boundaries?
- Are optional and unknown values distinguished?
- Can duplicates exist under concurrency?
- Are deletion and retention semantics explicit?
- Is the schema aligned with domain ownership rather than UI structure?
