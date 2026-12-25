# Codex task: review and verify T7 / Task cho Codex: review và xác minh T7

> Prepared by Claude Code on 2026-12-25 after implementing T7. The Project Owner decides when to send it. / Claude Code soạn ngày 2026-12-25 sau khi triển khai T7. Project Owner quyết định khi nào gửi.

**VI — tóm tắt:** Codex (Moderator, skill S05) review T7 (10 endpoint hồ sơ ứng tuyển và dashboard, quyết định T7-1..T7-15) và chạy test tự động (phase B). Codex chỉ viết báo cáo `tests/VERIFICATION_REPORT_T7.md`, không sửa code. T7 không đổi migration, seed hay dependency, nên không cần `db:seed` hay `pnpm install`. Ở T6, sandbox `workspace-write` chặn `pnpm test` và `pnpm test:api` (`spawn EPERM`); Project Owner tự chạy hai lệnh đó rồi gửi kết quả cho Codex.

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
Task: (1) review task T7 of apps/api (AP-01..AP-09, DB-01, and the JB-07 change of T7-4) against the approved
decisions, (2) run the automated tests yourself as S05 phase B. Claude Code implemented T7; status is DRAFT;
nothing of T7 is reviewed yet. T1..T6 were accepted by the Project Owner.

Read first, following AGENTS.md "Context Loading" (README of each folder first):
- apps/api/README.md: "Task status", untested list (U-14, U-19), status log
- apps/api/tests/README.md, tests/manual/README.md ("How to run T7"), tests/manual/TEST_API_POSTMAN_MAP.md ⑫ ⑬
  and the T7-4 row of ⑧
- apps/api/WORKFLOW.md §2 (T7 = 10 endpoints), apps/api/ARCHITECTURE.md §2, §3 (T7 notes), §5 (READ-03)
- contracts/README.md status log from 2026-12-25 on; contracts/04-recruitment.md (AP and DB rows, JB-07, sections
  "T5 decisions" T5-19/T5-20 and "T7 decisions" T7-1..T7-15, the Q-15 note, candidate status); io/recruitment.md;
  02 (matrix: application.*); 05 (IN-02); 08; 09
- apps/api/src/ (read only): modules/recruitment/applications/, modules/recruitment/dashboard/,
  modules/recruitment/jobs/jobs.repository.ts (restoreClosedApplications, scopeCondition),
  modules/recruitment/candidates/candidates.repository.ts (applicationInScope, scopeParams)
- apps/api/tests/ (support/fixtures.ts T7 part, integration/applications.suite.ts, integration/dashboard.suite.ts,
  the T7-4 part of integration/jobs.suite.ts)

Decisions to check (Project Owner, 2026-12-25, recorded in contracts/04 "T7 decisions"):
- T7-1: AP-05 requires a reason (≤ 500); AP-06 reason optional.
- T7-2, T7-3: hiring is AP-09 /hire with application.move_stage; AP-04 moves only between enabled `active` stages.
- T7-4: AP-08 and JB-07 restore to the previous stage, or to the default stage when that stage is disabled now.
- T7-5: AP-04 to the current stage with the current version → 200 without writing; AP-05/06/09 on an ended
  application → 409 INVALID_STATE.
- T7-6: scheduled interviews of ended applications are not changed (left for T8, see T5-20); AP-01 nextInterview
  and DB-01 upcomingInterviews show only interviews of active applications.
- T7-7, T7-8: no headcount check, the job stays open; Hiring Manager may reject and hire, not withdraw.
- T7-9..T7-11: shared cursor paging for AP-01 and AP-03; nextInterview within the caller's interview scope;
  DB-01 content (open jobs, enabled active stages with zeros, at most 10 upcoming interviews), no cache.
- T7-12, T7-13: source ≤ 60, blank → null; audit actions and metadata without reasons.
- AP-08 also needs: job open or paused, candidate active (C1), no other active application for the job.
- Q-15: no check of other hired applications.
- Scope (contract 02 §3): Hiring Manager assigned jobs; Interviewer applications of own interviews; out of scope 404.

Part 1 - review:
- Contract fit of the 10 endpoints and the decisions above; tenant isolation on every query.
- Locks and order: AP-02 (job share, then candidate share) against JB-05, JB-07, CD-05; AP-04/05/06/09
  (application, then stage share) against PL-03; AP-08 (job share, application, candidate share) against JB-07
  (job, applications, candidates share). Look for a possible deadlock or a lost check.
- recruitment only reads interviews and interview_participants (READ-03); MOD-01..MOD-04, SHR-01, TX-02 still pass.
- Consistency of AP-01 nextInterview, DB-01 and the scope SQL reused from jobs and candidates.

Part 2 - run (S05 phase B):
- apps/api/.env.test is allowed (Project Owner, 2026-12-22). Never print or copy a password, a secret or a full
  URL. Do not read apps/api/.env.
- Run in apps/api: pnpm typecheck, pnpm test, pnpm test:api, RUN_SLOW_TESTS=1 pnpm test:api, pnpm db:test,
  pnpm db:test:plan. If the sandbox blocks child processes (spawn EPERM), say so and do not retry those commands;
  report what you could run.
- Expected from Claude Code's runs: typecheck pass; 19/19; 174 pass + 2 skipped; 176/176; 29/29; 14/14.
  Report exact commands, counts, failures, and whether any rf_api_*_test database is left (a read-only query of
  pg_database for names like 'rf_api_%_test'), or that the sandbox did not allow the query.

Constraints:
- Do not change apps/api/src, tests, dev-inspect, migrations, seeds, grants, contracts or package.json.
  Write only the report below, its catalog row and status log row.
- Do not run git. Do not read docs/ or zip_modules/ unless the Project Owner names a file.
- Mark VERIFIED only what you ran yourself with recorded evidence; never mark Project Owner acceptance.

Deliverable: apps/api/tests/VERIFICATION_REPORT_T7.md, in English and Vietnamese (project rule), with:
1. Scope, sources read, environment and commands run.
2. Results per suite with counts and failures.
3. Findings (blocker / should fix / note), file and line, recommended action.
4. Recommendation to the Project Owner for T7: accept, accept after fixes, or not yet.
Add the file to the catalog and a status log row of apps/api/tests/README.md.

Finish with a short report: files written, commands run, results, findings, questions for the Project Owner.
```

## Before sending / Trước khi gửi

| # | EN | VI |
|---|---|---|
| 1 | Nothing to install or seed: T7 changes no migration, seed or dependency | Không cần cài hay seed: T7 không đổi migration, seed, dependency |
| 2 | Choose the sandbox. With `workspace-write`, Codex will likely not run `pnpm test` and `pnpm test:api`; the Project Owner can run them and pass the results, as in T6 | Chọn sandbox. Với `workspace-write`, Codex có thể không chạy được `pnpm test`, `pnpm test:api`; Project Owner chạy và gửi kết quả như T6 |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-25 | Prompt | `DRAFT` | Claude Code | Written after implementing T7 (T7-14); not yet sent / Soạn sau khi triển khai T7; chưa gửi |
| 2026-12-25 | Prompt sent / đã gửi | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Sent unchanged with `codex exec -s workspace-write` (codex-cli 0.179.0), the same sandbox the Project Owner chose for T6; nothing to install or seed for T7. Report expected in `tests/VERIFICATION_REPORT_T7.md` / Gửi nguyên văn bằng `codex exec`, cùng sandbox như T6; chờ báo cáo |
| 2026-12-25 | First run stopped / lần 1 dừng | `DRAFT` | Claude Code | Codex stopped before reviewing: its UTF-8 reads were cut off in the tool output. It ran nothing and wrote nothing; no secret in the log. Resumed in the same sandbox with guidance to read files in line ranges / Codex dừng trước khi review vì output đọc file bị cắt; chưa chạy, chưa ghi gì. Chạy tiếp trong cùng sandbox, hướng dẫn đọc theo đoạn |
| 2026-12-25 | Report written, inconclusive / có báo cáo, chưa kết luận | `DRAFT` | Claude Code | Codex wrote `tests/VERIFICATION_REPORT_T7.md` only (not its catalog or status log rows); no secret in the log. Codex ran typecheck (pass), `db:test` 29/29, `db:test:plan` 14/14; `pnpm test` and both `test:api` runs blocked by `spawn EPERM`. Review marked INCONCLUSIVE (no line-level source findings); recommendation "not yet". Claude Code's read-only check afterwards: no `rf_api_*_test` database left (not independent). Waiting for a Project Owner decision / Codex chỉ ghi báo cáo; review chưa kết luận, đề xuất chưa nghiệm thu. Chờ Project Owner quyết định |
