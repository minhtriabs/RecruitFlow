# Authored seeds (reference)

`apps/api/database/specification/seeds/`

**EN:** Approved design source kept next to the code. The files that run are in `apps/api/database/seeds/`.

**VI:** Bản gốc thiết kế đã duyệt, lưu cạnh code. File được chạy nằm ở `apps/api/database/seeds/`.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [001_permissions_and_role_permissions.sql](001_permissions_and_role_permissions.sql) | Global seed: 36 permissions, 122 role mappings; repeatable | Seed chung: 36 quyền, 122 ánh xạ role; chạy lại được |
| #2 | [002_organization_pipeline_provisioning.sql](002_organization_pipeline_provisioning.sql) | Seven default stages for one new organization; runs inside its creation transaction | Bảy stage mặc định cho một tổ chức mới; chạy trong transaction tạo tổ chức |

## Notes / Ghi chú

- The 41 package files are identical in `docs/recruitflow-database-v1-spec/` and `apps/api/database/specification/`. The README files of the subfolders were added later and are not part of the package.
  - VI: 41 file của gói giống hệt nhau ở `docs/recruitflow-database-v1-spec/` và `apps/api/database/specification/`. README của các thư mục con được thêm sau, không thuộc gói.
