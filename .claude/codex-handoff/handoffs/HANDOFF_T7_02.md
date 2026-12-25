# Handoff T7 — applications and dashboard, second handoff / Bàn giao T7 — hồ sơ ứng tuyển và dashboard, lần 2

| Field / Trường | Value / Giá trị |
|---|---|
| Task | T7 |
| Handoff | `HANDOFF_T7_02.md` (follows `HANDOFF_CODEX_S05_T7.md`, whose report was INCONCLUSIVE) |
| Date / Ngày | 2026-12-25 |
| Author / Người soạn | Claude Code (S04) |
| `handoff_status` | `SENT` |
| Expected report / Báo cáo mong đợi | `reports/REPORT_T7_02_R1.md` |
| Sandbox | `danger-full-access` for this run, approved by the Project Owner on 2026-12-25 ("duyệt chạy không sandbox") |

**VI — tóm tắt:** Lần 1 (`HANDOFF_CODEX_S05_T7.md`) Codex không đọc đủ code nên kết luận `INCONCLUSIVE`, và sandbox chặn test. Lần 2 dùng contract và đặc tả mới: liệt kê sẵn file và hàm cần soi theo số dòng, dùng danh mục kiểm tra mới của S05, nhận kết quả test do Project Owner tự chạy (nếu sandbox chặn). Trước khi gửi: Project Owner chạy 3 lệnh test trong `apps/api` và dán kết quả vào chỗ `<OWNER RESULTS>` bên dưới, hoặc duyệt một lần chạy không sandbox.

---

## Prompt (copy below this line into Codex)

```text
$test-strategist

Run note: do the whole task in this single run; end only when the report file is written or a real blocker is reached.

Role: you are Codex, the Moderator of RecruitFlow (see AGENTS.md). Use the S05 Test Strategist skill and follow
.claude/codex-handoff/CONTRACT.md and .claude/codex-handoff/SPECIFICATION.md (environment §6, blocked commands §7,
reading files §8, report format §4, completeness §5). For the review use
.agents/skills/test-strategist/references/recruitflow-review-checklist.md and answer each of its questions that
applies, with file and line.

Task: review and verify T7 (AP-01..AP-09, DB-01, and the JB-07 change of T7-4). Status: DRAFT, implemented by
Claude Code on 2026-12-25. This is the second handoff: the first (handoffs/HANDOFF_CODEX_S05_T7.md, report
reports/VERIFICATION_REPORT_T7.md) ended INCONCLUSIVE because the sources were not read far enough and the tests
were blocked. Do not repeat that: read the files below in line ranges (SPECIFICATION §8).

Scope (H2): AP-01 list, AP-02 create, AP-03 history, AP-04 move, AP-05 reject, AP-06 withdraw, AP-07 source,
AP-08 restore, AP-09 hire, DB-01 dashboard; JB-07 falls back to the default stage (T7-4).
Out of scope: what happens to scheduled interviews of an ended application (T8, see T5-20 and T7-6); U-14 (T8);
the frontend.

Decisions to check (H3), all in contracts/04-recruitment.md section "T7 decisions":
- T7-1: AP-05 reason required (≤ 500); AP-06 reason optional.
- T7-2, T7-3: hiring is AP-09 /hire with application.move_stage; AP-04 only to enabled `active` stages.
- T7-4: AP-08 and JB-07 restore to the previous stage, or the default stage when that one is disabled now.
- T7-5: AP-04 to the current stage with the current version → 200, nothing written; AP-05/06/09 on an ended
  application → 409 INVALID_STATE.
- T7-6: nextInterview (AP-01) and upcomingInterviews (DB-01) only from active applications; interviews are not changed.
- T7-7: no headcount check, the job stays open on hire. T7-8: Hiring Manager may reject and hire, not withdraw.
- T7-9..T7-11: cursor paging for AP-01 and AP-03; nextInterview within the caller's interview scope; DB-01 content.
- T7-12: source ≤ 60, blank → null. T7-13: audit names; metadata without reasons.
- C1: AP-08 needs an active candidate. Q-15: no check of other hired applications.
- Scope (contracts/02-authorization.md §3): Hiring Manager assigned jobs; Interviewer own interviews; else 404.

Changed files (H4):
- Source, new: apps/api/src/modules/recruitment/applications/ (types, schemas, repository 240 lines, service 196
  lines, controller, routes); apps/api/src/modules/recruitment/dashboard/ (repository, service, routes).
- Source, changed: apps/api/src/modules/recruitment/jobs/jobs.repository.ts (scopeCondition exported at line 39;
  restoreClosedApplications from line 247 with the T7-4 fallback); apps/api/src/modules/recruitment/candidates/
  candidates.repository.ts (applicationInScope line 30 and scopeParams line 48 exported).
- Tests: apps/api/tests/integration/applications.suite.ts (new), dashboard.suite.ts (new), jobs.suite.ts
  (describe "JB-07 and disabled stages (T7-4)" at the end), run.test.ts, support/fixtures.ts (addInterview at the end).
- Contracts: contracts/04-recruitment.md (AP and DB rows, JB-07 row, "T7 decisions"), contracts/io/recruitment.md
  (AP, DB rows), contracts/08-data-ownership.md, contracts/09-router-groups.md.
- Docs: apps/api/README.md, apps/api/WORKFLOW.md, apps/api/ARCHITECTURE.md §3, apps/api/tests/README.md,
  apps/api/tests/manual/ (t7-test-data.sql, t7-cleanup.sql, "RecruitFlow T7 - applications, dashboard/").

Focus for the line-level review (read these ranges first):
- applications.service.ts: createApplication from line 89 (lock order job share → candidate share), moveApplication
  from 112, endApplication from 133, updateApplication from 152, restoreApplication from 169 (lock order job share →
  application → candidate share; previous-stage fallback).
- applications.repository.ts: nextInterviewJoin line 31, findApplication line 100, lockJobShare 114,
  lockCandidateShare 123, lockStageShare 139, lockStageOf 149, findLastHistory 205, listHistory 224.
- dashboard.repository.ts: countOpenJobs line 8, countActiveByStage 17, listUpcomingInterviews 37.
- jobs.repository.ts: restoreClosedApplications line 247 (FOR UPDATE OF a FOR SHARE OF c, fs), closeActiveApplications 206.
- candidates.service.ts changeCandidateStatus (CD-05 locks the candidate for update, then counts active applications).
Lock-order question to answer explicitly: with AP-02, AP-04..AP-09, AP-08, JB-05, JB-07, CD-05 and PL-03 running
at the same time, can any two wait on each other (deadlock), or can a check be lost?

Claude Code's results, implementer evidence, not independent (H6), 2026-12-25 on disposable databases:
typecheck pass; pnpm test 19/19; pnpm test:api 174 pass + 2 skipped; RUN_SLOW_TESTS=1 pnpm test:api 176/176;
db:test 29/29; db:test:plan 14/14; mutation checks: removing the candidate share lock of AP-02 fails exactly the
U-17 test, removing the active-only rule of nextInterview fails exactly that test; Postman T7 23/23 statuses by a
replay script; no rf_api_*_test database left.

Project Owner's results: not provided. This run has no sandbox (danger-full-access, approved by the Project Owner
for this run on 2026-12-25), so run every command yourself, including both pnpm test:api runs. If a command still
fails to start, record it as blocked with its error (SPECIFICATION §7).

Expected results (H7): typecheck pass; pnpm test 19/19; pnpm test:api 174 pass + 2 skipped; slow 176/176;
db:test 29/29; db:test:plan 14/14; cleanup check 0.

Constraints (H9): no change to source, tests, contracts, seeds, grants, package files; no git; do not read
apps/api/.env; never print secrets or full database URLs; docs/ and zip_modules/ only when the Project Owner names a file.

Open on purpose (H10): U-14 (Interviewer scope with real interviews, T8); U-19 (Postman assertions not run in
Postman); scheduled interviews of ended applications (T8).

Deliverable: .claude/codex-handoff/reports/REPORT_T7_02_R1.md from .claude/codex-handoff/templates/report.md,
complete under SPECIFICATION §5; its catalog and status log rows in .claude/codex-handoff/README.md; a status log
row in apps/api/tests/README.md.
```

## Before sending / Trước khi gửi (H8)

| # | EN | VI |
|---|---|---|
| 1 | Nothing to install or seed | Không cần cài hay seed |
| 2 | Sandbox: with `workspace-write`, run in `apps/api` `pnpm test`, `pnpm test:api` and `RUN_SLOW_TESTS=1 pnpm test:api` (PowerShell: `$env:RUN_SLOW_TESTS='1'; pnpm test:api`) and paste the summary lines into `<OWNER RESULTS>`; or approve one run without the sandbox | Với `workspace-write`, Project Owner chạy 3 lệnh và dán dòng tổng kết vào `<OWNER RESULTS>`; hoặc duyệt một lần chạy không sandbox |

## Run R2 preface / Phần mở đầu lượt R2 (sent 2026-12-25)

Sent before the prompt above in a new Codex session; the deliverable becomes `reports/REPORT_T7_02_R2.md`. / Gửi trước prompt ở trên trong phiên Codex mới; báo cáo đổi thành `REPORT_T7_02_R2.md`.

```text
$test-strategist

RUN R2 of HANDOFF_T7_02 (new session; the Project Owner approved this run without the sandbox on 2026-12-25).
Run 1 stopped three times on the environment, not on the code: scripts run at the repository root, file reads with
paths relative to apps/api from the root, cut-off output, and a broken one-line command. Follow these rules
(SPECIFICATION §10) for every step:

- RUN-1: every command is a new PowerShell process that starts at the repository root; never rely on the current folder.
- RUN-2: run each check alone, one command per check, and read only the summary it prints:
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check typecheck
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check test
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check test:api
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check test:api -Slow
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check db:test
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check db:test:plan
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check cleanup
- RUN-3: read files only with:
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\read-range.ps1 -Path <path from the repository root> -Start <n> -Count 120
    powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\read-range.ps1 -Path contracts/04-recruitment.md -Pattern '^\| (AP-0|DB-01|JB-07|T7-)'
- RUN-4: if one step fails, record it and continue; stop only when the report cannot be written at all.

Write the report as .claude/codex-handoff/reports/REPORT_T7_02_R2.md (run 2; no run-1 report exists).
Everything else is the handoff prompt below, unchanged.

---
```

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `handoff_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-25 | Handoff written from the new template / soạn theo mẫu mới | `DRAFT` | Claude Code, at the Project Owner's request (item 4) / theo yêu cầu của Project Owner | Second handoff for T7 after the INCONCLUSIVE first report; not sent / Lần 2 cho T7; chưa gửi |
| 2026-12-25 | Sent / đã gửi | `SENT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Project Owner approved one run without the sandbox; sent with `codex exec -s danger-full-access` (codex-cli 0.179.0); `<OWNER RESULTS>` replaced by "not provided" / Project Owner duyệt một lần chạy không sandbox; gửi bằng `codex exec` |
| 2026-12-25 | First attempt stopped / lần đầu dừng | `SENT` | Claude Code | Codex ran the commands from the repository root instead of `apps/api` (SPECIFICATION §6), so every script was "not found"; no review, no file written, no secret in the log. Resumed in the same run without the sandbox, with the working directory spelled out / Codex chạy lệnh ở thư mục gốc thay vì `apps/api`; chưa review, chưa ghi file. Chạy tiếp cùng lượt, ghi rõ thư mục làm việc |
| 2026-12-25 | Second attempt stopped / lần hai dừng | `SENT` | Claude Code | Codex ran all suites from `apps/api` (its run log: `test` 19/19, `test:api` 174 + 2 skipped, slow 176/176, `db:test` 29/29, `db:test:plan` 14/14) but could not see the cut-off summaries, and read sources with wrong relative paths; no report written; no secret in the log; Claude Code's read-only check: 0 `rf_api_*_test` databases. Resumed with the summaries from Codex's own log and absolute paths / Codex đã chạy đủ test nhưng không thấy dòng tổng kết, đọc file sai đường dẫn; chạy tiếp với số liệu từ log của chính Codex và đường dẫn tuyệt đối |
| 2026-12-25 | Third attempt stopped / lần ba dừng | `SENT` | Claude Code | The cleanup one-liner Claude Code supplied broke PowerShell quoting; Codex did not finish the focus review or write the report; no secret in the log; no file changed. Not resumed again: waiting for the Project Owner / Lệnh kiểm dọn database Claude Code gửi bị lỗi quoting; Codex chưa review xong, chưa viết báo cáo. Không chạy tiếp nữa, chờ Project Owner |
| 2026-12-25 | Run R2 sent / gửi lượt R2 | `SENT` | Claude Code, at the Project Owner's request ("duyệt cách 1, gửi lượt R2 không sandbox") / theo yêu cầu của Project Owner | New session with `codex exec -s danger-full-access`; preface with RUN-1..RUN-4 and the tools of SPECIFICATION §10 (recorded below); expected `reports/REPORT_T7_02_R2.md` / Phiên mới, không sandbox; phần mở đầu có quy tắc chạy và công cụ |
| 2026-12-25 | Run R2 first turn / lượt R2 lần đầu | `SENT` | Claude Code | All seven checks run by Codex with run-check.ps1 and passed (typecheck; 19/19; 174 + 2 skipped; 176/176; 29/29; 14/14; cleanup 0). Review reads were still cut off at 120 lines; no report written; no secret in the log. Resumed in the same run: write the report first, then review with 40-line reads / Codex tự chạy đủ 7 kiểm tra, đều đạt; đọc code vẫn bị cắt; chạy tiếp: viết báo cáo trước, đọc theo đoạn 40 dòng |
| 2026-12-25 | Report R2 written / có báo cáo R2 | `REPORTED` | Claude Code | `reports/REPORT_T7_02_R2.md`: seven checks by Codex all pass; review INCONCLUSIVE, "not yet"; bookkeeping rows added by Claude Code; no secret in the log; only the report and this folder changed / Báo cáo có; Claude Code thêm dòng ghi sổ |
