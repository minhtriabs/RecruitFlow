# Database Risk Assessment / Đánh giá rủi ro Database

## 1. Assessment scope / Phạm vi
- Change/system:
- Environment:
- Data domains/tenants affected:
- Assessment date:
- Evidence available:

## 2. Risk register / Danh sách rủi ro
| ID | Risk/failure mode | Affected invariant/data | Evidence | Impact | Likelihood basis | Mitigation | Detection | Recovery | Owner |
|---|---|---|---|---|---|---|---|---|---|

## 3. Mandatory review dimensions / Chiều đánh giá bắt buộc
- [ ] Tenant isolation and cross-tenant references
- [ ] Referential integrity and orphan records
- [ ] Uniqueness under concurrency
- [ ] Transaction atomicity and partial failure
- [ ] Payment amount/currency/provider/event consistency (if applicable)
- [ ] Migration locks, compatibility, and recovery
- [ ] Privacy, retention, deletion, and exports
- [ ] Query performance and index write cost
- [ ] Backup, restore, and reconciliation
- [ ] Auditability and operational signals

## 4. Severity rationale / Cơ sở mức độ
Explain why each severity/likelihood rating is justified. If evidence is insufficient, mark `UNKNOWN` rather than assigning a confident score.

## 5. Decisions and actions / Quyết định và hành động
| Action/decision | Priority | Owner | Dependency | Status |
|---|---|---|---|---|

## 6. Conclusion / Kết luận
- Critical blockers:
- Accepted risks:
- Open decisions:
- Recommendation:
- Verification still required:
