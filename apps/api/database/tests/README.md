# Database tests

`apps/api/database/tests/`

**EN:** Integration tests run by `db:test`, only on a local database whose name ends in `_test`. Migration checks run by `db:test:plan`, without a database.

**VI:** Test tích hợp chạy bằng `db:test`, chỉ trên database local có tên kết thúc bằng `_test`. Test phần kiểm tra migration chạy bằng `db:test:plan`, không cần database.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [database.integration.test.js](database.integration.test.js) | 29 tests: structure, tenant keys, uniqueness, immutability, rules of `006` and `007`, seeds | 29 test: cấu trúc, khóa tenant, tính duy nhất, bất biến, quy tắc của `006` và `007`, seed |
| #2 | [migration-plan.test.js](migration-plan.test.js) | 14 tests: changed, missing, renamed, copied, misnumbered or misnamed migrations; LF and CRLF | 14 test: migration bị sửa, mất, đổi tên, sao chép, sai số, sai tên; LF và CRLF |
| #3 | [TEST_CASES.md](TEST_CASES.md) | Every test case: steps and expected result, run by command or by hand, and the missing ones | Đặc tả mọi test case: các bước và kết quả mong đợi, chạy bằng lệnh hoặc chạy tay, và case còn thiếu |

## Notes / Ghi chú

- The first test fixes the number of tables, constraints, triggers and migrations. A new migration must update it.
  - VI: Test đầu tiên ghi cứng số bảng, constraint, trigger và migration. Thêm migration phải cập nhật test này.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-01 | 16 tests | `DRAFT` | Codex | Codex implemented (RF-DB-001); the Project Owner ran `db:test` 16/16 on 2026-12-01; independent verification is still pending / Codex triển khai; Project Owner chạy `db:test` đạt 16/16; chưa có xác minh độc lập |
| 2026-12-04 | `migration-plan.test.js` | `DRAFT` | Claude Code (S04) | 14/14, run by the author; waiting for Codex / 14/14, người triển khai tự chạy; chờ Codex |
| 2026-12-04 | `database.integration.test.js`: 13 new tests / 13 test mới | `DRAFT` | Claude Code (S04) | 29/29; temporary cluster, now deleted; not run on the Owner's databases; waiting for Codex / cụm tạm, đã xóa; chưa chạy trên database của Owner; chờ Codex |
| 2026-12-04 | `TEST_CASES.md`; tests run again / chạy lại test | `DRAFT` | Claude Code (S04) | 29/29 and 14/14 in a temporary cluster, now deleted. 31 of 56 rules of `006`, `007` have no behavior test; 4 script problems found, not fixed / 29/29 và 14/14 trên cụm tạm, đã xóa. 31/56 quy tắc của `006`, `007` chưa có test hành vi; phát hiện 4 vấn đề ở script, chưa sửa |
| 2026-12-10 | TC-D12: checks the plan catalog of seed `003` instead of 0 plans / kiểm tra danh mục gói của seed `003` thay cho 0 gói | `DRAFT` | Claude Code (S04) | Temporary PostgreSQL 18 cluster (deleted): seed twice → 6 plans, 18 entitlements; `db:test` 29/29, `db:test:plan` 14/14; not run on the Owner's databases / Cụm tạm (đã xóa): seed hai lần → 6 gói, 18 quyền lợi; `db:test` 29/29, `db:test:plan` 14/14; chưa chạy trên database của Owner |

## Independent verification status log / Nhật ký xác minh độc lập

| Date / Ngày | Part / Phần | work_status | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-04 | Database tests and coverage | DRAFT | Codex (S05) | PostgreSQL 18 verify_test: db:test 29/29 and db:test:plan 14/14; gaps TC-N01–N15 and A3/A5/A6/A7/A10/A11 remain; [report](../../../../.claude/codex-handoff/reports/VERIFICATION_REPORT_006_007.md) / db:test 29/29, db:test:plan 14/14; còn khoảng trống TC-N01–N15 và A3/A5/A6/A7/A10/A11; xem báo cáo |
| 2026-12-20 | `database.integration.test.js` reads `apps/api/.env.test` instead of `.env` (F-01) / đọc `.env.test` thay cho `.env` | `DRAFT` | Claude Code (S04) | 29/29 on a temporary cluster (deleted); put `DATABASE_URL` of a `_test` database in `.env.test` or the shell / Đạt 29/29; đặt `DATABASE_URL` của database `_test` trong `.env.test` hoặc shell |
| 2026-12-23 | `database.integration.test.js` and `TEST_CASES.md` TC-D13, TC-D29, TC-U01: seed counts 38/137; `job.reopen`, `application.restore` for Owner, Admin, Recruiter; `application.restore` no longer reserved (T5-19b) / cập nhật số đếm seed và quyền dự trữ | `DRAFT` | Claude Code (S04) | 29/29 on a disposable database made with `.env.test` (dropped). On `recruitment_saas_test` the count check fails (37/131) until the Project Owner re-runs `db:seed` there / 29/29 trên database dùng một lần; trên `recruitment_saas_test` sẽ trượt ca đếm cho tới khi Project Owner chạy lại `db:seed` |
| 2026-12-23 | `database.integration.test.js` and `TEST_CASES.md` TC-D29, TC-U01: seed counts 39/141; `candidate.notes.view` for Owner, Admin, Recruiter, Hiring Manager (T6-1) / cập nhật số quyền và quyền mới | `DRAFT` | Claude Code (S04) | `db:test` 29/29 on a disposable `rf_api_*_test` database (dropped afterwards). On the Owner's `recruitment_saas_test` the run fails only this count (38/137) until `pnpm db:seed` is run there; every test of that file runs inside `BEGIN`/`ROLLBACK`, so the run left no rows / 29/29 trên database dùng một lần; trên `recruitment_saas_test` của Owner chỉ lệch số này cho tới khi chạy `db:seed`; mọi test chạy trong `BEGIN`/`ROLLBACK`, không để lại dữ liệu |
