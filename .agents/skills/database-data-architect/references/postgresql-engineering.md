# PostgreSQL Engineering Reference

## Purpose
Use this reference to reason about PostgreSQL behavior. It is a design aid, not a substitute for the documentation/version actually deployed by the project.

## 1. Start with the deployed version
Record PostgreSQL major/minor version, extensions, relevant configuration, collation, timezone assumptions, and managed-service constraints when known. Do not assume current documentation matches the deployed server.

## 2. Query execution and evidence
- Use `EXPLAIN` to inspect estimated plans.
- Use `EXPLAIN (ANALYZE, BUFFERS)` only when execution is safe; it executes the statement.
- Distinguish estimated rows from actual rows, planning time from execution time, and logical reads from physical I/O evidence.
- A plan from synthetic or tiny data may not represent production workload.
- Record bind values/selectivity when they materially affect the plan.

Example read-only inspection:
```sql
EXPLAIN (VERBOSE, COSTS, SETTINGS)
SELECT id, title
FROM jobs
WHERE organization_id = $1
  AND status = 'open'
ORDER BY created_at DESC
LIMIT 25;
```

## 3. Index reasoning
Evaluate:
- Predicate and join columns.
- Ordering and pagination pattern.
- Selectivity and data distribution.
- Partial-index predicate stability.
- Composite index column order.
- Write amplification, storage, vacuum, and maintenance cost.
- Whether an existing index already supports the query.

Do not claim an index is beneficial without a workload and plan/measurement basis. Avoid duplicating indexes created by primary-key or unique constraints.

## 4. MVCC, locks, and transactions
- PostgreSQL uses MVCC; ordinary reads and writes interact through snapshots and row/table locks.
- `SELECT ... FOR UPDATE` locks selected rows until transaction end.
- A lock does not automatically protect rows that do not yet exist.
- Unique constraints/indexes are central tools for concurrent uniqueness.
- Analyze deadlock possibility and establish a consistent lock order.
- Define retry behavior for serialization failures and deadlocks where relevant.
- State the isolation level; do not assume `READ COMMITTED`, `REPEATABLE READ`, and `SERIALIZABLE` are interchangeable.

## 5. Null and constraint semantics
- `CHECK` passes when expression is TRUE or NULL; use `NOT NULL` where NULL must be rejected.
- Ordinary unique constraints allow multiple NULL values by default; PostgreSQL also supports `NULLS NOT DISTINCT` in supported versions.
- A foreign key validates referenced-row existence, not application authorization.
- Cross-row invariants generally need a different mechanism than a simple row-level CHECK.

## 6. Operational care
- Assess lock strength and duration for DDL.
- Consider table size, rewrite behavior, index build strategy, long-running transactions, replication lag, and deployment windows.
- `CREATE INDEX CONCURRENTLY` has operational restrictions and cannot run inside a transaction block.
- Never run `ANALYZE`, `VACUUM`, DDL, or mutating SQL on a target environment without authorization and a defined scope.

## 7. Required evidence
For claims about runtime behavior, request:
- PostgreSQL version and relevant configuration.
- Exact SQL and parameters (redacted where needed).
- Schema/index definitions.
- `EXPLAIN` output and, where authorized, `EXPLAIN ANALYZE` output.
- Representative data volume/distribution.
- Concurrent-session reproduction for locking/race claims.
- Logs/metrics and time window for operational incidents.
