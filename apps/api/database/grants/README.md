# Runtime grants / Quyền runtime

`apps/api/database/grants/`

**EN:** Privileges of the API role `recruitflow_app`. The owner role `recruitflow_migrator` runs these files by hand; `db:migrate` does not read this folder.

**VI:** Quyền của role API `recruitflow_app`. Role sở hữu `recruitflow_migrator` chạy các file này bằng tay; `db:migrate` không đọc thư mục này.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [runtime_role.sql](runtime_role.sql) | Full privilege list for the 33 tables of `000`–`007`; revokes first, so it can run again | Danh sách quyền đầy đủ cho 33 bảng của `000`–`007`; thu hồi trước nên chạy lại được |

## Rules / Quy tắc

- Least privilege: only what the V1 endpoints of [contract 08](../../../../contracts/08-data-ownership.md) need. No `DELETE` where rows are soft-deleted; never `TRUNCATE`, `REFERENCES`, `TRIGGER`.
  - VI: Quyền tối thiểu: chỉ những gì endpoint V1 trong contract 08 cần. Không `DELETE` với dữ liệu xóa mềm; không bao giờ `TRUNCATE`, `REFERENCES`, `TRIGGER`.
- A new migration or a task that needs another privilege changes `runtime_role.sql` in the same task and adds a status log row.
  - VI: Migration mới hoặc task cần thêm quyền thì sửa `runtime_role.sql` trong cùng task và thêm dòng nhật ký.
- Run it on every database the API uses (`recruitment_saas`, and `recruitment_saas_test` when API tests use the runtime role).
  - VI: Chạy trên mọi database mà API dùng.

## Decisions / Quyết định

Principle: the API role gets only what V1 endpoints do at run time; platform work runs as the owner role through controlled scripts; read access is added only when a feature needs it. Accepted by the Project Owner on 2026-12-09. / Nguyên tắc: role API chỉ có quyền cho việc endpoint V1 làm lúc chạy; việc của nền tảng chạy bằng role sở hữu qua script có kiểm soát; quyền đọc chỉ thêm khi có tính năng cần. Project Owner duyệt ngày 2026-12-09.

| ID | Decision EN | Quyết định VI |
|---|---|---|
| G-1 | `organization_suspensions`: `SELECT` only; platform scripts write it as the owner role | Chỉ `SELECT`; script của nền tảng ghi bằng role sở hữu |
| G-2 | `audit_logs`: `INSERT` only until a feature to view the audit is approved | Chỉ `INSERT` cho tới khi có tính năng xem audit được duyệt |
| G-3 | `plans`, `plan_entitlements`: `SELECT` only; plan scripts (G-08) run as the owner role | Chỉ `SELECT`; script quản lý gói chạy bằng role sở hữu |
| G-4 | `DELETE` only on `pipeline_stages`, `subscription_entitlements`, `idempotency_records`; other tables are soft-deleted | `DELETE` chỉ ở ba bảng này; bảng khác xóa mềm |
| G-5 | Each task plan names the privileges it adds; this file changes in the same task, with a status log row | Kế hoạch mỗi task nêu quyền cần thêm; sửa file này trong cùng task, kèm dòng nhật ký |
| G-6 | Run the file on `recruitment_saas_test` when API tests resume (WF-05) | Chạy file trên `recruitment_saas_test` khi test API được làm lại |
| G-7 | `billing_access_grants`: no privilege for the API role. Billing belongs to the Org Owner only (T4-2a, Project Owner, 2026-12-15); the table of `006` stays, unused in V1 | `billing_access_grants`: role API không có quyền nào. Chỉ Org Owner quản lý billing (T4-2a, Project Owner, 2026-12-15); bảng của `006` giữ lại, không dùng trong V1 |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-09 | `runtime_role.sql` | `DRAFT` | Claude Code (S04) | Written from contract 08 and migrations `000`–`007`, saved on the Project Owner's approval. Not run by Claude Code; not run on a database yet / Soạn từ contract 08 và migration, lưu theo duyệt của Project Owner. Claude Code không chạy; chưa chạy trên database nào |
| 2026-12-09 | `runtime_role.sql` on / trên `recruitment_saas` | `DRAFT` | Project Owner, recorded by Claude Code / Project Owner, Claude Code ghi | Reported by the Project Owner: the grants were run for `recruitflow_app`. No query result shown yet / Project Owner báo đã chạy cấp quyền cho `recruitflow_app`. Chưa có kết quả truy vấn kèm theo |
| 2026-12-09 | `runtime_role.sql`: G-1 | `DRAFT` | Claude Code (S04) | Project Owner approved G-1 to G-6. `organization_suspensions` now `SELECT` only; the file must be run again on `recruitment_saas` / Project Owner duyệt G-1 đến G-6. `organization_suspensions` nay chỉ `SELECT`; cần chạy lại file trên `recruitment_saas` |
| 2026-12-10 | `runtime_role.sql` (with G-1 / có G-1) on / trên `recruitment_saas` | `DRAFT` | Project Owner, recorded by Claude Code / Project Owner, Claude Code ghi | Reported by the Project Owner: run again in pgAdmin. No check result shown yet / Project Owner báo đã chạy lại bằng pgAdmin. Chưa có kết quả kiểm tra kèm theo |
| 2026-12-15 | `runtime_role.sql`: G-7, no privilege on `billing_access_grants` / không cấp quyền | `DRAFT` | Claude Code (S04) | Project Owner decision T4-2a. Not run on the Owner's databases yet: rerun the file there / Chưa chạy trên database của Owner: cần chạy lại file |
| 2026-12-16 | `runtime_role.sql` with G-7 on the Owner's database / có G-7 trên database của Owner | `DRAFT` | Project Owner run, recorded by Claude Code / Project Owner chạy, Claude Code ghi | Owner reports the file ran and the check query returned 32 rows (no `billing_access_grants`) / Owner báo đã chạy xong, câu kiểm tra ra 32 dòng |
