# RecruitFlow Database V1.0

**Current V1 structure:** migrations `000`–`007`, 33 tables, described in [proposals/FINAL_DATABASE_DESIGN.md](proposals/FINAL_DATABASE_DESIGN.md). `006` and `007` were approved on 2026-12-04 and are still V1: the project is not finished, so structural changes do not get a new version name; they are recorded in the status log of [migrations/](migrations/README.md). `specification/` keeps the first design (27 tables, `000`–`005`) as history and is not updated for `006` and `007`; when the two disagree, the migrations are the source. The global seed runs after all eight migrations.

VI: **Cấu trúc V1 hiện tại:** migration `000`–`007`, 33 bảng, mô tả trong [proposals/FINAL_DATABASE_DESIGN.md](proposals/FINAL_DATABASE_DESIGN.md). `006`, `007` được duyệt ngày 2026-12-04 và vẫn là V1: dự án chưa hoàn thành nên thay đổi cấu trúc không đặt tên phiên bản mới; thay đổi được ghi trong nhật ký của [migrations/](migrations/README.md). `specification/` giữ thiết kế đầu tiên (27 bảng, `000`–`005`) làm lịch sử, không cập nhật theo `006`, `007`; khi hai bên khác nhau, migration là nguồn chuẩn. Seed chung chạy sau đủ tám migration.

## Local setup

1. Create a local PostgreSQL 15+ database and separate migration/runtime roles. The migration role owns the schema and database objects. The application role should receive only the privileges it needs; do not use a PostgreSQL superuser for runtime traffic.
2. Set `DATABASE_URL` in the shell or in an untracked `.env` in `apps/api`. Commands reject remote hosts, production mode, and production-named databases.
3. From `apps/api`, run `npm run db:migrate -- --check` to see what would run, then `npm run db:migrate`, then `npm run db:seed`. / Từ `apps/api`, chạy `npm run db:migrate -- --check` để xem trước, rồi `npm run db:migrate`, rồi `npm run db:seed`.
4. Run integration checks only against a disposable database whose name ends in `_test`: `npm run db:test`.

The migration runner applies migrations in lexical/numeric order, serializes runners with a PostgreSQL advisory lock, stores SHA-256 checksums in `recruitflow_meta.schema_migrations`, and wraps each migration and ledger insert in one transaction. A changed applied migration is rejected; use a new forward migration. Migration history and SQL are not rewritten on failure.

Since 2026-12-04 the runner checks every file against the ledger before it applies anything, and stops on changed, missing, renamed, misnumbered or misnamed files. Details: [scripts/README.md](scripts/README.md).

VI: Từ 2026-12-04, script đối chiếu mọi file với sổ trước khi chạy, và dừng nếu có file bị sửa, mất, đổi tên, sai số hoặc sai tên. Chi tiết: [scripts/README.md](scripts/README.md).

The internal ledger is outside `public`; the application schema has exactly 33 public tables.

## Upgrade from `005` / Nâng cấp từ `005`

1. Back up the database. / Sao lưu database.
2. Run `npm run db:migrate -- --check`; read the database name in the first line. / Chạy lệnh này và xem tên database ở dòng đầu.
3. Run `npm run db:migrate`, then `npm run db:seed`. Run both: `006` removes the default billing permissions of Admins, and the seed adds the new ones. / Chạy cả hai lệnh: `006` bỏ quyền billing mặc định của Admin, seed thêm các quyền mới.
4. As the owner of the tables, grant the runtime role access (below). / Dùng tài khoản sở hữu bảng để cấp quyền cho role runtime (bên dưới).

The upgrade stops, and the failing file changes nothing, if: an organization is already suspended (`006`); `plans` or `invoices` has rows, or an application's status does not match its stage (`007`). / Nâng cấp sẽ dừng và file bị lỗi không đổi gì nếu: đã có tổ chức bị tạm ngưng (`006`); `plans` hoặc `invoices` đã có dữ liệu, hoặc có hồ sơ mà trạng thái không khớp stage (`007`).

The full list for all 33 tables is [grants/runtime_role.sql](grants/README.md); it replaces the block below when run. Since decision G-1 (2026-12-09) the API only reads `organization_suspensions`. / Danh sách đầy đủ cho cả 33 bảng nằm ở `grants/runtime_role.sql`; chạy file đó là thay cho khối bên dưới. Từ quyết định G-1 (2026-12-09), API chỉ đọc `organization_suspensions`.

Runtime privileges added by `006` and `007`; replace the role name if yours differs. / Quyền runtime thêm cho `006`, `007`; đổi tên role nếu khác.

```sql
GRANT SELECT, INSERT, UPDATE ON organization_suspensions, subscription_changes, user_tokens TO recruitflow_app;  -- billing_access_grants: none since G-7 / không cấp từ G-7
GRANT SELECT, INSERT ON overdue_extensions TO recruitflow_app;
GRANT SELECT ON organization_roles TO recruitflow_app;
GRANT USAGE ON SEQUENCE invoice_number_seq TO recruitflow_app;
GRANT DELETE ON subscription_entitlements, pipeline_stages, idempotency_records TO recruitflow_app;
```

## Seeds

- `001_permissions_and_role_permissions.sql`: global reference data. It is repeatable and does not grant reserved delete/restore permissions.
- `002_organization_pipeline_provisioning.sql`: organization provisioning data. It is a reference fragment. Call `provisionOrganizationPipeline(transactionClient, organizationId)` from `scripts/organization-pipeline.js` inside the same transaction that creates the organization and initial Owner. This helper does not create its own transaction.
- `003_plans.sql`: the V1 plan catalog (six plans, three entitlements each), approved by the Project Owner on 2026-12-10 (G-1 to G-6). `db:seed` runs `001`, then `003`, in one transaction.
  - VI: danh mục gói V1 (sáu gói, mỗi gói ba quyền lợi), Project Owner duyệt ngày 2026-12-10 (G-1 đến G-6). `db:seed` chạy `001` rồi `003` trong một transaction.
- No development/test user, organization, session, invoice, or payment records are seeded.
  - VI: Không seed user, tổ chức, session, hóa đơn hay thanh toán dùng cho phát triển hoặc thử nghiệm.

## Verification and limitations

`npm run db:test` refuses databases not named with the `_test` suffix. Tests inspect the actual PostgreSQL catalog and exercise tenant-aware foreign keys, unique constraints, immutable slugs, append-only history/audit, submitted feedback immutability, pipeline provisioning, and permission seeds. A passing local test run is implementation evidence, not independent verification or production approval.

The schema does not enforce all application-level invariants. In particular, exactly one active Owner and initial Organization/Owner/pipeline atomicity require application transaction logic. The source package has no rollback scripts; recovery is forward-only and must be reviewed before production.

## Verification handoff / Bàn giao kiểm tra

[HANDOFF_CODEX_006_007.md](../../../.claude/codex-handoff/handoffs/HANDOFF_CODEX_006_007.md): what Codex should verify before `006` and `007` run on the Owner's databases. / Những gì Codex cần kiểm tra trước khi chạy `006`, `007` trên database của Owner.

## Proposals / Đề xuất

Design documents and deferred schema changes are in [proposals/](proposals/README.md). `db:migrate` does not read that folder.

VI: Tài liệu thiết kế và thay đổi schema dời lại nằm trong [proposals/](proposals/README.md). `db:migrate` không đọc thư mục đó.

## Independent verification / Xác minh độc lập

See [VERIFICATION_REPORT_006_007.md](../../../.claude/codex-handoff/reports/VERIFICATION_REPORT_006_007.md) for Codex's A1–A11 evidence, findings and recommendation. / Xem báo cáo trên để biết bằng chứng A1–A11, phát hiện và khuyến nghị của Codex.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-08 | Introduction of this README / Phần mở đầu README | `DRAFT` | Claude Code (S04) | Project Owner approved V-2: states that the current V1 is `000`–`007` (33 tables), that `specification/` is the first design kept as history, and that migrations win when they disagree. No SQL or schema changed / Project Owner duyệt V-2: nêu rõ V1 hiện tại là `000`–`007` (33 bảng), `specification/` là thiết kế đầu giữ làm lịch sử, migration là nguồn chuẩn khi khác nhau. Không đổi SQL hay schema |
| 2026-12-10 | Seed `003_plans.sql`; `db:seed` runs `001` and `003` / chạy `001` và `003` | `DRAFT` | Claude Code (S04) | Temporary PostgreSQL 18 cluster (deleted): seed twice → 6 plans, 18 entitlements; `db:test` 29/29, `db:test:plan` 14/14; not run on the Owner's databases / Cụm tạm (đã xóa): seed hai lần → 6 gói, 18 quyền lợi; `db:test` 29/29, `db:test:plan` 14/14; chưa chạy trên database của Owner |
| 2026-12-09 | New folder `grants/` / Thư mục mới | `DRAFT` | Claude Code (S04) | Project Owner approved saving the runtime grants as `grants/runtime_role.sql`; not run yet / Project Owner duyệt lưu file quyền runtime; chưa chạy |
| 2026-12-25 | `HANDOFF_CODEX_006_007.md` and `VERIFICATION_REPORT_006_007.md` moved to [.claude/codex-handoff/](../../../.claude/codex-handoff/README.md) (D1–D6) / chuyển handoff và báo cáo 006, 007 | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Files moved without changing their content; catalog and links updated; older status log rows keep their wording, only the link paths changed / Chuyển file không đổi nội dung; cập nhật danh mục và link; các dòng nhật ký cũ giữ nguyên chữ, chỉ đổi đường dẫn link |
| 2026-12-25 | `IMPLEMENTATION_REPORT.md` (Codex report RF-DB-001 of 2026-11-30, 27 tables) moved to [.claude/codex-handoff/reports/](../../../.claude/codex-handoff/reports/IMPLEMENTATION_REPORT.md) (X2); empty `.gitkeep` files removed from `dev-seeds/`, `migrations/`, `seeds/` (X3) / chuyển báo cáo cũ; xóa các `.gitkeep` rỗng | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Before the first full push to GitHub; the three folders now hold files, so the placeholders are not needed / Trước lần đẩy đầy đủ đầu tiên; ba thư mục đã có file nên không cần file giữ chỗ |
