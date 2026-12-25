# Codex task: S05 test strategy for T1 and T2 / Task cho Codex: chiến lược test S05 cho T1 và T2

> Prepared by Claude Code on 2026-12-10 at the Project Owner's request. The Project Owner sends it to Codex. / Claude Code soạn ngày 2026-12-10 theo yêu cầu của Project Owner. Project Owner gửi cho Codex.

**VI — tóm tắt:** Codex dùng skill S05 (`$test-strategist`) để lập chiến lược test cho khung API (T1) và đăng nhập (T2), đúng kiến trúc đã duyệt. Codex chỉ viết chiến lược và danh mục ca test; không sửa code, không chạy trên database của Owner, không ghi `VERIFIED`. Kết quả để Project Owner duyệt, sau đó mới viết test tự động.

---

## Prompt (copy below this line into Codex)

```text
$test-strategist

Role: you are Codex, the Moderator of RecruitFlow (see AGENTS.md). Use the S05 Test Strategist skill.
Task: write the test strategy for tasks T1 (API frame) and T2 (sign-in, sign-out, GET /me) of apps/api.
This is phase A of S05 (strategy). It does not authorize code changes or verification claims.

Read first, following AGENTS.md "Context Loading" (README of each folder first):
- apps/api/ARCHITECTURE.md   accepted architecture: layers, module rules (TX-01..06, MOD-01..05, SHR-01,
                             EXT-01/02, READ-01..03), zones A/B/C (S4-1..5), server start (S5-1..4)
- apps/api/WORKFLOW.md       WF-04 (automated tests only for sign-in, separation between organizations,
                             permissions, payments) and WF-05 (tests deferred until the Owner restarts them)
- contracts/01-conventions.md, 02-authorization.md, 03-identity-organization.md, io/identity-organization.md
- contracts/08-data-ownership.md (table owners), apps/api/database/grants/ (runtime privileges, G-1..G-6)
- apps/api/README.md status log: T1 accepted without review; T2 implemented 2026-12-10, manual checks only
- apps/api/src/ (read only) and apps/api/tests/manual/ (the 12 manual T2 cases already run)

Scope:
- T1: config (fail fast, no secret in messages), database pool and withTransaction (ROLLBACK, TX-06 COMMIT
  answered with ROLLBACK, connection release), error handler mapping (AppError, 400/413, 23505, 55000,
  anything else 500 without details), request ID and no-store, Origin check, /health 200/503,
  zone C order: session 401 -> membership 404 (same body for unknown, terminated, not a member) ->
  suspended 403 -> trial or plan 403 (12 plan states, first-overdue grace once per organization life, P-1)
  -> route permission 403; requirePermission / requireOwner with the six seeded roles and billing grants.
- Architecture rules that ARCHITECTURE.md marks "Architecture test": TX-02, MOD-01..04, parts of MOD-05
  and SHR-01. Each rule needs a deliberate-violation fixture proving the check can fail.
- T2: ID-01, ID-02, ID-03 and decisions T2-1..T2-5, T2-JSON (see contracts/README.md status log and
  apps/api/README.md): same 401 for wrong password, unknown email and suspended account, similar timing,
  cookie attributes, token stored only as SHA-256, idle 8 h / absolute 7 days / refresh at most every 5 min,
  several sessions per user, sign-out always 204, /me lists active and suspended organizations only,
  non-JSON write body 400.
- Out of scope: T3 and later endpoints, payments (T10/T11), rate limiting (deferred until after V1 deployment).

Constraints:
- Do not change apps/api/src, migrations, contracts or package.json. Write only the strategy file below.
- Never use the Owner's databases (recruitment_saas, recruitment_saas_test) or read .env. Plan a disposable
  database: local host only, name ending in _test, API connected as the restricted role recruitflow_app
  after grants/runtime_role.sql, setup and fixtures as recruitflow_migrator.
- Prefer no new dependency. Compare node:test + tsx + fetch (as database tests already do) with any
  alternative you recommend, and state the trade-off.
- Do not run git. Do not read docs/ or zip_modules/ unless the Owner names a file.
- Do not mark anything VERIFIED. Separate facts you checked from assumptions.

Deliverable: apps/api/tests/TEST_STRATEGY_T1_T2.md, in English and Vietnamese (project rule), with:
1. Scope, risks ranked (tenant isolation and authentication first), and what is not tested and why.
2. Test levels: architecture (static), unit (no database), integration (HTTP + database). Tools and the
   database lifecycle (create, migrate, seed, grant, fixtures, teardown) with safety guards.
3. A test case catalog with IDs, each mapped to a rule or decision (S4-x, S5-x, TX-x, MOD-x, contract row,
   T2-x), level, preconditions, steps, expected result. Include the 12 manual T2 cases.
4. Entry and exit criteria for T1/T2, and the evidence a later verification run (S05 phase B) must record.
5. Open questions and any contract or code mismatch you find, with file and line.
Also add the file to the catalog and a DRAFT row to the status log of apps/api/tests/README.md.

Finish with a short report: files written, sources read, findings, questions for the Project Owner.
```

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-10 | Prompt | `DRAFT` | Claude Code | Written at the Project Owner's request; not yet sent to Codex / Soạn theo yêu cầu của Project Owner; chưa gửi cho Codex |
