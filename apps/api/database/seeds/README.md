# Database seeds

`apps/api/database/seeds/`

**EN:** Reference data required by the application.

**VI:** Dữ liệu nền mà ứng dụng cần.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [001_permissions_and_role_permissions.sql](001_permissions_and_role_permissions.sql) | Global seed: 37 permissions, 131 role mappings; repeatable | Seed chung: 37 quyền, 131 ánh xạ role; chạy lại được |
| #2 | [002_organization_pipeline_provisioning.sql](002_organization_pipeline_provisioning.sql) | Seven default stages for one new organization; runs inside its creation transaction | Bảy stage mặc định cho một tổ chức mới; chạy trong transaction tạo tổ chức |
| #3 | [003_plans.sql](003_plans.sql) | Global seed: six plans (Starter, Growth, Business; monthly and yearly) and three entitlements each; adds missing rows, never changes existing ones (G-5) | Seed chung: sáu gói (Starter, Growth, Business; tháng và năm), mỗi gói ba quyền lợi; chỉ thêm dòng còn thiếu, không sửa dòng đã có (G-5) |

## Notes / Ghi chú

- Only the Org Owner manages billing (`subscription.manage`, `payment.manage`); Org Admins never do (T4-2a, Project Owner, 2026-12-15). `billing_access_grants` of migration `006` is not used in V1.
  - VI: Chỉ Org Owner quản lý billing; Org Admin không bao giờ có (T4-2a, Project Owner, 2026-12-15). Bảng `billing_access_grants` của migration `006` không dùng trong V1.
- The seed adds rows but never removes them. Removing a permission needs a migration.
  - VI: Seed chỉ thêm, không xóa. Muốn bỏ quyền phải dùng migration.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-01 | `001`, `002` | `DRAFT` | Codex | Codex implemented (RF-DB-001); the Project Owner ran `db:test` 16/16 on 2026-12-01; independent verification is still pending / Codex triển khai; Project Owner chạy `db:test` đạt 16/16; chưa có xác minh độc lập |
| 2026-12-23 | `001`: new permission `job.reopen`; `job.reopen` and `application.restore` granted to Owner, Admin, Recruiter; description of `application.restore` updated (T5-19b). 38 permissions, 137 mappings / thêm quyền `job.reopen`; cấp hai quyền cho Owner, Admin, Recruiter; sửa mô tả `application.restore` | `DRAFT` | Claude Code (S04) | `db:test` 29/29 on a disposable database (dropped), including counts 38/137 and the new role checks; `pnpm test:api` seeds the same way (123/123). The description is updated on re-seed because `permissions` uses `ON CONFLICT DO UPDATE`. **Project Owner: run `pnpm db:seed` on both databases** / `db:test` 29/29 trên database dùng một lần; mô tả được cập nhật khi seed lại. **Project Owner cần chạy `pnpm db:seed` trên cả hai database** |
| 2026-12-15 | `001` comment line: billing is Owner-only (T4-2a) / dòng chú thích: billing chỉ của Owner | `DRAFT` | Claude Code (S04) | Comment only, no mapping changed; the 2026-12-04 `VERIFIED` row applies to the earlier file (F-08) / Chỉ sửa chú thích, không đổi ánh xạ; dòng `VERIFIED` ngày 2026-12-04 thuộc bản trước (F-08) |
| 2026-12-10 | `003` plans, comment line of `001` / dòng chú thích của `001` | `DRAFT` | Claude Code (S04) | Project Owner decisions G-1 to G-6 (contracts/06, 07 Q-06). Temporary PostgreSQL 18 cluster (deleted): migrate, seed twice → 6 plans, 18 entitlements; a changed price and limit were kept after a third seed; `db:test` 29/29, `db:test:plan` 14/14. Not run on the Owner's databases / Quyết định G-1 đến G-6. Cụm tạm (đã xóa): migrate, seed hai lần → 6 gói, 18 quyền lợi; giá và giới hạn bị sửa vẫn giữ nguyên sau lần seed thứ ba; `db:test` 29/29, `db:test:plan` 14/14. Chưa chạy trên database của Owner |
| 2026-12-04 | `001` | `DRAFT` | Claude Code (S04) | 37 and 131 after seeding twice, and after upgrading the old seed; temporary cluster, now deleted; not run on the Owner's databases; waiting for Codex / cụm tạm, đã xóa; chưa chạy trên database của Owner; chờ Codex |

## Independent verification status log / Nhật ký xác minh độc lập

**F-08 (Codex, 2026-12-15):** the `VERIFIED` row of 2026-12-04 for seed `001` applies to the file as it was then. The file has changed since (comment lines only, 2026-12-10 and 2026-12-15), so the current file is `DRAFT` until Codex runs `db:test` again. / Dòng `VERIFIED` ngày 2026-12-04 của seed `001` áp dụng cho bản lúc đó. File đã đổi (chỉ dòng chú thích), nên bản hiện tại là `DRAFT` cho tới khi Codex chạy lại `db:test`.

| Date / Ngày | Part / Phần | work_status | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-04 | Seed 001 | VERIFIED | Codex (S05) | PostgreSQL 18 verify_test: independent query found 37 permissions, 131 mappings and no default Admin billing grants after two seed runs; [report A4](../../../../.claude/codex-handoff/reports/VERIFICATION_REPORT_006_007.md) / Truy vấn độc lập thấy 37 quyền, 131 ánh xạ, không có quyền billing mặc định của Admin sau hai lần seed; xem A4 |
| 2026-12-23 | `001`: new permission `candidate.notes.view`, granted to Owner, Admin, Recruiter, Hiring Manager (T6-1, Q-03). 39 permissions, 141 mappings / thêm quyền `candidate.notes.view` cho Owner, Admin, Recruiter, Hiring Manager | `DRAFT` | Claude Code (S04) | Seeded twice by the test harness on disposable databases; `db:test` TC-D29 29/29. The Owner must run `pnpm db:seed` on `recruitment_saas` and `recruitment_saas_test` / Harness seed trên database dùng một lần; Owner cần chạy `pnpm db:seed` trên hai database của mình |
