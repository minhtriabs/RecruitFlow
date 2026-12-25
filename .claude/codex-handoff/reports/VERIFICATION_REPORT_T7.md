# T7 Verification Report / Báo cáo xác minh T7

## Scope and evidence / Phạm vi và bằng chứng

**EN:** Reviewed AP-01..AP-09, DB-01, and the JB-07 T7-4 change against the approved 2026-12-25 decisions. Sources included the API task status, test and manual-test catalogs, T7 manual map sections ⑫/⑬ and JB-07 row ⑧, contracts 02 and 04, API workflow and architecture rules, and the requested recruitment source and test suites. Automated execution was authorized using `.env.test`; `.env` was not read. No source, test, contract, migration, seed, grant, or package file was changed.

**VI:** Đã review AP-01..AP-09, DB-01 và thay đổi JB-07 theo T7-4 đối chiếu quyết định được duyệt ngày 2026-12-25. Nguồn gồm trạng thái task API, danh mục test và test thủ công, map T7 mục ⑫/⑬ và dòng JB-07 mục ⑧, contract 02 và 04, workflow và quy tắc kiến trúc API, cùng source/test recruitment được yêu cầu. Được phép chạy test tự động với `.env.test`; không đọc `.env`. Không sửa source, test, contract, migration, seed, grant hoặc package.

Environment: Windows PowerShell 5.1, workspace `apps/api`. Commands run:

| Command / Lệnh | Result / Kết quả |
|---|---|
| `pnpm typecheck` | PASS, exit 0 |
| `pnpm test` | BLOCKED: Node test runner child process `spawn EPERM`; 0 tests executed, 3 test files failed to start |
| `pnpm test:api` | BLOCKED: `spawn EPERM`; 0 tests executed, runner file failed to start |
| `$env:RUN_SLOW_TESTS='1'; pnpm test:api` | BLOCKED: same `spawn EPERM`; no retry made |
| `pnpm db:test` | PASS, 29/29, 0 failures |
| `pnpm db:test:plan` | PASS, 14/14, 0 failures |

**VI:** Môi trường Windows PowerShell 5.1 trong `apps/api`. Hai lệnh test Node bị chặn do tạo tiến trình con trả `spawn EPERM`; không có test nào thực sự chạy ở hai lệnh đó và không thử lại. Typecheck và hai nhóm database đạt như bảng.

Database cleanup query: not run. The integration runner could not start, so no runner-created database is evidenced. Sandbox did not permit/establish a separate read-only `pg_database` check; remaining `rf_api_*_test` databases are unknown.

## Review findings / Phát hiện review

**Review status: INCONCLUSIVE.** The contracts and architecture constraints reviewed specify correct expected behaviors, but implementation-level lock ordering, tenant predicates, and SQL consistency could not be fully assessed from the bounded source excerpts available in this run. The test suites that would provide independent behavioral evidence did not start.

1. **Blocker — verification environment.** `pnpm test`, regular and slow `pnpm test:api` did not execute because `node --test` could not spawn child processes (`spawn EPERM`). Re-run in an environment that permits Node child processes. Do not interpret these as product test failures.
2. **Should fix — required review evidence incomplete.** The full requested review of AP lock sequences versus JB-05/JB-07/CD-05, PL-03, READ-03, tenant isolation on each query, and reuse/consistency of `scopeCondition`, `applicationInScope`, and `scopeParams` lacks sufficient recorded source evidence here. Capture exact source findings and line references in the follow-up review before acceptance.
3. **Note — manual assertions remain unverified.** The manual README records U-19: Postman T7 request body assertions were not run in Postman. The 23/23 replay evidence in its status log checks HTTP statuses/IDs, not Postman assertion scripts.
4. **Note — database cleanup unknown.** No live query of `pg_database` was performed; cleanup of any `rf_api_*_test` database is unverified.

## Decision coverage / Đối chiếu quyết định

The approved decisions establish AP-05 required reason (≤500), AP-06 optional reason; hiring via AP-09 `/hire` with `application.move_stage`; AP-04 only enabled `active` targets and same-current-stage/current-version no-write success; ended-state conflict behavior; no changes to scheduled interviews of ended applications; active-application-only interview summaries; no headcount check and open job on hire; cursor paging, caller interview scope, DB-01 content/no cache; source limit/null normalization; audit metadata excludes reasons; AP-08 job/candidate/duplicate guards and stage fallback; no Q-15 check of other hired applications; out-of-scope 404. These are the review criteria, not claims that every implementation branch passed independent tests.

**VI:** Các quyết định được duyệt là tiêu chí review; do kiểm tra source và test bị giới hạn, báo cáo không khẳng định mọi nhánh triển khai đã đạt.

## Recommendation / Kiến nghị

**Not yet.** Do not recommend T7 acceptance on this evidence. First obtain a complete source-level review with file/line evidence for the specified lock order, tenant isolation, READ-03, architecture rules, and shared-scope SQL, then run the blocked suites in an environment that allows child processes and check disposable database cleanup. This is not Project Owner acceptance or a `VERIFIED` status.

**Chưa nên nghiệm thu.** Cần hoàn tất review source có dẫn file/dòng cho thứ tự khóa, tenant isolation, READ-03, quy tắc kiến trúc và SQL phạm vi dùng chung; sau đó chạy các suite bị chặn trong môi trường cho phép tiến trình con và kiểm tra database tạm đã dọn. Đây không phải nghiệm thu của Project Owner hoặc trạng thái `VERIFIED`.
