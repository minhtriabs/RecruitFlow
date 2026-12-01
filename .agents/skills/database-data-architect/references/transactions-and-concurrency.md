# Transactions and Concurrency Reference

## 1. Transaction contract
For each business operation, specify:
1. Preconditions.
2. Rows read and written.
3. Invariants that must hold before and after.
4. Transaction start and end.
5. Locking/isolation strategy.
6. Expected conflict behavior.
7. Failure and retry behavior.
8. External side effects and their ordering.

## 2. Atomic state plus history
If current state and history must agree, write both in one transaction:
```sql
BEGIN;

UPDATE applications
SET stage_id = $1,
    version = version + 1,
    updated_at = now()
WHERE organization_id = $2
  AND id = $3
  AND version = $4
RETURNING id, stage_id, version;

-- Insert history only if the guarded update returned a row.
INSERT INTO application_stage_history (...);

COMMIT;
```
This is a conceptual sequence. The implementation must handle zero-row updates, history insert errors, and transaction rollback.

## 3. Optimistic concurrency control
A version predicate can prevent lost updates:
```sql
UPDATE jobs
SET title = $1,
    version = version + 1
WHERE organization_id = $2
  AND id = $3
  AND version = $4
RETURNING id, version;
```
A zero-row result may mean missing resource, tenant mismatch, or stale version. The application contract must decide whether/how to distinguish these without leaking resource existence.

## 4. Pessimistic locking
`SELECT ... FOR UPDATE` can serialize modifications to existing rows. It does not lock a nonexistent row as a future uniqueness reservation. Use a unique constraint/index or another explicitly justified serialization mechanism for create-if-absent races.

## 5. Isolation and retries
- Identify the configured isolation level.
- Under `READ COMMITTED`, each statement obtains a new snapshot.
- Higher isolation can produce serialization failures that callers must handle.
- Deadlocks can occur even when every transaction is valid.
- Retry only errors/operations known to be safe; avoid blindly replaying external side effects.

## 6. External systems
Do not hold a database transaction open while waiting on a payment provider or other slow external network call unless a carefully justified design requires it. Model pending state, durable request identity, idempotency, verified callback, and guarded state transitions. Define reconciliation for ambiguous outcomes.

## 7. Required concurrency tests
Include two or more independent sessions/processes where relevant. Record timing, SQL, isolation level, expected blocking/conflict, final rows, and logs. A single sequential test cannot establish race safety.
