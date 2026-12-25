# Database migrations

`apps/api/database/migrations/`

**EN:** SQL run in numeric order by `db:migrate`.

**VI:** SQL chạy theo thứ tự số bằng `db:migrate`.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [000_database_foundation.sql](000_database_foundation.sql) | Enables the `pgcrypto` extension | Bật extension `pgcrypto` |
| #2 | [001_identity_organization.sql](001_identity_organization.sql) | Users, organizations, sessions, memberships, permissions, invitations; fixed slug trigger | User, tổ chức, session, thành viên, quyền, lời mời; trigger khóa slug |
| #3 | [002_recruitment.sql](002_recruitment.sql) | Pipeline stages, jobs, candidates, files, assignments, applications, history; append-only trigger | Stage, việc làm, ứng viên, file, phân công, hồ sơ, lịch sử; trigger chỉ cho thêm |
| #4 | [003_interview.sql](003_interview.sql) | Interviews, participants, feedback; submitted feedback is locked | Phỏng vấn, người tham gia, đánh giá; khóa đánh giá đã gửi |
| #5 | [004_billing.sql](004_billing.sql) | Plans, subscriptions, invoices, payments, provider events, idempotency | Gói, subscription, hóa đơn, thanh toán, sự kiện từ cổng, idempotency |
| #6 | [005_audit.sql](005_audit.sql) | Append-only audit log | Audit log chỉ cho thêm |
| #7 | [006_organization_access_controls.sql](006_organization_access_controls.sql) | Billing access per Admin, suspension reasons, first overdue grace | Quyền billing theo từng Admin, lý do tạm ngưng, ân hạn khi quá hạn lần đầu |
| #8 | [007_billing_changes_and_integrity.sql](007_billing_changes_and_integrity.sql) | Plan ranks and changes, invoice purpose, free trial, role ranks, user links, stage and status match | Thứ bậc và lịch đổi gói, mục đích hóa đơn, dùng thử, thứ bậc role, link tài khoản, khớp stage và status |

## Notes / Ghi chú

- Never edit an applied file: the runner compares checksums and stops. Add a new numbered migration.
  - VI: Không sửa file đã chạy: script so checksum và sẽ dừng. Hãy thêm migration số mới.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-01 | `000`–`005` | `DRAFT` | Codex | Codex implemented (RF-DB-001); the Project Owner ran `db:test` 16/16 on 2026-12-01; independent verification is still pending / Codex triển khai; Project Owner chạy `db:test` đạt 16/16; chưa có xác minh độc lập |
| 2026-12-04 | `006`, `007` | `DRAFT` | Claude Code (S04) | New install and upgrade with data give the same schema; `db:test` 29/29 on both; temporary cluster, now deleted; not run on the Owner's databases; waiting for Codex / cụm tạm, đã xóa; chưa chạy trên database của Owner; chờ Codex |

## Independent verification status log / Nhật ký xác minh độc lập

| Date / Ngày | Part / Phần | work_status | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-04 | 006–007 | DRAFT | Codex (S05) | A1/A2 passed; A3/A5/A6 remain inconclusive; findings F1 and F4: [report](../../../../.claude/codex-handoff/reports/VERIFICATION_REPORT_006_007.md) / A1/A2 đạt; A3/A5/A6 chưa kết luận; phát hiện F1, F4: xem báo cáo |

| 2026-12-04 | `000`–`007` | `DRAFT` | Project Owner decision, recorded by Claude Code / Quyết định của Project Owner, Claude Code ghi | The V1 database is considered complete and no more tests are planned, although Codex recommended fixing the scripts first. Not run on the Owner's databases yet / Coi database V1 là đủ và không làm thêm test, dù Codex khuyến nghị sửa script trước. Chưa chạy trên database của Owner |
| 2026-12-09 | `000`–`007` and seed on `recruitment_saas`, `recruitment_saas_test` / và seed trên hai database | `DRAFT` | Project Owner, recorded by Claude Code / Project Owner, Claude Code ghi | Reported by the Project Owner: migrations and seed ran on both databases. Claude Code did not connect to them; no evidence was shown / Project Owner báo đã chạy migration và seed trên cả hai database. Claude Code không kết nối tới; chưa có bằng chứng kèm theo |
