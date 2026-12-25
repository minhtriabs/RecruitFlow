# Codex task: review and verify T5 / Task cho Codex: review và xác minh T5

> Prepared by Claude Code on 2026-12-23 after implementing T5. The Project Owner decides when to send it. / Claude Code soạn ngày 2026-12-23 sau khi triển khai T5. Project Owner quyết định khi nào gửi.

**VI — tóm tắt:** Codex (Moderator, skill S05) review T5 (12 endpoint job và pipeline, quyết định T5-1..T5-21) và tự chạy test tự động (phase B). Codex chỉ viết báo cáo `tests/VERIFICATION_REPORT_T5.md`, không sửa code. Trước khi gửi, Project Owner cần chạy lại `pnpm db:seed` trên `recruitment_saas_test`, vì seed `001` đã đổi (38 quyền, 137 ánh xạ).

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
Task: (1) review task T5 of apps/api (JB-01..JB-07, PL-01..PL-05) against the approved decisions, (2) run
the automated tests yourself as S05 phase B. Claude Code implemented T5; status is DRAFT; nothing of T5 is
reviewed yet. T1..T4 were accepted by the Project Owner (T2..T4 on 2026-12-22 after your T1..T4 report).

Read first, following AGENTS.md "Context Loading" (README of each folder first):
- apps/api/README.md: "Task status", untested list, status log
- apps/api/tests/README.md, tests/manual/README.md ("How to run T5"), tests/manual/TEST_API_POSTMAN_MAP.md ⑧ ⑨
- apps/api/WORKFLOW.md §2 (T5 = 12 endpoints), apps/api/ARCHITECTURE.md §2 (module direction), §3 (T5 additions
  in organizations and billing)
- contracts/README.md status log from 2026-12-22 on; contracts/04-recruitment.md (endpoints, state table,
  meaning of job statuses, section "T5 decisions" T5-1..T5-21); io/recruitment.md; 02 (matrix: job.reopen,
  application.restore); 06 G-3, G-4; 08; 09
- apps/api/database/seeds/README.md and seeds/001 (T5-19b), database/tests/README.md
- apps/api/src/ (read only): modules/recruitment/jobs/, modules/recruitment/pipeline-stages/,
  modules/organizations/members/members.query.ts, modules/organizations/organization/organization.participant.ts,
  modules/billing/plan-access/entitlements.query.ts (getOpenJobLimit)
- apps/api/tests/ (support/fixtures.ts T5 part, integration/jobs.suite.ts, integration/pipeline-stages.suite.ts)

Decisions to check (Project Owner, 2026-12-22, recorded in contracts/04 "T5 decisions"):
- T5-1/T5-1a: jobs.open.max checked at JB-02 (open) and JB-05 (to open) after locking the organization row;
  recruitment imports billing's getOpenJobLimit directly (allowed direction, no app.ts change).
- T5-17: JB-02 over the limit saves a draft and answers 201 { job, warnings: [JOB_SAVED_AS_DRAFT] };
  JB-05 to open over the limit answers 403 ENTITLEMENT_REQUIRED with nothing changed.
- T5-2 scope: Hiring Manager assigned jobs only; Interviewer jobs of own interviews (READ-03); out of scope 404.
- T5-15/T5-16: JB-05 same status with current version → 200 without write; order scope, version, same status,
  transition, limit.
- T5-20/T5-21: closing or cancelling a job moves its active applications to the rejected stage with reason
  job_closed / job_cancelled, history rows, one audit row with applicationIds; a reason is required to cancel.
- T5-19: JB-07 reopen (job.reopen: Owner, Admin, Recruiter) → paused if ever opened, else draft (T5-19d); restores
  applications whose latest history row has job_closed/job_cancelled, back to that row's from_stage (T5-19c).
- T5-7/T5-8: any active member can be assigned; inactive assignees are left out on read, not revoked.
- T5-9/T5-10: PL-01 needs application.view; stage_key from the name with suffix; at most 20 stages;
  PL-02/PL-04 renumber positions by 10 in two steps.

Part 1 - review:
- Contract fit of the 12 endpoints and the decisions above; tenant isolation on every query.
- Concurrency: open-job limit under the organization row lock (org row locked before the job row in JB-05);
  stage operations under row locks; restore query (DISTINCT ON latest history row) and its edge cases, for
  example a previous stage that was disabled after the job was closed.
- Architecture: recruitment reads organization_memberships/users only through findMemberSummaries;
  MOD-01..MOD-04 still pass.
- Seed 001 change and database test updates (38 permissions, 137 mappings).

Part 2 - run (S05 phase B):
- apps/api/.env.test is allowed (Project Owner, 2026-12-22). Never print or copy a password or a full URL.
  Do not read apps/api/.env.
- Run in apps/api: pnpm typecheck, pnpm test, pnpm test:api, RUN_SLOW_TESTS=1 pnpm test:api, pnpm db:test,
  pnpm db:test:plan.
- Expected from Claude Code's runs: typecheck pass; 13/13; 121 pass + 2 skipped; 123/123; 29/29 (on a database
  seeded with the new seed 001); 14/14. If db:test fails only on the counts 37/131, recruitment_saas_test was
  not re-seeded: report it as an environment issue, not a code defect.
  Report exact commands, counts, failures, and that every rf_api_*_test database was dropped.

Constraints:
- Do not change apps/api/src, tests, dev-inspect, migrations, seeds, grants, contracts or package.json.
  Write only the report below, its catalog row and status log row.
- Do not run git. Do not read docs/ or zip_modules/ unless the Project Owner names a file.
- Mark VERIFIED only what you ran yourself with recorded evidence; never mark Project Owner acceptance.

Deliverable: apps/api/tests/VERIFICATION_REPORT_T5.md, in English and Vietnamese (project rule), with:
1. Scope, sources read, environment and commands run.
2. Results per suite with counts and failures.
3. Findings (blocker / should fix / note), file and line, recommended action.
4. Recommendation to the Project Owner for T5: accept, accept after fixes, or not yet.
Add the file to the catalog and a status log row of apps/api/tests/README.md.

Finish with a short report: files written, commands run, results, findings, questions for the Project Owner.
```

## Before sending / Trước khi gửi

| # | EN | VI |
|---|---|---|
| 1 | Run `pnpm db:seed` on `recruitment_saas_test` (and on `recruitment_saas`): seed `001` now has `job.reopen` and grants `application.restore` (T5-19b). Without it `db:test` fails on the counts | Chạy `pnpm db:seed` trên `recruitment_saas_test` (và `recruitment_saas`): seed `001` đã có `job.reopen` và cấp `application.restore`. Không chạy thì `db:test` trượt ca đếm |
| 2 | `.env.test` stays as it is | `.env.test` giữ nguyên |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-23 | Prompt | `DRAFT` | Claude Code | Written after implementing T5, as planned in the approved T5 description; not yet sent / Soạn sau khi triển khai T5, theo mô tả T5 đã duyệt; chưa gửi |
| 2026-12-23 | Prompt sent / đã gửi | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Read-only check first: `recruitment_saas_test` has 38 permissions and 137 mappings (re-seeded). Sent unchanged with `codex exec -s workspace-write` (codex-cli 0.179.0); report expected in `tests/VERIFICATION_REPORT_T5.md` / Kiểm tra chỉ đọc trước: database thử đã seed lại (38/137). Gửi nguyên văn bằng `codex exec`; chờ báo cáo |
| 2026-12-23 | Run blocked / bị chặn | `DRAFT` | Claude Code | First run ended before the report. Second run (resume) reached a blocker: in the `workspace-write` sandbox Node child processes fail with `spawn EPERM`, so `pnpm test` and `pnpm test:api` could not start, and the escalation request was rejected (non-interactive run). Codex ran `typecheck` (pass), `db:test` 29/29, `db:test:plan` 14/14; no report written, no file changed by Codex. No secret in the logs. Waiting for a Project Owner decision on how to run / Lần 1 dừng trước khi viết báo cáo. Lần 2 bị chặn: sandbox không cho Node tạo tiến trình con (`spawn EPERM`), xin nâng quyền bị từ chối vì chạy không tương tác. Codex chạy được typecheck, `db:test` 29/29, `db:test:plan` 14/14; chưa viết báo cáo. Chờ Project Owner chọn cách chạy |
| 2026-12-23 | Report written / đã có báo cáo | `DRAFT` | Claude Code, at the Project Owner's request (option B) / theo lựa chọn B của Project Owner | Resumed twice with `-c sandbox_mode=danger-full-access`. Codex wrote `tests/VERIFICATION_REPORT_T5.md` and two rows of `tests/README.md` only; no other file changed; no secret in the logs. Recommendation: accept after fixes (cleanup evidence) / Chạy tiếp hai lần không sandbox. Codex chỉ ghi báo cáo và hai dòng README; không lộ bí mật. Đề xuất: nghiệm thu sau khi bổ sung bằng chứng dọn database |
