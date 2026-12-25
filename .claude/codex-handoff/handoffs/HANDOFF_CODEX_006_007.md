# Verification handoff: migrations 006–007 and `migrate.js` / Bàn giao kiểm tra

> For / Dành cho: Codex (Moderator, S05 `$test-strategist`) · From / Từ: Claude Code (S04) · 2026-12-04
>
> Implementation: `IMPLEMENTED` · Verification: `PENDING` · `work_status: DRAFT`
>
> Starts when the Project Owner sends this task to Codex. / Bắt đầu khi Project Owner giao task này cho Codex.

## 1. Question to answer / Câu hỏi cần trả lời

**EN:** Is it safe to run `006`, `007` and the new seed, with the new `migrate.js`, on the Owner's two local databases? Once applied, the migrations cannot be edited, so problems must be found now.

**VI:** Chạy `006`, `007` và seed mới bằng `migrate.js` mới trên hai database local của Owner có an toàn không? Chạy rồi thì không sửa được migration, nên cần tìm lỗi ngay bây giờ.

## 2. Safety rules / Quy tắc an toàn

| # | EN | VI |
|---|---|---|
| S1 | Do not connect to `recruitment_saas` or `recruitment_saas_test`. Use a temporary PostgreSQL cluster on another port | Không kết nối hai database của Owner. Dùng cụm PostgreSQL tạm ở cổng khác |
| S2 | Set `DATABASE_URL` yourself in every shell. If it is unset, the scripts read `apps/api/.env`, which points to an Owner database | Tự đặt `DATABASE_URL` trong mọi cửa sổ lệnh. Nếu không đặt, script sẽ đọc `apps/api/.env`, trỏ tới database của Owner |
| S3 | Do not open or copy `.env` | Không mở hoặc sao chép `.env` |
| S4 | Test broken or extra migrations in a copy of `apps/api/database`, never in the repository | Thử migration lỗi hoặc thêm trên bản sao của `apps/api/database`, không thử trong repo |
| S5 | Report problems; do not fix code, SQL or tests | Báo lỗi; không sửa code, SQL hoặc test |

Temporary cluster, Git Bash; `T` is an empty folder outside the repository. / Cụm tạm; `T` là thư mục trống ngoài repo.

```bash
B="/c/Program Files/PostgreSQL/18/bin"
"$B/initdb.exe" -D "$T/data" -U tmpadmin -A trust -E UTF8 --locale=C
"$B/pg_ctl.exe" -D "$T/data" -o "-p 55439 -c listen_addresses=127.0.0.1" -l "$T/server.log" -w start
"$B/psql.exe" -h 127.0.0.1 -p 55439 -U tmpadmin -d postgres -c "CREATE DATABASE verify_test"
export DATABASE_URL="postgresql://tmpadmin@127.0.0.1:55439/verify_test"
cd apps/api && npm run db:migrate -- --check   # first line must say verify_test
# afterwards: "$B/pg_ctl.exe" -D "$T/data" -m fast -w stop
```

If a `node_modules` link is made for the copy, remove the link before deleting the copy. / Nếu tạo liên kết `node_modules` cho bản sao, gỡ liên kết trước khi xóa bản sao.

## 3. What to verify / Phiên bản cần kiểm tra

`apps/api/package.json` changed after the Codex check (Express 5, 2026-12-04), so its hash no longer matches. / `apps/api/package.json` đã đổi sau khi Codex kiểm tra (Express 5), nên mã băm không còn khớp.

Stop and report if a hash differs. / Dừng và báo nếu mã băm khác. Paths are under `apps/api/database/`, except the first two. / Đường dẫn tính từ `apps/api/database/`, trừ hai dòng đầu.

| File | SHA-256 | Change / Thay đổi |
|---|---|---|
| `.gitattributes` | `7a29543ca828914050e72e6a03559d5b232be57f4ca358bb7340855cc579c7d1` | New: LF for `.sql` / Mới: LF cho `.sql` |
| `apps/api/package.json` | `abb6fbc5a9658ec279a9b94b91095554b46df4142d92d7d88c51be3d2702c59c` | Script `db:test:plan` |
| `scripts/migrate.js` | `24cea189a8a2d43eab03b77597456ab747c32247ff5af7c2584acd7ed3990f77` | Rewritten / Viết lại |
| `scripts/migration-plan.js` | `af92b3ffc09fdae4e1e2ddc732f288628f82fc46e2baaf6857a0539136288ec9` | New / Mới |
| `scripts/seed.js` | `2bd51f1ea0e166d5c1b43d4dc96c65e643f2597772263719910acc4177de9069` | Requires `000`–`007` / Yêu cầu `000`–`007` |
| `migrations/006_organization_access_controls.sql` | `9e9f1fbf7ca4116df22822ab91a496b361d259aafc764b9e8d48639e920ab5d6` | New / Mới |
| `migrations/007_billing_changes_and_integrity.sql` | `f124b9a45a2224325493de74ded875f8211e056508382ad20d70fe338f7c74cf` | New / Mới |
| `seeds/001_permissions_and_role_permissions.sql` | `1d80b2da0df79f9c9e004c2eb35e9baf8de64058b22b7a675caad9da8e7b8299` | 37 permissions, 131 mappings / 37 quyền, 131 ánh xạ |
| `tests/database.integration.test.js` | `30ef3759d596a5ff248a3bc86a1d43f1a4f4d205e56966b60e5bf7b0e616ddb2` | 13 new tests / 13 test mới |
| `tests/migration-plan.test.js` | `9986ac90a856c55a3791741ff425c8695322504946eeaee6b047605639926d06` | New / Mới |

`000`–`005`, `database-config.js` and the ledger format did not change. / `000`–`005`, `database-config.js` và định dạng sổ không đổi.

**Sources / Căn cứ:** [FINAL_DATABASE_DESIGN.md](proposals/FINAL_DATABASE_DESIGN.md), [006_schema_proposal.md](proposals/006_schema_proposal.md), [CHECK_CONSTRAINTS.md](proposals/CHECK_CONSTRAINTS.md), [contracts/02](../../../contracts/02-authorization.md) (permission matrix / ma trận quyền), [README.md](README.md) (upgrade and grants / nâng cấp và cấp quyền). The contract files are `DRAFT`. / Các file contract còn `DRAFT`.

## 4. Acceptance criteria / Tiêu chí

| ID | Criterion EN | Tiêu chí VI |
|---|---|---|
| A1 | New database: `000`–`007` and the seed run; a second run changes nothing | Database mới: chạy hết `000`–`007` và seed; chạy lần hai không đổi gì |
| A2 | Catalog: 33 tables, 58 foreign keys, 130 CHECK, 4 triggers; the CHECK list matches its document | Catalog đúng số lượng; danh sách CHECK khớp tài liệu |
| A3 | Upgrade from `000`–`005` with the old seed and your own data: rows unchanged, schema and permissions equal a new database | Nâng cấp từ `000`–`005` có seed cũ và dữ liệu do Codex tự tạo: dữ liệu giữ nguyên, schema và quyền giống database mới |
| A4 | Seed: 37 permissions, 131 mappings, equal to the matrix; Admin has no default `subscription.manage` or `payment.manage`, also after seeding again | Seed: 37 quyền, 131 ánh xạ, đúng ma trận; Admin không có hai quyền billing mặc định, kể cả khi seed lại |
| A5 | The upgrade stops and the failing file leaves nothing behind: suspended organization (`006`); existing plan or invoice, or status and stage that differ (`007`) | Nâng cấp dừng và file lỗi không để lại gì trong ba trường hợp này |
| A6 | Rules of `006` and `007` hold, including across organizations and with two sessions at once | Quy tắc của `006`, `007` được giữ, kể cả giữa các tổ chức và khi có hai phiên cùng lúc |
| A7 | `migrate.js` runs nothing if an applied file was changed, deleted, renamed or copied, or a new file has a wrong number or name | `migrate.js` không chạy gì nếu file đã chạy bị sửa, xóa, đổi tên, sao chép, hoặc file mới sai số, sai tên |
| A8 | LF and CRLF copies count as equal; a ledger with LF or CRLF hashes is accepted and not rewritten | Bản LF và CRLF được coi là giống nhau; sổ chứa mã LF hoặc CRLF đều được chấp nhận và không bị ghi lại |
| A9 | `--check` never writes, in any spelling that npm passes on; an unknown option runs nothing | `--check` không bao giờ ghi, với mọi cách gõ mà npm chuyển tiếp; tùy chọn lạ thì không chạy gì |
| A10 | Two runners at once are safe; waiting ends after 60 s for another runner and 10 s for a table | Hai lệnh cùng lúc vẫn an toàn; chờ tối đa 60 giây với lệnh khác, 10 giây với bảng |
| A11 | The grants in the README let `recruitflow_app` do what the contract needs, and no more | SQL cấp quyền trong README đủ cho `recruitflow_app` theo contract, không dư |

`db:test` (29 tests) and `db:test:plan` (14) were written by the implementer. Run them, but do not rely on them alone. / Hai bộ test này do người triển khai viết. Hãy chạy, nhưng không chỉ dựa vào chúng.

## 5. Where to look hardest / Chỗ cần soi kỹ nhất

| # | EN | VI |
|---|---|---|
| 1 | `--check` takes no lock. Can it mislead while another runner is working? | `--check` không lấy khóa. Có báo sai khi một lệnh khác đang chạy không? |
| 2 | If the connection drops during a migration, `ROLLBACK` also fails and may hide the first error | Nếu mất kết nối giữa chừng, `ROLLBACK` cũng lỗi và có thể che lỗi gốc |
| 3 | A migration file that contains its own `COMMIT` breaks the single transaction; this is not detected | File migration tự chứa `COMMIT` sẽ phá transaction chung; script không phát hiện |
| 4 | `seed.js` counts ledger names matching `^00[0-7]_`; it must change when `008` becomes required | `seed.js` đếm tên theo `^00[0-7]_`; phải sửa khi cần `008` |
| 5 | `subscription_changes.invoice_id` may point to an invoice of another subscription in the same organization; the backend must check it | `invoice_id` có thể trỏ tới hóa đơn của subscription khác trong cùng tổ chức; backend phải kiểm tra |
| 6 | The foreign key `fk_applications_stage_status` forces stage and status to change in one `UPDATE`. Does every contract flow allow that? | Khóa ngoại này buộc đổi stage và status trong cùng một `UPDATE`. Mọi luồng trong contract có làm được không? |
| 7 | One unpaid invoice per subscription: does any approved flow need two? | Một hóa đơn chưa trả cho mỗi subscription: có luồng đã duyệt nào cần hai không? |

## 6. Implementer's evidence / Bằng chứng của người triển khai

Run by Claude Code on 2026-12-04 in temporary clusters, deleted afterwards; no logs were kept. It is not independent verification. / Claude Code chạy trên cụm tạm, đã xóa, không lưu log. Đây không phải xác minh độc lập.

- New install, and upgrade with data: `db:test` 29/29 on both; schema dumps and permissions equal. / Cài mới và nâng cấp có dữ liệu: 29/29 ở cả hai; schema và quyền giống nhau.
- `db:test:plan` 14/14; 15 command-line scenarios for `migrate.js`. / 14/14; 15 tình huống chạy lệnh thật.
- The three stop conditions, one two-session case (`overdue_extensions`), and a sample of the grants. / Ba trường hợp phải dừng, một trường hợp hai phiên, thử một phần quyền.

**Found in a second check, not fixed / Phát hiện khi rà soát lại, chưa sửa:** 31 of 56 rules have no behavior test, and four script problems (`TC-N12`–`TC-N15`). All test cases: [tests/TEST_CASES.md](tests/TEST_CASES.md). / 31/56 quy tắc chưa có test hành vi và bốn vấn đề ở script. Đặc tả mọi test case: [tests/TEST_CASES.md](tests/TEST_CASES.md).

**Not tested / Chưa thử:** other two-session cases, large data, `.gitattributes` with git, PostgreSQL 15–17, a lost connection. / Các trường hợp hai phiên khác, dữ liệu lớn, `.gitattributes` với git, PostgreSQL 15–17, mất kết nối.

## 7. Out of scope / Ngoài phạm vi

Business decisions already approved by the Owner, the deferred `trial_claims` table, `specification/` (still V1.0 with 27 tables), API code, production. Report a concern about an approved decision separately from defects. / Quyết định nghiệp vụ Owner đã duyệt, bảng `trial_claims` đã dời, `specification/` (vẫn là V1.0 với 27 bảng), code API, production. Nếu lo ngại về quyết định đã duyệt, ghi riêng, không tính là lỗi.

## 8. Expected result / Kết quả mong đợi

1. A Verification Report in `apps/api/database/VERIFICATION_REPORT_006_007.md`: status per criterion A1–A11 with commands and actual output, findings by severity, what was not verified. / Báo cáo: trạng thái từng tiêu chí kèm lệnh và kết quả thật, phát hiện theo mức độ, phần chưa xác minh.
2. One recommendation to the Project Owner: run on the databases, fix first, or inconclusive. / Một khuyến nghị cho Project Owner: chạy được, cần sửa trước, hoặc chưa kết luận được.
3. A status log row in the README of `migrations/`, `seeds/`, `scripts/` and `tests/`: `VERIFIED` only for parts that passed with evidence, otherwise `DRAFT`. / Một dòng nhật ký trong bốn README: chỉ ghi `VERIFIED` cho phần đạt và có bằng chứng, còn lại giữ `DRAFT`.
