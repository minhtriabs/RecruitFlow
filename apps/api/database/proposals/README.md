# Database proposals / Đề xuất database

`apps/api/database/proposals/`

**EN:** Design documents for `006` and `007`, whose SQL is in [migrations/](../migrations/README.md), and deferred schema changes. `db:migrate` does not read this folder.

**VI:** Tài liệu thiết kế của `006`, `007` (SQL nằm trong [migrations/](../migrations/README.md)) và thay đổi schema dời lại. `db:migrate` không đọc thư mục này.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #0 | [FINAL_DATABASE_DESIGN.md](FINAL_DATABASE_DESIGN.md) | **Start here.** Final V1 design, approved 2026-12-04: `000`–`005` + 006 + 007, 33 tables, approval table | **Đọc trước.** Thiết kế V1 cuối cùng, đã duyệt 2026-12-04: `000`–`005` + 006 + 007, 33 bảng, bảng phê duyệt |
| #1 | [006_schema_proposal.md](006_schema_proposal.md) | Design, rules, rollout, tests and open decisions for 006 | Thiết kế, quy tắc, triển khai, test và quyết định còn mở của 006 |
| #2 | [DATABASE_OVERVIEW.png](DATABASE_OVERVIEW.png), [.svg](DATABASE_OVERVIEW.svg) | Picture of the 33 tables and their links | Hình 33 bảng và mối liên hệ |
| #3 | [CHECK_CONSTRAINTS.md](CHECK_CONSTRAINTS.md) | All 130 CHECK rules by table, with meaning | 130 CHECK theo từng bảng, kèm ý nghĩa |
| #4 | [deferred_trial_claims.draft.sql](deferred_trial_claims.draft.sql) | Deferred to a later phase: table against repeated trials | Dời sang giai đoạn sau: bảng chống dùng thử nhiều lần |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-03 | Proposal 006 / Đề xuất 006 | `NOT_STARTED` | Claude Code (S02) | Design only; SQL never run / Chỉ là thiết kế; SQL chưa chạy |
| 2026-12-04 | Final design, proposal 007 / Thiết kế cuối cùng, đề xuất 007 | `NOT_STARTED` | Claude Code (S02) | Design only, not in `migrations/`. Drafts 006 and 007 ran in a temporary cluster, now deleted: 18/18 scenarios; details in the design, section 7 / Chỉ là thiết kế. SQL nháp 006, 007 đã chạy trên cụm tạm, đã xóa: 18/18 tình huống; chi tiết ở mục 7 |
| 2026-12-04 | 006 and 007 after the Owner's design approval; trial claims deferred / 006 và 007 sau khi Owner duyệt thiết kế; dời bảng chống dùng thử nhiều lần | `NOT_STARTED` | Claude Code (S02) | Not in `migrations/`. Run again in a temporary cluster, now deleted: 33 tables, 58 foreign keys, 130 CHECK; 15 of 16 existing tests pass, the other expects 27 tables / Chưa ở `migrations/`. Chạy lại trên cụm tạm, đã xóa: 33 bảng, 58 khóa ngoại, 130 CHECK; 15/16 test hiện có đạt, test còn lại chờ 27 bảng |
| 2026-12-04 | `006`, `007` moved to `migrations/` / chuyển sang `migrations/` | `DRAFT` | Claude Code (S04) | See [migrations](../migrations/README.md) / Xem [migrations](../migrations/README.md) |
