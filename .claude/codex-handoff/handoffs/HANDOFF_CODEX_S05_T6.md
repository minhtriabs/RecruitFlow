# Codex task: review and verify T6 / Task cho Codex: review và xác minh T6

> Prepared by Claude Code on 2026-12-23 after implementing T6. The Project Owner decides when to send it. / Claude Code soạn ngày 2026-12-23 sau khi triển khai T6. Project Owner quyết định khi nào gửi.

**VI — tóm tắt:** Codex (Moderator, skill S05) review T6 (10 endpoint ứng viên và file, quyết định T6-1..T6-17, Q-15) và tự chạy test tự động (phase B). Codex chỉ viết báo cáo `tests/VERIFICATION_REPORT_T6.md`, không sửa code. Trước khi gửi, Project Owner cần chạy `pnpm install` (dependency mới `multer`) và `pnpm db:seed` trên `recruitment_saas_test`, vì seed `001` đã đổi (39 quyền, 141 ánh xạ). Ở T5, Codex chỉ chạy được test khi không dùng sandbox (lựa chọn B); lần này có thể cần như vậy.

---

## Prompt (copy below this line into Codex)

```text
$test-strategist

Run note: do the whole task in this single run (Parts 1 and 2, then the report). Do not end your turn
between steps; end it only when the report file is written or a real blocker is reached.

Environment note (Windows): the shell is Windows PowerShell 5.1. Project files are UTF-8 without BOM, and
plain Get-Content shows their Vietnamese text as garbled characters. Always read text files with
Get-Content -Raw -Encoding UTF8 <path> (or another UTF-8 aware reader). The files themselves are valid.

Role: you are Codex, the Moderator of RecruitFlow (see AGENTS.md). Use the S05 Test Strategist skill.
Task: (1) review task T6 of apps/api (CD-01..CD-06, CF-01..CF-04, and the JB-07 change of T6-17) against the
approved decisions, (2) run the automated tests yourself as S05 phase B. Claude Code implemented T6; status is
DRAFT; nothing of T6 is reviewed yet. T1..T5 were accepted by the Project Owner.

Read first, following AGENTS.md "Context Loading" (README of each folder first):
- apps/api/README.md: "Task status", untested list (U-16..U-18), status log
- apps/api/tests/README.md, tests/manual/README.md ("How to run T6"), tests/manual/TEST_API_POSTMAN_MAP.md ⑩ ⑪
  and the T6-17 rows of ⑧
- apps/api/WORKFLOW.md §2 (T6 = 10 endpoints), apps/api/ARCHITECTURE.md §2, §3 (T6 additions), §7 (environment)
- contracts/README.md status log from 2026-12-23 on; contracts/04-recruitment.md (CD and CF rows, candidate status,
  section "T6 decisions" T6-1..T6-17, the Q-15 note); io/recruitment.md; 02 (candidate.notes.view); 06 G-4;
  07 Q-03, Q-04, Q-11, Q-15; 08; 09
- apps/api/database/seeds/README.md and seeds/001 (T6-1), database/tests/README.md
- apps/api/src/ (read only): modules/recruitment/candidates/, modules/recruitment/jobs/jobs.repository.ts
  (restoreClosedApplications, listStillClosedByJob) and jobs.service.ts (reopenJob),
  modules/billing/plan-access/entitlements.query.ts (getFileStorageLimit), config.ts
- apps/api/tests/ (support/fixtures.ts T6 part, support/http.ts, support/test-server.ts,
  integration/candidates.suite.ts, integration/candidate-files.suite.ts, the T6-17 part of integration/jobs.suite.ts,
  unit/candidate-files.test.ts, unit/errors-and-config.test.ts)

Decisions to check (Project Owner, 2026-12-23, recorded in contracts/04 "T6 decisions"):
- T6-1 (Q-03): candidate.notes.view for Owner, Admin, Recruiter, Hiring Manager; without it `notes` is left out
  of every candidate answer (not null), and sending notes is 403. CD-01 never searches notes.
- Scope (contract 02 §3): Hiring Manager sees candidates with an application to an assigned job; Interviewer
  candidates of own interviews (READ-03); CD-01 latestApplication and the jobId/stageId filters use only
  applications inside the caller's scope; out of scope 404.
- T6-2 (Q-04): CD-05 locks the candidate row, then refuses with 409 while any application is active.
- T6-3, T6-14: CD-06 restore; archive/restore to the current state with the current version → 200, nothing written.
- T6-4: an archived candidate is read-only (CD-04, CF-01, CF-03 → 409); CD-03, CF-02, CF-04 still work.
- T6-5, T6-6 (Q-11): local-disk storage behind an interface; production refuses to start; CF-02 answers a
  5-minute HMAC-signed path to CF-04, which still needs session, membership, plan, permission and scope.
- T6-7, T6-8: multer, one part `file`; PDF or DOCX from the bytes and the extension; 10 MB; not multipart 400,
  above 10 MB 413, other cases 422 on `file`.
- T6-9, T6-10: candidate_files.storage_mb (active files only) checked before storing and again under the
  organization row lock; bytes stored outside the transaction (TX-05) and removed if the transaction fails
  (TX-04); CF-03 keeps the row as deleted and removes the bytes after the commit.
- T6-13: audit actions and metadata without names, contacts, notes or file names.
- T6-17 and C1: JB-07 restores only applications of active candidates (candidate rows locked in share mode);
  skipped ones stay rejected and are listed as skippedApplicationIds in the job.reopened audit. AP-08 (T7) will
  need an active candidate.
- Q-15: no check of other hired applications anywhere.

Part 1 - review:
- Contract fit of the 10 endpoints and the decisions above; tenant isolation on every query.
- Concurrency and locks: CF-01 lock order (organization, then candidate share); CD-05 (candidate for update,
  then count) against JB-07 (applications for update, candidates for share); CF-03 (candidate share, file for update).
- File handling: storage key never derived from client input; file name cleaning; Content-Disposition;
  signature check (constant-time, bound to organization, file, expiry); behaviour when multer rejects a body.
- Architecture: MOD-01..MOD-04, SHR-01, TX-02 still pass; billing imported only through its index.ts.
- Seed 001 change and database test updates (39 permissions, 141 mappings).

Part 2 - run (S05 phase B):
- apps/api/.env.test is allowed (Project Owner, 2026-12-22). Never print or copy a password, a secret or a full
  URL. Do not read apps/api/.env. The tests set their own FILE_URL_SECRET and file folder.
- Run in apps/api: pnpm typecheck, pnpm test, pnpm test:api, RUN_SLOW_TESTS=1 pnpm test:api, pnpm db:test,
  pnpm db:test:plan.
- Expected from Claude Code's runs: typecheck pass; 19/19; 152 pass + 2 skipped; 154/154; 29/29 (on a database
  seeded with the new seed 001); 14/14. If db:test fails only on the counts 38/137, recruitment_saas_test was
  not re-seeded: report it as an environment issue, not a code defect.
  Report exact commands, counts, failures, and that every rf_api_*_test database was dropped (a read-only query
  of pg_database for names like 'rf_api_%_test' is enough).

Constraints:
- Do not change apps/api/src, tests, dev-inspect, migrations, seeds, grants, contracts or package.json.
  Write only the report below, its catalog row and status log row.
- Do not run git. Do not read docs/ or zip_modules/ unless the Project Owner names a file.
- Mark VERIFIED only what you ran yourself with recorded evidence; never mark Project Owner acceptance.

Deliverable: apps/api/tests/VERIFICATION_REPORT_T6.md, in English and Vietnamese (project rule), with:
1. Scope, sources read, environment and commands run.
2. Results per suite with counts and failures.
3. Findings (blocker / should fix / note), file and line, recommended action.
4. Recommendation to the Project Owner for T6: accept, accept after fixes, or not yet.
Add the file to the catalog and a status log row of apps/api/tests/README.md.

Finish with a short report: files written, commands run, results, findings, questions for the Project Owner.
```

## Before sending / Trước khi gửi

| # | EN | VI |
|---|---|---|
| 1 | Run `pnpm install` in the repository (new dependency `multer`) | Chạy `pnpm install` (dependency mới `multer`) |
| 2 | Run `pnpm db:seed` on `recruitment_saas_test` (and on `recruitment_saas`): seed `001` now has `candidate.notes.view` (T6-1). Without it `db:test` fails on the counts | Chạy `pnpm db:seed` trên `recruitment_saas_test` (và `recruitment_saas`): seed `001` có thêm `candidate.notes.view`. Không chạy thì `db:test` trượt ca đếm |
| 3 | `.env.test` stays as it is. Only `pnpm dev` needs `FILE_URL_SECRET` in `apps/api/.env` | `.env.test` giữ nguyên. Chỉ `pnpm dev` cần `FILE_URL_SECRET` trong `apps/api/.env` |
| 4 | At T5, Codex could run the tests only without the sandbox (option B); decide the same here if needed | Ở T5, Codex chỉ chạy được test khi không dùng sandbox (lựa chọn B); quyết định tương tự nếu cần |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-23 | Prompt | `DRAFT` | Claude Code | Written after implementing T6 (T6-15); not yet sent / Soạn sau khi triển khai T6; chưa gửi |
| 2026-12-23 | Prompt sent / đã gửi | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Read-only check first: `recruitment_saas_test` has 39 permissions and 141 mappings (re-seeded); `multer` installed. Sent unchanged with `codex exec -s workspace-write` (codex-cli 0.179.0); the Project Owner chose `workspace-write`, not the no-sandbox option of T5. Report expected in `tests/VERIFICATION_REPORT_T6.md` / Kiểm tra chỉ đọc: database thử đã seed lại (39/141); đã cài `multer`. Gửi nguyên văn bằng `codex exec`, Project Owner chọn `workspace-write`; chờ báo cáo |
| 2026-12-23 | Run blocked / bị chặn | `DRAFT` | Claude Code | Same blocker as T5: in the `workspace-write` sandbox `pnpm test` failed with `spawn EPERM` on every test file. Codex ran `typecheck` (pass), `db:test` 29/29, `db:test:plan` 14/14; results of `test:api` unreliable (truncated output); no report written, no file changed by Codex. No secret in the log; read-only check afterwards: no `rf_api_*_test` database left. Waiting for a Project Owner decision / Bị chặn như T5: sandbox không cho Node tạo tiến trình con. Codex chạy được typecheck, `db:test` 29/29, `db:test:plan` 14/14; chưa có báo cáo, không sửa file. Log không lộ bí mật; không còn database `rf_api_*_test`. Chờ Project Owner quyết định |
| 2026-12-24 | Resumed with the Project Owner's results / chạy tiếp với kết quả của Project Owner | `DRAFT` | Claude Code, at the Project Owner's request (option 2) / theo lựa chọn 2 của Project Owner | The Project Owner ran `pnpm test` 19/19 and `pnpm test:api` 152 pass + 2 skipped, 0 fail; the slow cases were not run. Sent to Codex with `codex exec resume --last -c sandbox_mode=workspace-write`; Codex reviews and writes the report without rerunning those commands / Project Owner tự chạy hai lệnh test; gửi kết quả cho Codex, vẫn trong sandbox; Codex review và viết báo cáo, không chạy lại |
| 2026-12-24 | Report written / đã có báo cáo | `DRAFT` | Claude Code | Codex wrote `tests/VERIFICATION_REPORT_T6.md` and two rows of `tests/README.md` only; no secret in the log. No blocker, no should-fix; recommendation "accept after fixes": evidence for the slow cases S-10, C-4 and a read-only cleanup check are missing. Claude Code's read-only check afterwards: no `rf_api_*_test` database left (not independent) / Codex chỉ ghi báo cáo và hai dòng README; không lộ bí mật. Không có lỗi chặn hay cần sửa; đề xuất nghiệm thu sau khi bổ sung bằng chứng case chậm và kiểm dọn database. Claude Code kiểm chỉ đọc: không còn database `rf_api_*_test` (không độc lập) |
