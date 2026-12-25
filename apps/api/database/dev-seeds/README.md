# Development seeds

`apps/api/database/dev-seeds/`

**EN:** Local sample data for development. Never run on production; not part of `db:seed`.

**VI:** Dành cho dữ liệu mẫu khi phát triển. Không bao giờ chạy trên production; không thuộc `db:seed`.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [dev-trial.sql](dev-trial.sql) | Gives the listed organizations a 14-day trial on `starter-monthly`, as SB-06 (T9) will do, so that zone C3 can be tried before T9 (P-2, T3-6). Run in pgAdmin as `recruitflow_migrator` after `db:seed`; edit the slug list first; only adds rows; safe to run again | Cho các tổ chức trong danh sách dùng thử 14 ngày theo `starter-monthly`, giống SB-06 (T9) sẽ làm, để thử vùng C3 trước khi có T9 (P-2, T3-6). Chạy trong pgAdmin bằng `recruitflow_migrator` sau `db:seed`; sửa danh sách slug trước; chỉ thêm dòng; chạy lại an toàn |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-10 | `dev-trial.sql` | `DRAFT` | Claude Code (S04) | Temporary PostgreSQL 18 cluster (deleted): a new organization went from `403 SUBSCRIPTION_REQUIRED` to `200` on `GET /o`; 14 days, three entitlements; a second run and an unknown slug were skipped with a notice / Cụm tạm (đã xóa): tổ chức mới chuyển từ `403` sang `200` ở `GET /o`; 14 ngày, ba quyền lợi; lần chạy thứ hai và slug không tồn tại đều được bỏ qua kèm thông báo |
