# Codex task: review and verify T1–T3 / Task cho Codex: review và xác minh T1–T3

> Prepared by Claude Code on 2026-12-12, updated on 2026-12-15 at the Project Owner's request after the automated tests were restarted (WF-06..WF-09). The Project Owner sends it to Codex. / Claude Code soạn ngày 2026-12-12, cập nhật ngày 2026-12-15 theo yêu cầu của Project Owner sau khi bật lại test tự động. Project Owner gửi cho Codex.

**VI — tóm tắt:** Codex (Moderator) review code T3 và các phần làm kèm, đánh giá bộ test tự động mới mà Claude Code viết (63 ca), rồi **tự chạy** các test đó trên một database tạm của riêng Codex (S05 phase B) để có bằng chứng độc lập cho T1, T2 và T3. Codex ghi kết quả vào một báo cáo; được ghi `VERIFIED` cho phần đã tự chạy và có bằng chứng, theo quy tắc của dự án. Codex không sửa code, contract hay test; mọi phát hiện được báo lại để Project Owner quyết định. Sau đó Project Owner nghiệm thu T2 và T3.

---

## Prompt (copy below this line into Codex)

```text
$test-strategist

Role: you are Codex, the Moderator of RecruitFlow (see AGENTS.md). Use the S05 Test Strategist skill.
Task: (1) review task T3 of apps/api and the work delivered with it, (2) review the automated tests that
Claude Code wrote on 2026-12-14, and (3) run them yourself as S05 phase B to give independent evidence for
T1, T2 and T3. Claude Code implemented everything; nothing has been reviewed by you yet. Status: DRAFT.

Read first, following AGENTS.md "Context Loading" (README of each folder first):
- apps/api/README.md and apps/api/tests/README.md status logs (T1 accepted 2026-12-09 without review;
  T2 and T3 not accepted; the Owner ran `pnpm test` 11/11 and `pnpm test:api` 50 pass + 2 skipped on 2026-12-15)
- apps/api/WORKFLOW.md §8: WF-06 (tests restarted, order), WF-07 (disposable database per run),
  WF-08 (direct writes to that database allowed), WF-09 (Claude Code writes, Codex verifies)
- apps/api/ARCHITECTURE.md §2 (provisionDefaultStages injected by app.ts), §4-5 (TX-, MOD- rules), §7, §8
- contracts/01-conventions.md §7 (U-1..U-6), 02-authorization.md, 03-identity-organization.md (ID-01..03,
  OR-01..06; ID-02 changed on 2026-12-14 by decision F-1), io/identity-organization.md,
  06-subscription-payment.md §Plans (G-1..G-6), 07 Q-06, 08-data-ownership.md, contracts/README.md log
- apps/api/tests/TEST_STRATEGY_T1_T2.md (your earlier strategy: tools, database lifecycle, case IDs)
- apps/api/src/ (read only), apps/api/tests/ (architecture/, unit/, integration/, support/, manual/)
- apps/api/database/: seeds/003_plans.sql, scripts/seed.js, tests/database.integration.test.js (TC-D12),
  dev-seeds/dev-trial.sql, grants/runtime_role.sql
- apps/api/dev-inspect/ (zone D: separate read-only process, DI-1..DI-5)

Part 1 — review T3 (code, data and decisions):
- OR-01..OR-06 against contracts and decisions T3-0..T3-7, U-1..U-6: atomic creation and rollback, DUPLICATE
  mapping after rollback (TX-04), password hashed before the transaction, slug never lower-cased, time zone
  checked with pg_timezone_names, no trial on creation, OR-05 row lock and unchanged-value rule, OR-06 answers.
- Module rules: organizations imports no recruitment file; provisionDefaultStages comes from app.ts; tables
  written only by their owner or through participants (auth/users.participant.ts, recruitment
  pipeline-stages.participant.ts, audit).
- Seed 003 and seed.js (G-1..G-6); dev-trial.sql; t3-test-data.sql and t3-cleanup.sql (the cleanup disables
  the audit_logs append-only trigger inside one transaction: assess and propose an alternative if unsafe);
  seed 001 lost your VERIFIED status because one comment line changed — re-check it.
- Zone D (dev-inspect): local-only and production guards, forced read-only connection, no secrets returned.

Part 2 — review the automated tests:
- tests/support/test-database.ts: guards (local host, name rf_api_<hex>_test, never recruitment_saas or
  recruitment_saas_test, refuses NODE_ENV=production), always drops the database.
- Whether each case asserts what its name claims, maps to a contract row or decision, and can fail. Known
  points to check: architecture rules use regular expressions, not a TypeScript parser; concurrency cases
  detect waiting requests through pg_locks; S-6, S-10 and C-4 wait in real time (S-10, C-4 only with
  RUN_SLOW_TESTS=1); billing grants are checked only through GET /o/me because no T3 route uses them.
- Gaps: cases of TEST_STRATEGY_T1_T2.md not covered yet, and T3 risks without a test.

Part 3 — run them (S05 phase B):
- Use your own disposable PostgreSQL (local, never the Owner's databases, never read .env). Provide
  TEST_ADMIN_DATABASE_URL, DATABASE_URL (recruitflow_migrator) and API_DATABASE_URL (recruitflow_app) in
  your own shell; the roles must exist on that server.
- Run in apps/api: `pnpm typecheck`, `pnpm test`, `pnpm test:api`, `RUN_SLOW_TESTS=1 pnpm test:api`,
  and `pnpm db:test`, `pnpm db:test:plan` on a database ending in _test. Record exact commands, versions,
  counts and any failure output.
- Expected by Claude Code's own runs: typecheck pass; 11/11; 50 pass + 2 skipped; 52/52; db:test 29/29;
  db:test:plan 14/14. Report any difference.

Constraints:
- Do not change apps/api/src, tests, dev-inspect, migrations, seeds, contracts or package.json. Write only
  the report below and its catalog row and status log row.
- Do not run git. Do not read docs/ or zip_modules/ unless the Project Owner names a file.
- You may mark VERIFIED only what you ran yourself with recorded evidence; do not mark Project Owner
  acceptance. Separate facts you checked from assumptions.

Deliverable: apps/api/tests/VERIFICATION_REPORT_T1_T3.md, in English and Vietnamese (project rule), with:
1. Scope, sources read, environment (versions, database name pattern) and commands run.
2. Results per suite with counts and failures.
3. Findings, each with severity (blocker / should fix / note), file and line, and a recommended action.
4. Test review: weak or missing assertions, cases that cannot fail, coverage gaps against
   TEST_STRATEGY_T1_T2.md and T3 risks.
5. A recommendation to the Project Owner: accept T2 and T3, accept after fixes, or do not accept yet.
Add the file to the catalog and a status log row of apps/api/tests/README.md.

Finish with a short report: files written, commands run, results, findings, questions for the Project Owner.
```

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-12 | Prompt | `DRAFT` | Claude Code | Written at the Project Owner's request; not yet sent to Codex / Soạn theo yêu cầu của Project Owner; chưa gửi cho Codex |
| 2026-12-15 | Prompt updated: review + phase B verification of T1–T3 / Cập nhật: review và xác minh T1–T3 | `DRAFT` | Claude Code | Updated after the automated tests (WF-06..WF-09), decision F-1 and the Owner's own runs; for the Project Owner to send / Cập nhật sau khi có test tự động, quyết định F-1 và kết quả Owner tự chạy; Project Owner gửi |
