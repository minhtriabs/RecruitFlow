# Scalability, Performance, and Data Risk Reference

## 1. Evidence-first performance
Collect query frequency, latency distribution, rows scanned/returned, table size, data distribution, concurrency, write rate, and execution plans where available. Do not use a projected future scale as sufficient evidence for a technology choice.

## 2. Index trade-offs
Every index has write, storage, vacuum, and maintenance costs. State the query it supports and how that benefit will be measured. Prefer targeted indexes over broad speculative indexing.

## 3. Growth options
Evaluate in increasing operational complexity:
1. Query and schema correction.
2. Appropriate indexes and statistics.
3. Connection/pool and transaction tuning.
4. Archiving/retention and bounded query patterns.
5. Read replicas or caching only with a demonstrated workload and consistency model.
6. Partitioning only when data volume, retention, maintenance, or query patterns justify it.
7. Separate services/datastores only when ownership, deployment, scaling, or operational needs justify the distributed-system cost.

Do not recommend Redis, Kafka, Elasticsearch, partitioning, sharding, or microservices by default.

## 4. Risk model
For each risk state:
- Affected data/domain/tenant.
- Threat or failure mode.
- Preconditions and evidence.
- Impact on confidentiality, integrity, availability, or financial correctness.
- Likelihood only when supportable.
- Preventive control.
- Detection signal.
- Recovery/reconciliation path.
- Owner decision.

## 5. Tenant and privacy risks
Check missing tenant predicates, unscoped joins, IDOR-adjacent query paths, cross-tenant FKs, export/report paths, background jobs, logs, backups, and support tooling. Data minimization and retention require approved product/legal policy; do not invent periods.

## 6. Payment risks
Check duplicate provider events, replay, mismatched amount/currency, wrong merchant/order reference, out-of-order notifications, stale state transitions, partial persistence, and reconciliation of ambiguous provider outcomes.

## 7. Operational readiness
A design should identify monitoring signals, backup/restore assumptions, migration lock risks, capacity limits, and recovery steps where relevant. Do not claim operational readiness from schema review alone.
