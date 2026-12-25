# Codex task: review T4, re-check the T3 findings, verify T1–T4 / Task cho Codex: review T4, kiểm lại phát hiện T3, xác minh T1–T4

> Prepared by Claude Code on 2026-12-22 at the Project Owner's request. The Project Owner sends it to Codex. It follows `HANDOFF_CODEX_S05_T3.md` and Codex's report `tests/VERIFICATION_REPORT_T1_T3.md`. / Claude Code soạn ngày 2026-12-22 theo yêu cầu của Project Owner. Project Owner gửi cho Codex. Tiếp nối prompt T3 và báo cáo `VERIFICATION_REPORT_T1_T3.md` của Codex.

**VI — tóm tắt:** Codex (Moderator, skill S05) làm ba việc: (1) kiểm tra các phát hiện F-01 đến F-09 của lần trước đã được sửa đúng chưa; (2) review T4 (thành viên, chuyển Owner, lời mời) cùng các quyết định mới (billing chỉ của Owner T4-2a, ngoại lệ kiến trúc thứ hai E-2); (3) **tự chạy** toàn bộ test trên database tạm riêng (S05 phase B) bằng thông tin trong `apps/api/.env.test` mà Project Owner đã tạo và cho phép dùng. Codex không sửa code, test hay contract; chỉ ghi `VERIFIED` cho phần tự chạy có bằng chứng. Kết quả: báo cáo kèm khuyến nghị nghiệm thu T2, T3, T4.

---

## Prompt (copy below this line into Codex)

```text
$test-strategist

Run note: do the whole task in this single run (Parts 1, 2 and 3, then the report). Do not end your turn
between steps; end it only when the report file is written or a real blocker is reached.

Environment note (Windows): the shell is Windows PowerShell 5.1. Project files are UTF-8 without BOM, and
plain Get-Content shows their Vietnamese text as garbled characters. Always read text files with
Get-Content -Raw -Encoding UTF8 <path> (or another UTF-8 aware reader). The files themselves are valid.

Role: you are Codex, the Moderator of RecruitFlow (see AGENTS.md). Use the S05 Test Strategist skill.
Task: (1) re-check the fixes of your findings F-01..F-09 in tests/VERIFICATION_REPORT_T1_T3.md, (2) review
task T4 of apps/api and the decisions made since your last report, (3) run the automated tests yourself as
S05 phase B for T1..T4. Claude Code implemented everything; status is DRAFT; nothing of T4 is reviewed yet.

Read first, following AGENTS.md "Context Loading" (README of each folder first):
- apps/api/README.md: "Task status" table, untested list U-01..U-12 with its "Now" column, status log
- apps/api/tests/README.md (how to run, status log) and your report tests/VERIFICATION_REPORT_T1_T3.md
- apps/api/WORKFLOW.md §2 (T4 = MB-01, MB-02, MB-04, IV-01..IV-06), §6, §8 (WF-06..WF-09)
- apps/api/ARCHITECTURE.md §2 (two injected functions now: provisionDefaultStages, getMemberCapacity),
  §3 (auth additions), §7 (shared/http/paging.ts, DEV_MAIL_DIR)
- contracts/README.md status log from 2026-12-15 on, contracts/01 §3 (paging) and §7 (U-1..U-6),
  02 (matrix: billing is Owner-only since T4-2a), 03 (MB-01..MB-04, IV-01..IV-06), 07 (Q-09), 08, 09,
  io/identity-organization.md
- apps/api/database/grants/README.md (G-7) and runtime_role.sql
- apps/api/src/ (read only), mainly modules/organizations/members/, invitations/, access/,
  modules/billing/plan-access/entitlements.query.ts, modules/auth/ (readOptionalSession, markEmailVerified,
  findAccountIdByEmail), shared/http/paging.ts, config.ts, app.ts
- apps/api/tests/ (support/, integration/*.suite.ts, architecture/, unit/, manual/ T4 files)

Decisions since your last report (all Project Owner, recorded in the files above):
- T4-2a: billing (subscription.manage, payment.manage) belongs to the Owner only; Admin billing grants and
  MB-03 removed; billing_access_grants kept but unused; the API role has no privilege on it (G-7).
  This changed accepted T1 code (organizations/access), which is DRAFT again.
- T4-2b: ownership goes only to an active Admin; the old Owner becomes Admin.
- T4-3 (E-2): billing's getMemberCapacity is injected by app.ts into the invitation routers.
- T4-4: seats = active + suspended members (Owner included) + pending unexpired invitations; checked at
  IV-02 and IV-05 after locking the organization row; IV-05 also requires a trial or plan in force.
- T4-1, T4-5..T4-17: development file mailer (production refuses to start without an email provider),
  member rules (rank, never Owner/self/removed), list defaults, cursor paging, invitation link with the
  token after "#", display name defaults to the email, new account signed in at once, existing account must
  sign in with the invited email, accepting verifies the email.
- F-1: sign-out revokes any session not yet revoked, also an expired one (contract 03 ID-02 corrected).

Part 1 - re-check your findings:
- F-01 tests read only apps/api/.env.test (tests/support/env.ts; database tests too); F-02 same-server
  check before migrating; F-03 OR-04 body; F-04 rollback injection and OR-02 audit; F-07 denied privileges;
  F-08 seed README; F-09 cleanup guard. Say for each: fixed / partly / not fixed, with file and line.

Part 2 - review T4:
- Contract fit of the 9 endpoints and the decisions above; tenant isolation on every endpoint.
- Concurrency: seats counted under the organization row lock (two invitations for the last seat);
  membership rows locked in ID order (MB-02, MB-04); one active Owner after two transfers at once.
- IV-05: invitation row lock, plan and seat re-check, existing versus new account, reactivation of a
  removed member, no token in logs (the mailer writes it only to a file in DEV_MAIL_DIR).
- Paging (shared/http/paging.ts): cursor format and validation, limit + 1, ordering and comparison at
  millisecond precision (JavaScript dates have no microseconds).
- getMemberCapacity: falls back to plan_entitlements when no snapshot exists; assess this choice.
- Architecture: organizations still imports no billing or recruitment file; the injected functions follow
  ARCHITECTURE §2.

Part 3 - run (S05 phase B):
- The Project Owner has created apps/api/.env.test with test-only credentials and allows Codex and Claude Code
  to use it (2026-12-22): TEST_ADMIN_DATABASE_URL, DATABASE_URL, API_DATABASE_URL (local PostgreSQL).
  You do not need to print it: the test commands read it themselves. To check it, list only the variable
  names, for example: Select-String -Path apps/api/.env.test -Pattern '^[A-Z_]+=' | ForEach-Object { ($_.Line -split '=')[0] }
  Never copy a password or a full URL into your output, the report or any file. Do not read apps/api/.env.
  The real test of .env.test is running pnpm test:api; stop only if that command fails to connect.
- Run in apps/api: pnpm typecheck, pnpm test, pnpm test:api, RUN_SLOW_TESTS=1 pnpm test:api,
  pnpm db:test (DATABASE_URL in .env.test must name a database ending in _test), pnpm db:test:plan.
- Expected from Claude Code's runs: typecheck pass; 13/13; 92 pass + 2 skipped; 94/94; 29/29; 14/14.
  Report exact commands, counts, failures, and that every rf_api_*_test database was dropped.

Constraints:
- Do not change apps/api/src, tests, dev-inspect, migrations, seeds, grants, contracts or package.json.
  Write only the report below, its catalog row and status log row.
- Never use the Owner's databases except through .env.test as above; never read apps/api/.env.
- Do not run git. Do not read docs/ or zip_modules/ unless the Project Owner names a file.
- Mark VERIFIED only what you ran yourself with recorded evidence; never mark Project Owner acceptance.
  Separate facts you checked from assumptions.

Deliverable: apps/api/tests/VERIFICATION_REPORT_T1_T4.md, in English and Vietnamese (project rule), with:
1. Scope, sources read, environment (versions, database name pattern) and commands run.
2. Part 1 table: F-01..F-09, status, evidence.
3. Results per suite with counts and failures.
4. New findings (blocker / should fix / note), file and line, recommended action.
5. Recommendation to the Project Owner for each of T2, T3, T4: accept, accept after fixes, or not yet.
Add the file to the catalog and a status log row of apps/api/tests/README.md.

Finish with a short report: files written, commands run, results, findings, questions for the Project Owner.
```

## Before sending / Trước khi gửi

| # | EN | VI |
|---|---|---|
| 0 | **Gate:** send this prompt only after Codex's step 0 ([HANDOFF_CODEX_SYNC_CHECK.md](HANDOFF_CODEX_SYNC_CHECK.md)) concludes "recruitment_saas_test is up to date: YES" in `SYNC_CHECK_REPORT.md` | **Điều kiện:** chỉ gửi prompt này sau khi bước 0 của Codex kết luận "recruitment_saas_test is up to date: YES" trong `SYNC_CHECK_REPORT.md` |
| 1 | Create `apps/api/.env.test` with the three URLs (template in `.env.example`) and check that `pnpm test:api` passes on your machine | Tạo `apps/api/.env.test` với ba URL (mẫu trong `.env.example`) và chạy thử `pnpm test:api` trên máy bạn |
| 2 | `DATABASE_URL` in `.env.test` must name a database ending in `_test` (for `db:test`), for example `recruitment_saas_test` | `DATABASE_URL` trong `.env.test` phải trỏ tới database có tên kết thúc bằng `_test` |
| 3 | Tell Codex it may use `.env.test` (the prompt already says so) | Prompt đã ghi Codex được dùng `.env.test` |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-22 | Prompt | `DRAFT` | Claude Code | Written at the Project Owner's request; replaces `HANDOFF_CODEX_S05_T3.md` for the next Codex run; not yet sent / Soạn theo yêu cầu của Project Owner; thay prompt T3 cho lần chạy tới; chưa gửi |
| 2026-12-22 | Prompt sent / đã gửi | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Sent unchanged with `codex exec -s workspace-write` (codex-cli 0.179.0) after the Project Owner reported that Codex found `recruitment_saas_test` in sync with `recruitment_saas`. No `SYNC_CHECK_REPORT.md` file was found in the project; the step 0 result rests on the Owner's report / Gửi nguyên văn bằng `codex exec` sau khi Project Owner báo Codex xác nhận hai database đồng bộ. Không thấy file `SYNC_CHECK_REPORT.md`; kết quả bước 0 dựa trên báo cáo của Owner |
| 2026-12-22 | Environment note added at the top of the prompt / thêm ghi chú môi trường | `DRAFT` | Claude Code | First run stopped without work: Windows PowerShell 5.1 `Get-Content` showed the UTF-8 files as garbled text. The note asks Codex to read with `-Encoding UTF8`; the task itself is unchanged / Lần chạy đầu dừng vì PowerShell 5.1 đọc file UTF-8 thành ký tự rác; ghi chú yêu cầu đọc bằng `-Encoding UTF8`, nội dung công việc không đổi |
| 2026-12-22 | `.env.test` handling and single-run note / cách dùng `.env.test`, làm trọn một lượt | `DRAFT` | Claude Code | The Project Owner allowed Codex and Claude Code to use the internal test credentials. The third run had printed `.env.test` into its output and stopped; the prompt now says how to check it without printing passwords. Scratch logs with the output were deleted / Project Owner cho phép dùng thông tin nội bộ; lần chạy thứ ba in nội dung `.env.test` rồi dừng; prompt nay hướng dẫn kiểm mà không in mật khẩu; nhật ký tạm đã xóa |
