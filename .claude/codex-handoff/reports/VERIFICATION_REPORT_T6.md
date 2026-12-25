# T6 verification report / Báo cáo xác minh T6

## Scope and evidence / Phạm vi và bằng chứng

**EN.** Reviewed CD-01..CD-06, CF-01..CF-04 and T6-17/JB-07 against the 2026-12-23 decisions and the requested API architecture, database, seed, test, and manual-check sources. Reviewed candidate and file module implementations, job restore logic, billing entitlement access, fixtures, HTTP/test server, integration suites, and unit tests. No implementation or tests were changed.

**VI.** Đã review CD-01..CD-06, CF-01..CF-04 và T6-17/JB-07 theo quyết định ngày 2026-12-23 cùng các nguồn kiến trúc API, database, seed, test và kiểm tra thủ công được yêu cầu. Đã xem implementation ứng viên/file, logic khôi phục job, entitlement billing, fixture, HTTP/test server, integration suite và unit test. Không sửa implementation hoặc test.

**Environment and commands / Môi trường và lệnh:** Windows PowerShell 5.1, `apps/api`, `.env.test` test setup; `.env` was not read. My commands: `pnpm typecheck` PASS; `pnpm db:test` PASS 29/29; `pnpm db:test:plan` PASS 14/14. `pnpm test` and `pnpm test:api` were run by the Project Owner on 2026-12-24: 19/19 and 152 pass, 0 fail, 2 skipped, 42 suites (154 total). `RUN_SLOW_TESTS=1 pnpm test:api` was not run. S-10 and C-4 therefore remain unverified in this run. No secrets or database URLs are recorded here.

**Môi trường và lệnh:** Windows PowerShell 5.1, `apps/api`, cấu hình test `.env.test`; không đọc `.env`. Lệnh tôi chạy: `pnpm typecheck` PASS; `pnpm db:test` PASS 29/29; `pnpm db:test:plan` PASS 14/14. `pnpm test` và `pnpm test:api` do Project Owner chạy ngày 2026-12-24: 19/19 và 152 đạt, 0 lỗi, 2 bỏ qua, 42 suite (154 tổng). Chưa chạy `RUN_SLOW_TESTS=1 pnpm test:api`; vì vậy S-10 và C-4 chưa được xác minh trong lượt này. Không ghi secret hoặc URL database.

## Results / Kết quả

| Evidence / Bằng chứng | Result / Kết quả | Executor / Người chạy |
|---|---|---|
| `pnpm typecheck` | PASS | Codex, this run / Codex, lượt này |
| `pnpm test` | 19 pass, 0 fail | Project Owner, 2026-12-24 |
| `pnpm test:api` | 42 suites; 152 pass, 0 fail, 0 cancelled, 2 skipped, 0 todo; 10,227.9915 ms | Project Owner, 2026-12-24 |
| `RUN_SLOW_TESTS=1 pnpm test:api` | Not run; S-10 and C-4 absent | — |
| `pnpm db:test` | 29/29 pass | Codex, this run / Codex, lượt này |
| `pnpm db:test:plan` | 14/14 pass | Codex, this run / Codex, lượt này |

Database cleanup: the tests README documents that each disposable `rf_api_<random>_test` database is dropped after the run. A read-only live query could not be executed in this sandbox, so cleanup is not independently confirmed. / Dọn database: README test ghi rằng database tạm được xóa sau mỗi lượt. Sandbox không cho thực hiện truy vấn live chỉ đọc, nên chưa xác nhận độc lập việc dọn.

## Review findings / Phát hiện review

### Blocker / Chặn

None found in the reviewed code paths. / Không phát hiện trong các luồng code đã review.

### Should fix / Nên sửa

None established from the reviewed evidence. The slow concurrency cases are missing execution evidence, not an established implementation defect. / Chưa xác lập lỗi cần sửa từ bằng chứng review. Hai ca concurrency chậm thiếu bằng chứng chạy, chưa phải lỗi implementation đã xác lập.

### Notes and residual gaps / Ghi chú và khoảng trống

- **Concurrency:** candidate archive uses candidate `FOR UPDATE` before checking active applications; JB-07 locks applications then candidate rows `FOR SHARE`. This is consistent with the intended serialization: if JB-07 holds the application first, archive waits and then sees the restored active application; if archive wins first, JB-07 later skips it. CF-01 locks organization before candidate share; CF-03 candidate share then file update. Slow S-10/C-4 cases remain unrun by Codex and Owner. / **Đồng thời:** archive khóa candidate `FOR UPDATE` trước khi đếm application active; JB-07 khóa application rồi candidate `FOR SHARE`. Thứ tự này tuần tự hóa như mong đợi. CF-01 khóa organization rồi candidate share; CF-03 candidate share rồi file update. S-10/C-4 chưa được Codex hoặc Owner chạy.
- T6 unit and integration test results are Owner evidence; no claim of independent verification is made for those runs. No live database query confirmed the disposable-database cleanup. / Kết quả unit và integration là bằng chứng do Owner cung cấp; không nhận là xác minh độc lập. Chưa có truy vấn database live xác nhận cleanup.

## Recommendation / Đề xuất

**Accept after fixes / Chấp nhận sau khi hoàn tất:** T6 has no identified blocker or established should-fix finding in the reviewed paths, and the reported regular suites pass. Before acceptance, run `RUN_SLOW_TESTS=1 pnpm test:api` to obtain S-10 and C-4 evidence and perform the requested read-only `pg_database` check for remaining `rf_api_%_test` databases. Current results are split: typecheck and both DB suites are Codex-run evidence; 19/19 unit and 152 pass + 2 skipped API results are Project Owner-run evidence; slow cases and cleanup query are missing. This recommendation is not Owner acceptance and does not mark T6 `VERIFIED`.

**Chấp nhận sau khi hoàn tất:** T6 không có blocker hoặc phát hiện cần sửa đã xác lập trong các luồng đã review; các suite thường được báo cáo là đạt. Trước khi nghiệm thu, chạy `RUN_SLOW_TESTS=1 pnpm test:api` để có bằng chứng S-10 và C-4, đồng thời truy vấn chỉ đọc `pg_database` để kiểm tra database `rf_api_%_test` còn lại. Bằng chứng hiện chia rõ: typecheck và hai suite DB do Codex chạy; unit 19/19 và API 152 đạt + 2 bỏ qua do Project Owner chạy; ca chậm và truy vấn cleanup còn thiếu. Đây không phải nghiệm thu của Owner và không ghi T6 `VERIFIED`.
