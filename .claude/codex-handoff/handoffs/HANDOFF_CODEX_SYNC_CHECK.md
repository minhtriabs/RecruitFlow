# Codex task (step 0): agent alignment and test database check / Task cho Codex (bước 0): đối chiếu hai agent và kiểm tra database thử

> Prepared by Claude Code on 2026-12-22 at the Project Owner's request. The Project Owner sends it to Codex **before** [HANDOFF_CODEX_S05_T1_T4.md](HANDOFF_CODEX_S05_T1_T4.md); that prompt is sent only after this report concludes that `recruitment_saas_test` is up to date. / Claude Code soạn ngày 2026-12-22 theo yêu cầu của Project Owner. Gửi Codex **trước** prompt T1–T4; prompt T1–T4 chỉ gửi khi báo cáo này kết luận `recruitment_saas_test` đã cập nhật.

**VI — tóm tắt:** Codex kiểm tra ba việc, chỉ đọc, không sửa gì: (1) hiểu biết của hai agent (Claude Code và Codex) về kiến trúc, database, quyết định và tiến độ có khớp nhau và khớp với file trong dự án không, dựa trên bảng "điều Claude Code đang tin là đúng" bên dưới; (2) database `recruitment_saas_test` có **đồng nhất** với database chính `recruitment_saas` không (migration, cấu trúc, seed, quyền); (3) kết luận rõ: **database thử đã cập nhật / chưa**, và nếu chưa thì cần làm gì. Codex chỉ được chạy truy vấn **chỉ đọc** trên hai database này.

---

## Prompt (copy below this line into Codex)

```text
Environment note (Windows): the shell is Windows PowerShell 5.1. Project files are UTF-8 without BOM, and
plain Get-Content shows their Vietnamese text as garbled characters. Always read text files with
Get-Content -Raw -Encoding UTF8 <path> (or another UTF-8 aware reader). The files themselves are valid.

Role: you are Codex, the Moderator of RecruitFlow (see AGENTS.md). This is a read-only alignment check,
step 0 before the T1–T4 verification. It does not authorize changes.

Goal:
A. Check that the facts below, which Claude Code (the Implementation Agent) believes, match the project
   files and your own understanding. Report every disagreement.
B. Check that the test database recruitment_saas_test is identical to the main database recruitment_saas
   in schema, migrations, reference data and privileges (not in tenant data).
C. Conclude: "recruitment_saas_test is up to date: YES / NO". If NO, list exactly what differs and the
   commands the Project Owner should run (do not run them yourself).

Read first, following AGENTS.md "Context Loading" (README of each folder first):
AGENTS.md; apps/api/README.md ("Task status", U-01..U-12, status log); apps/api/WORKFLOW.md (§2, §6, §8);
apps/api/ARCHITECTURE.md (§2, §5, §7, §8); contracts/README.md (status log), 01, 02, 03, 06, 07, 08, 09;
apps/api/database/README.md and its folders (migrations, seeds, grants, scripts, tests);
apps/api/tests/README.md and tests/VERIFICATION_REPORT_T1_T3.md; apps/api/HANDOFF_CODEX_S05_T1_T4.md.
You may also read CLAUDE.md (Claude Code's instructions) to compare it with AGENTS.md on roles and rules.

Facts Claude Code believes (check each: confirmed / differs / cannot tell, with file and line):
F1  Roles: Claude Code implements; Codex reviews and verifies; the Project Owner decides and accepts.
    Only Codex or the Project Owner may write VERIFIED.
F2  Architecture: modular monolith; modules auth, audit <- organizations <- billing <- recruitment <- interviews;
    two injected functions only (provisionDefaultStages T3, getMemberCapacity T4-3) through app.ts;
    zones A, B, C1, C2, C3 (S4-1); zone D (dev-inspect) outside src/; no cache (S4-5).
F3  Database: migrations 000-007, 33 tables in schema public plus recruitflow_meta.schema_migrations;
    seeds 001 (37 permissions, 131 role mappings, 6 roles with ranks 30/20/10) and 003 (6 plans,
    18 entitlements); db:seed runs 001 then 003; dev-seeds and tests/manual SQL are never part of db:seed.
F4  Grants (runtime_role.sql, G-1..G-7): recruitflow_app has privileges on 32 tables, none on
    billing_access_grants (G-7), INSERT only on audit_logs, SELECT only on plans, plan_entitlements,
    organization_suspensions, organization_roles, permissions, role_permissions; USAGE on invoice_number_seq.
F5  Decisions in force: T4-2a billing is Owner-only (MB-03 removed); T4-2b ownership only to an active Admin;
    T4-4 seat counting; F-1 sign-out revokes any non-revoked session; G-1..G-6 plan catalog; Q-06 decided.
F6  Progress: T1 accepted 2026-12-09 (its access check is DRAFT again after T4-2a); T2, T3, T4 implemented,
    DRAFT, not accepted; Codex VERIFIED only typecheck, 11/11 and 14/14 on 2026-12-15; integration never
    run by Codex; your findings F-01..F-09 were addressed in tests/ on 2026-12-20 (not yet re-checked).
F7  Tests: tests read apps/api/.env.test only, never apps/api/.env; pnpm test:api creates and drops its own
    rf_api_<hex>_test database; pnpm db:test runs on the database named in .env.test DATABASE_URL.

Database access (read only):
- Use the credentials in apps/api/.env.test, which the Project Owner allows for this task. Do not read
  apps/api/.env. Connect as the user of DATABASE_URL (recruitflow_migrator) to recruitment_saas_test, and with
  the same user and password to recruitment_saas (replace only the database name).
- Every session must be read only: start with BEGIN READ ONLY (or SET default_transaction_read_only = on).
  Only SELECT on catalogs and reference tables. Never INSERT, UPDATE, DELETE, DDL, GRANT, or run db:migrate,
  db:seed or runtime_role.sql. Do not read tenant rows (users, organizations, invitations, ...) beyond counts.
- If a connection fails, stop and report; do not look for other credentials.

Compare between the two databases (report each as same / different, with the differing items):
1. recruitflow_meta.schema_migrations: names and checksums of 000-007, nothing extra or missing.
2. Schema of public: tables and columns (name, type, nullability, default), constraints (name and
   definition), indexes (definition), triggers, functions. Comparing an md5 of an ordered string per
   object kind is enough; list the objects only when a hash differs.
3. Reference data: permissions, role_permissions, organization_roles, plans and plan_entitlements
   (codes, prices, tier_rank, is_active, entitlement values) - exact rows.
4. Privileges of recruitflow_app on every table and on invoice_number_seq (information_schema or
   has_table_privilege); the expected result is F4.
5. Roles recruitflow_migrator and recruitflow_app exist; table owner is recruitflow_migrator.
Also check that the repository files agree: migrations in apps/api/database/migrations match the checksums
recorded in schema_migrations (migrate.js --check may be used only if it is read only; otherwise compute).

Constraints: no changes to any file except the report below and its status log row; no git; no docs/ or
zip_modules/ unless the Project Owner names a file; no VERIFIED for anything you did not run yourself.

Deliverable: apps/api/SYNC_CHECK_REPORT.md, in English and Vietnamese (project rule), with:
1. Part A: table of F1..F7 with confirmed / differs / cannot tell, evidence, and any other mismatch you found
   between the two agents' instructions (AGENTS.md versus CLAUDE.md) or between files.
2. Part B: table of checks 1..5 with same / different and evidence (queries run, hashes or counts).
3. Conclusion: "recruitment_saas_test is up to date: YES / NO", and for NO the exact steps for the
   Project Owner (for example pnpm db:migrate, pnpm db:seed, runtime_role.sql on recruitment_saas_test).
4. Anything that blocks the next step (HANDOFF_CODEX_S05_T1_T4.md).
Add a status log row to apps/api/README.md naming the report.
Finish with a short summary: conclusion, mismatches, questions for the Project Owner.
```

## Before sending / Trước khi gửi

| # | EN | VI |
|---|---|---|
| 1 | Fill the three passwords in `apps/api/.env.test` | Điền ba mật khẩu trong `apps/api/.env.test` |
| 2 | The `DATABASE_URL` user (`recruitflow_migrator`) must be able to connect to both `recruitment_saas` and `recruitment_saas_test` | User trong `DATABASE_URL` phải kết nối được cả hai database |
| 3 | After the report: if the conclusion is **YES**, send `HANDOFF_CODEX_S05_T1_T4.md`; if **NO**, run the listed steps, then ask Codex to check again | Kết luận **YES** thì gửi prompt T1–T4; **NO** thì làm các bước được liệt kê rồi nhờ Codex kiểm lại |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-22 | Prompt | `DRAFT` | Claude Code | Written at the Project Owner's request as step 0 before the T1–T4 verification; not yet sent / Soạn theo yêu cầu của Project Owner, là bước 0 trước khi xác minh T1–T4; chưa gửi |
| 2026-12-22 | Result / kết quả | — | Project Owner | Owner reports Codex confirmed both databases are in sync; no report file in the project / Owner báo Codex xác nhận hai database đồng bộ; không có file báo cáo trong dự án |
