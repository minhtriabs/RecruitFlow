# Database scripts

`apps/api/database/scripts/`

**EN:** Node.js scripts for migration and seeding. They refuse non-local hosts and production names.

**VI:** Script Node.js để migrate và seed. Từ chối host không phải local và tên production.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [database-config.js](database-config.js) | Reads `DATABASE_URL`, safety checks, shared lock | Đọc `DATABASE_URL`, kiểm tra an toàn, khóa dùng chung |
| #2 | [migrate.js](migrate.js) | Checks every file against the ledger, then applies new migrations; `--check` only reports | Đối chiếu mọi file với sổ, rồi chạy migration mới; `--check` chỉ báo cáo |
| #3 | [organization-pipeline.js](organization-pipeline.js) | Creates the default stages inside the caller's transaction | Tạo stage mặc định trong transaction của nơi gọi |
| #4 | [migration-plan.js](migration-plan.js) | The checks and the checksum used by `migrate.js`; no database access | Phần kiểm tra và checksum mà `migrate.js` dùng; không truy cập database |
| #5 | [seed.js](seed.js) | Applies the global seeds `001` (permissions) and `003` (plans) in one transaction; requires `000`–`007` | Chạy seed chung `001` (quyền) và `003` (gói) trong một transaction; yêu cầu đã có `000`–`007` |

## `db:migrate`

| Command, from `apps/api` / Lệnh, chạy từ `apps/api` | EN | VI |
|---|---|---|
| `npm run db:migrate -- --check` | Reports what would run. Read-only connection; does not try the SQL | Báo file nào sẽ chạy. Kết nối chỉ đọc; không chạy thử SQL |
| `npm run db:migrate` | Same checks, then applies the new files in order | Kiểm tra như trên, rồi chạy file mới theo thứ tự |

| Output / Kết quả | Meaning EN | Ý nghĩa VI |
|---|---|---|
| `SKIP` | Already applied and unchanged | Đã chạy, còn nguyên |
| `PENDING` | New; would run (`--check` only) | File mới, sẽ chạy (chỉ với `--check`) |
| `APPLIED` | Ran and was recorded | Đã chạy và ghi sổ |
| `ERROR ... content changed` | Edited after it was applied: restore it, add a new migration | Bị sửa sau khi chạy: trả lại nội dung cũ, thêm migration mới |
| `ERROR ... renamed` or `file is missing` | Restore the old name or the file | Trả lại tên cũ hoặc khôi phục file |
| `ERROR ... comes before` or `already used` | Use the next free number | Dùng số kế tiếp còn trống |
| `ERROR ... same content` | Remove the copy of an applied file | Xóa bản sao của file đã chạy |
| `ERROR ... file name` | Use a name like `006_short_name.sql` | Đặt tên theo mẫu `006_short_name.sql` |

- Any `ERROR` stops the run before the first new file. / Có `ERROR` là dừng trước khi chạy file mới nào.
- Checksums ignore the difference between LF and CRLF. Never edit the ledger. / Checksum không phân biệt LF và CRLF. Không sửa sổ bằng tay.
- The runner waits up to 60 seconds for another migration or seed, and 10 seconds for a locked table. / Chờ tối đa 60 giây nếu có migrate hoặc seed khác, 10 giây nếu bảng bị khóa.
- Not detected: changes made directly in the database, and a migration file that contains its own `COMMIT`. / Không phát hiện: thay đổi trực tiếp trong database và file migration tự chứa `COMMIT`.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-01 | All scripts / Mọi script | `DRAFT` | Codex | Codex implemented (RF-DB-001); the Project Owner ran `db:test` 16/16 on 2026-12-01; independent verification is still pending / Codex triển khai; Project Owner chạy `db:test` đạt 16/16; chưa có xác minh độc lập |
| 2026-12-04 | `migrate.js`, `migration-plan.js` | `DRAFT` | Claude Code (S04) | 14/14 `db:test:plan`; 15 end-to-end scenarios and `db:test` 16/16 in a temporary cluster, now deleted; not run on the Owner's databases; waiting for Codex / 14/14 `db:test:plan`; 15 tình huống chạy thật và `db:test` 16/16 trên cụm tạm, đã xóa; chưa chạy trên database của Owner; chờ Codex |
| 2026-12-04 | `seed.js`: requires `000`–`007` / yêu cầu `000`–`007` | `DRAFT` | Claude Code (S04) | Refuses when `006`, `007` are missing; temporary cluster, now deleted; not run on the Owner's databases; waiting for Codex / cụm tạm, đã xóa; chưa chạy trên database của Owner; chờ Codex |
| 2026-12-10 | `seed.js`: also runs `003_plans.sql` / chạy thêm `003_plans.sql` | `DRAFT` | Claude Code (S04) | Temporary PostgreSQL 18 cluster (deleted): seed twice → 6 plans, 18 entitlements; `db:test` 29/29, `db:test:plan` 14/14; not run on the Owner's databases / Cụm tạm (đã xóa): seed hai lần → 6 gói, 18 quyền lợi; `db:test` 29/29, `db:test:plan` 14/14; chưa chạy trên database của Owner |

## Independent verification status log / Nhật ký xác minh độc lập

| Date / Ngày | Part / Phần | work_status | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-04 | migrate.js, migration-plan.js, seed.js | DRAFT | Codex (S05) | Check-only and unknown-option checks passed; A7/A10 incomplete; findings F1–F3: [report](../../../../.claude/codex-handoff/reports/VERIFICATION_REPORT_006_007.md) / Check-only và tùy chọn lạ đạt; A7/A10 chưa đủ; phát hiện F1–F3: xem báo cáo |

