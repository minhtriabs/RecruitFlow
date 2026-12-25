# Authored migrations (reference)

`apps/api/database/specification/migrations/`

**EN:** Approved design source kept next to the code. The files that run are in `apps/api/database/migrations/`.

**VI:** Bản gốc thiết kế đã duyệt, lưu cạnh code. File được chạy nằm ở `apps/api/database/migrations/`.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [000_database_foundation.sql](000_database_foundation.sql) | Enables the `pgcrypto` extension | Bật extension `pgcrypto` |
| #2 | [001_identity_organization.sql](001_identity_organization.sql) | Users, organizations, sessions, memberships, permissions, invitations; fixed slug trigger | User, tổ chức, session, thành viên, quyền, lời mời; trigger khóa slug |
| #3 | [002_recruitment.sql](002_recruitment.sql) | Pipeline stages, jobs, candidates, files, assignments, applications, history; append-only trigger | Stage, việc làm, ứng viên, file, phân công, hồ sơ, lịch sử; trigger chỉ cho thêm |
| #4 | [003_interview.sql](003_interview.sql) | Interviews, participants, feedback; submitted feedback is locked | Phỏng vấn, người tham gia, đánh giá; khóa đánh giá đã gửi |
| #5 | [004_billing.sql](004_billing.sql) | Plans, subscriptions, invoices, payments, provider events, idempotency | Gói, subscription, hóa đơn, thanh toán, sự kiện từ cổng, idempotency |
| #6 | [005_audit.sql](005_audit.sql) | Append-only audit log | Audit log chỉ cho thêm |

## Notes / Ghi chú

- The 41 package files are identical in `docs/recruitflow-database-v1-spec/` and `apps/api/database/specification/`. The README files of the subfolders were added later and are not part of the package.
  - VI: 41 file của gói giống hệt nhau ở `docs/recruitflow-database-v1-spec/` và `apps/api/database/specification/`. README của các thư mục con được thêm sau, không thuộc gói.
