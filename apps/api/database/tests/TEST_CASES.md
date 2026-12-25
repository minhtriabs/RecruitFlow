# Database test cases / Đặc tả test case database

> `artifact_status: DRAFT` · Prepared by Claude Code on 2026-12-04 from the implemented tests; Codex (S05) may change it. / Claude Code soạn ngày 2026-12-04 từ các test đã có; Codex (S05) có thể điều chỉnh.

**EN:** What each test sets up, does and expects, for migrations `000`–`007`, the permission seed and `migrate.js`.

**VI:** Mỗi test chuẩn bị gì, làm gì và mong đợi gì, cho migration `000`–`007`, seed quyền và `migrate.js`.

## 1. Summary / Tổng quan

| Group / Nhóm | IDs | Count | Run by / Cách chạy | Last result / Kết quả gần nhất |
|---|---|---:|---|---|
| A. Database rules / Quy tắc database | `TC-D01`–`TC-D29` | 29 | `npm run db:test` | 29 pass / đạt, 2026-12-04 |
| B. Migration file checks / Kiểm tra file migration | `TC-P01`–`TC-P14` | 14 | `npm run db:test:plan` | 14 pass / đạt, 2026-12-04 |
| C. Running `migrate.js` / Chạy `migrate.js` | `TC-M01`–`TC-M15` | 15 | By hand / Chạy tay | 15 pass / đạt, 2026-12-04 |
| D. Install, upgrade, privileges / Cài mới, nâng cấp, phân quyền | `TC-U01`–`TC-U08` | 8 | By hand / Chạy tay | 8 pass / đạt, 2026-12-04 |
| E. Missing / Còn thiếu | `TC-N01`–`TC-N15` | 15 | Not written / Chưa viết | 4 known failures / 4 lỗi đã biết |

All results are the implementer's own, from temporary PostgreSQL 18 clusters. They are not independent verification. / Mọi kết quả do người triển khai tự chạy trên cụm PostgreSQL 18 tạm, không phải xác minh độc lập.

**Error codes / Mã lỗi:** `23505` duplicate / trùng · `23503` missing or foreign link / liên kết không tồn tại hoặc sai tổ chức · `23514` CHECK broken / vi phạm CHECK · `55000` row is locked against change / dòng không được sửa · `55P03` lock timeout / hết giờ chờ khóa.

## 2. Group A: database rules / Quy tắc database

**Setup / Chuẩn bị:** a local database whose name ends in `_test`, migrated and seeded, so `plans` holds the six plans of seed `003`. Each test runs in a transaction that is rolled back, so no data stays. / Database local có tên kết thúc bằng `_test`, đã migrate và seed, bảng `plans` có sáu gói của seed `003`. Mỗi test chạy trong transaction rồi hoàn tác, không để lại dữ liệu.

### Migrations `000`–`005` and seed / và seed

| ID | Case EN | Tình huống VI | Expected / Mong đợi |
|---|---|---|---|
| TC-D01 | Count the database objects | Đếm các đối tượng trong database | 33 tables, 58 foreign keys, 130 CHECK, 4 triggers, 8 ledger rows |
| TC-D02 | Create the default pipeline for a new organization | Tạo pipeline mặc định cho tổ chức mới | 7 stages in the right order, 1 default / đúng thứ tự, 1 mặc định |
| TC-D03 | Invite with a member of organization B as inviter in A; then with a member of A | Người mời thuộc tổ chức B; sau đó thuộc A | `23503`; then accepted / sau đó được nhận |
| TC-D04 | Application in A for a candidate of B | Hồ sơ ở A cho ứng viên của B | `23503` |
| TC-D05 | Same email twice; email with capitals and spaces | Trùng email; email có chữ hoa và khoảng trắng | `23505`; `23514` |
| TC-D06 | Two organizations with one slug | Hai tổ chức cùng slug | `23505` |
| TC-D07 | Two invitations with one token; two pending ones for one email | Hai lời mời cùng token; hai lời mời chờ cùng email | `23505` twice / hai lần |
| TC-D08 | Second active Owner | Owner hoạt động thứ hai | `23505` |
| TC-D09 | Change an organization's slug | Đổi slug của tổ chức | `55000` |
| TC-D10 | Interview that ends before it starts; second coordinator | Phỏng vấn kết thúc trước khi bắt đầu; coordinator thứ hai | `23514`; `23505` |
| TC-D11 | Assign a member to a job twice; second active application for the same job | Phân công trùng; hồ sơ đang xử lý thứ hai cho cùng job | `23505` twice / hai lần |
| TC-D12 | Same provider event twice; same idempotency key twice; read the plan catalog | Trùng sự kiện cổng thanh toán; trùng khóa idempotency; đọc danh mục gói | `23505` twice; the six plans of seed `003` with their prices, ranks and three entitlements each (G-1 to G-6, 2026-12-10) / hai lần; sáu gói của seed `003` đúng giá, thứ bậc và ba quyền lợi mỗi gói |
| TC-D13 | Read the seeded permissions | Đọc quyền đã seed | `interview.complete` exists; reserved permissions (`job.delete`, `candidate.delete`, `application.delete`) granted to nobody; `application.restore` is granted since T5-19b (2026-12-23) / quyền dự trữ không cấp cho ai; `application.restore` được cấp từ T5-19b |
| TC-D14 | Update, delete a stage history row | Sửa, xóa lịch sử stage | `55000` twice / hai lần |
| TC-D15 | Update, delete an audit row | Sửa, xóa dòng audit | `55000` twice / hai lần |
| TC-D16 | Update, delete submitted feedback | Sửa, xóa đánh giá đã gửi | `55000` twice / hai lần |

### Migration `006`

| ID | Case EN | Tình huống VI | Expected / Mong đợi |
|---|---|---|---|
| TC-D17 | Grant billing twice; grant to oneself; revoke, then grant again | Cấp billing hai lần; tự cấp; thu hồi rồi cấp lại | `23505` `uq_billing_access_active`; `23514` `ck_billing_access_not_self`; accepted, 2 rows kept / được nhận, giữ 2 dòng |
| TC-D18 | Member, granter, revoker from another organization | Người nhận, người cấp, người thu hồi thuộc tổ chức khác | `23503` each / mỗi trường hợp |
| TC-D19 | Suspension with a blank message; second open one; lift, then suspend again | Tạm ngưng không có nội dung; lần mở thứ hai; gỡ rồi tạm ngưng lại | `23514`; `23505`; accepted / được nhận |
| TC-D20 | First grace, then grace for a later subscription of the same organization | Ân hạn lần đầu, rồi ân hạn cho subscription sau của cùng tổ chức | Accepted; `23505` `uq_overdue_extensions_org` / Được nhận; `23505` |

### Migration `007` and new seed / và seed mới

| ID | Case EN | Tình huống VI | Expected / Mong đợi |
|---|---|---|---|
| TC-D21 | Status `rejected` in stage Offer; status `active` in Hired; move to Screening; hire | Status `rejected` ở Offer; `active` ở Hired; chuyển sang Screening; tuyển | `23503` twice; accepted twice / hai lần; được nhận hai lần |
| TC-D22 | Disable Hired; disable New; add a second rejected stage; disable Offer | Tắt Hired; tắt New; thêm stage rejected thứ hai; tắt Offer | `23514`; `23514`; `23505`; accepted / được nhận |
| TC-D23 | Renewal without period; credit on a renewal; credit above subtotal; second unpaid invoice | Gia hạn không có kỳ; khấu trừ ở hóa đơn gia hạn; khấu trừ quá tạm tính; hóa đơn chưa trả thứ hai | `23514` three times; `23505` `uq_invoices_one_unpaid` / ba lần; `23505` |
| TC-D24 | Upgrade without invoice; cancellation with a target plan; change to the same plan; second pending change; new change after the first is cancelled | Nâng gói không có hóa đơn; hủy gói có gói đích; đổi sang chính gói đó; thay đổi chờ thứ hai; tạo mới sau khi hủy | `23514` three times; `23505`; accepted / ba lần; `23505`; được nhận |
| TC-D25 | Trial without an end date; second current subscription during a trial | Dùng thử không có ngày kết thúc; subscription hiện hành thứ hai khi đang dùng thử | `23514`; `23505` |
| TC-D26 | Reset and verification links together; second reset link; unknown purpose; new link after use | Link đặt lại và link xác minh cùng lúc; link đặt lại thứ hai; mục đích lạ; link mới sau khi đã dùng | Accepted; `23505`; `23514`; accepted / Được nhận; `23505`; `23514`; được nhận |
| TC-D27 | New candidate; set version to 0 | Ứng viên mới; đặt version bằng 0 | Version 1; `23514` |
| TC-D28 | Read role ranks | Đọc thứ bậc role | Owner 30, Admin 20, others 10 / còn lại 10 |
| TC-D29 | Compare the seed with the permission matrix | So seed với ma trận quyền | 39 permissions, 141 mappings (T6-1, 2026-12-23; before: 38, 137 after T5-19b; 37, 131 at first); `subscription.manage`, `payment.manage`: Owner only; `pipeline.manage`: Owner, Admin; `job.reopen`, `application.restore`: Owner, Admin, Recruiter; `candidate.notes.view`: Owner, Admin, Recruiter, Hiring Manager; feedback: all 6 roles / 39 quyền, 141 ánh xạ (T6-1; trước đó 38, 137 sau T5-19b; ban đầu 37, 131); `candidate.notes.view`: Owner, Admin, Recruiter, Hiring Manager; hai quyền billing chỉ Owner; pipeline: Owner, Admin; `job.reopen`, `application.restore`: Owner, Admin, Recruiter; đánh giá: cả 6 role |

## 3. Group B: migration file checks / Kiểm tra file migration

**Setup / Chuẩn bị:** none; no database. The tests pass made-up files and ledger rows to `planMigrations`. / Không cần database; test đưa file và sổ giả vào `planMigrations`.

| ID | Case EN | Tình huống VI | Expected / Mong đợi |
|---|---|---|---|
| TC-P01 | Empty ledger, files in mixed order | Sổ trống, file lộn xộn | All pending, in number order / Đều chờ chạy, đúng thứ tự số |
| TC-P02 | Two applied files and one new | Hai file đã chạy, một file mới | Two skipped, one pending / Bỏ qua hai, chờ chạy một |
| TC-P03 | LF and CRLF copies against LF and CRLF ledger hashes | File LF, CRLF với mã LF, CRLF trong sổ | Counted as unchanged / Coi là không đổi |
| TC-P04 | New file saved with CRLF | File mới lưu bằng CRLF | Run and recorded as LF / Chạy và ghi sổ theo LF |
| TC-P05 | One space added to an applied file | Thêm một dấu cách vào file đã chạy | Error: content changed / Lỗi: nội dung thay đổi |
| TC-P06 | Applied file deleted | Xóa file đã chạy | Error: file is missing / Lỗi: thiếu file |
| TC-P07 | Applied file renamed, also with a new number and CRLF | Đổi tên file đã chạy, kể cả đổi số và CRLF | One error naming the old file / Một lỗi, nêu tên cũ |
| TC-P08 | Applied file renamed and edited | Vừa đổi tên vừa sửa nội dung | Error: old file is missing / Lỗi: thiếu file cũ |
| TC-P09 | Copy of an applied file under a new name | Sao chép file đã chạy sang tên mới | Error: same content / Lỗi: trùng nội dung |
| TC-P10 | New `002` when `003` is applied | Thêm `002` khi `003` đã chạy | Error: comes before / Lỗi: sai thứ tự |
| TC-P11 | Two files numbered `002` | Hai file cùng số `002` | Error: number already used / Lỗi: trùng số |
| TC-P12 | `006-x.sql`, `006_x.draft.sql`, `6_x.sql`, `notes.sql` | Bốn tên sai quy tắc | Error: file name / Lỗi: tên file |
| TC-P13 | Changed, missing and misnamed files together | Vừa bị sửa, vừa thiếu, vừa sai tên | All three reported / Báo đủ ba lỗi |
| TC-P14 | The real `migrations/` folder | Thư mục `migrations/` thật | No error / Không lỗi |

## 4. Group C: running `migrate.js` / Chạy `migrate.js`

**Setup / Chuẩn bị:** a temporary PostgreSQL cluster and a copy of `apps/api/database`; set `DATABASE_URL` in every shell. Recipe and safety rules: [handoff](../../../../.claude/codex-handoff/handoffs/HANDOFF_CODEX_006_007.md), section 2. / Cụm PostgreSQL tạm và bản sao của `apps/api/database`; đặt `DATABASE_URL` trong mọi cửa sổ lệnh. Cách dựng và quy tắc an toàn: [bàn giao](../../../../.claude/codex-handoff/handoffs/HANDOFF_CODEX_006_007.md), mục 2.

| ID | Steps EN | Các bước VI | Expected / Mong đợi |
|---|---|---|---|
| TC-M01 | `--check` on an empty database | `--check` trên database trống | Every file pending; no ledger created / Mọi file chờ chạy; không tạo sổ |
| TC-M02 | Migrate, then again | Migrate hai lần | Applied, then only `SKIP`; exit 0 / Lần đầu chạy, lần sau bỏ qua |
| TC-M03 | Migrate, seed, `db:test` | Migrate, seed, `db:test` | All pass / Đạt hết |
| TC-M04 | Two runners at once on an empty database | Hai lệnh cùng lúc trên database trống | One applies, one skips; no duplicate ledger rows / Một lệnh chạy, một lệnh bỏ qua; sổ không trùng |
| TC-M05 | Convert applied files to CRLF, run | Đổi file đã chạy sang CRLF rồi chạy | Only `SKIP` / Chỉ `SKIP` |
| TC-M06 | Put a CRLF hash in the ledger, run | Đặt mã CRLF vào sổ rồi chạy | Accepted; ledger not rewritten / Được nhận; sổ không bị ghi lại |
| TC-M07 | Rename an applied file and add a new one | Đổi tên file đã chạy và thêm file mới | Error; the new file does not run; exit 1 / Báo lỗi; file mới không chạy |
| TC-M08 | `--check` with a pending file: by `node`, `npm run db:migrate -- --check`, `npm run db:migrate --check` | `--check` khi có file chờ, gõ theo ba cách | Reported, not applied, in all three / Chỉ báo, không chạy, cả ba cách |
| TC-M09 | `--chek` | Gõ sai `--chek` | Unknown option; nothing runs; exit 1 / Tùy chọn lạ; không chạy gì |
| TC-M10 | Good `006`, then `007` with a syntax error | `006` tốt, `007` sai cú pháp | `006` kept; `007` leaves nothing; exit 1 / Giữ `006`; `007` không để lại gì |
| TC-M11 | Another session keeps a table locked | Phiên khác giữ khóa bảng | Stops after 10 s; file rolled back / Dừng sau 10 giây; hoàn tác file |
| TC-M12 | Another session holds the runner lock | Phiên khác giữ khóa của script | Stops after 60 s; nothing runs / Dừng sau 60 giây; không chạy gì |
| TC-M13 | Run again after the lock is released | Chạy lại sau khi hết khóa | Continues normally / Chạy tiếp bình thường |
| TC-M14 | `--check`, then migrate with `006` and `007` pending | `--check`, rồi migrate khi `006`, `007` đang chờ | 2 pending, then 33 tables / 2 file chờ, rồi đủ 33 bảng |
| TC-M15 | Server not reachable | Không kết nối được máy chủ | `ECONNREFUSED`; exit 1 |

## 5. Group D: install, upgrade, privileges / Cài mới, nâng cấp, phân quyền

Same setup as group C. / Chuẩn bị như nhóm C.

| ID | Steps EN | Các bước VI | Expected / Mong đợi |
|---|---|---|---|
| TC-U01 | New database: `000`–`007`, seed twice, `db:test` | Database mới: `000`–`007`, seed hai lần, `db:test` | 29 pass; 37 permissions, 131 mappings (2026-12-04; 38 and 137 since T5-19b; 39 and 141 since T6-1) / 29 đạt; 37 quyền, 131 ánh xạ (2026-12-04; 38 và 137 từ T5-19b; 39 và 141 từ T6-1) |
| TC-U02 | `000`–`005`, old seed, sample data; then `006`, `007`, new seed | `000`–`005`, seed cũ, dữ liệu mẫu; rồi `006`, `007`, seed mới | Old rows unchanged; schema and permissions equal TC-U01; `db:test` passes / Dữ liệu cũ giữ nguyên; schema và quyền giống TC-U01; `db:test` đạt |
| TC-U03 | Seed when only `000`–`005` are applied | Seed khi mới có `000`–`005` | Refused / Bị từ chối |
| TC-U04 | A suspended organization exists, run `006` | Đã có tổ chức bị tạm ngưng, chạy `006` | Stops; still 27 tables / Dừng; vẫn 27 bảng |
| TC-U05 | A plan exists, run `007` | Đã có gói, chạy `007` | Stops; `006` kept, 30 tables / Dừng; giữ `006`, 30 bảng |
| TC-U06 | An application is `rejected` in stage New, run `007` | Có hồ sơ `rejected` ở stage New, chạy `007` | Stops; `006` kept, 30 tables / Dừng; giữ `006`, 30 bảng |
| TC-U07 | Two sessions insert the first grace with `ON CONFLICT DO NOTHING` | Hai phiên cùng ghi ân hạn lần đầu | One row / Một dòng |
| TC-U08 | Apply the README grants; as `recruitflow_app`: read ranks, use the invoice sequence, update a grant; then delete a grant, change a grace, change a rank, read the ledger | Cấp quyền theo README; dùng `recruitflow_app` để đọc thứ bậc, lấy số hóa đơn, sửa grant; rồi xóa grant, sửa ân hạn, sửa thứ bậc, đọc sổ | First three allowed, last four denied / Ba thao tác đầu được phép, bốn thao tác sau bị từ chối |

## 6. Coverage check / Kiểm tra độ phủ

**EN:** On 2026-12-04, each of the 56 rules added or changed by `006` and `007` was removed in turn from a copy of the database, and group A was run again. The behavior tests noticed **25**. Of the other 31, 29 are noticed only because TC-D01 counts foreign keys and CHECK constraints; a wrong condition would pass. `uq_subscription_changes_invoice` and `uq_user_tokens_hash` are noticed by **no test**. Rules of `000`–`005` were not measured.

**VI:** Ngày 2026-12-04, lần lượt bỏ từng quy tắc trong 56 quy tắc mà `006`, `007` thêm hoặc đổi trên bản sao của database, rồi chạy lại nhóm A. Test hành vi phát hiện **25**. Trong 31 quy tắc còn lại, 29 chỉ bị phát hiện do TC-D01 đếm số khóa ngoại và CHECK; nếu điều kiện viết sai thì vẫn đạt. `uq_subscription_changes_invoice` và `uq_user_tokens_hash` **không test nào** phát hiện. Chưa đo các quy tắc của `000`–`005`.

## 7. Group E: missing cases / Các case còn thiếu

**Not planned.** On 2026-12-04, after the Codex report, the Project Owner decided that no more database tests are needed for V1. The list is kept as a record of known gaps. / **Không làm.** Ngày 2026-12-04, sau báo cáo của Codex, Project Owner quyết định V1 không cần thêm test database. Danh sách được giữ để ghi nhận các khoảng trống đã biết.

### Rules without a behavior test / Quy tắc chưa có test hành vi

| ID | Case EN | Tình huống VI | Expected / Mong đợi | Rules / Số quy tắc |
|---|---|---|---|---:|
| TC-N01 | Grant revoked before it was given; revoker without revocation time | Thu hồi trước lúc cấp; có người thu hồi nhưng không có giờ | `23514` `ck_billing_access_revoked`, `_revoker` | 2 |
| TC-N02 | Suspension lifted before it began; unknown reason; unknown organization | Gỡ trước lúc bắt đầu; lý do lạ; tổ chức không tồn tại | `23514` `ck_org_suspensions_lifted`, `_reason`; `23503` `fk_org_suspensions_org` | 3 |
| TC-N03 | Grace that ends before it starts; subscription of another organization | Ân hạn kết thúc trước khi bắt đầu; subscription của tổ chức khác | `23514` `ck_overdue_extensions_period`; `23503` `fk_overdue_extensions_subscription` | 2 |
| TC-N04 | Invoice with only a start, or with a reversed period; unknown purpose | Hóa đơn chỉ có đầu kỳ, hoặc kỳ bị ngược; mục đích lạ | `23514` `ck_invoices_period`, `ck_invoices_purpose` | 2 |
| TC-N05 | Plan with a negative rank | Gói có thứ bậc âm | `23514` `ck_plans_tier_rank` | 1 |
| TC-N06 | Plan change with an unknown type or status; resolved without a time; cancellation with an invoice | Đổi gói có loại hoặc status lạ; đã xong nhưng không có giờ; hủy gói có hóa đơn | `23514` `ck_subscription_changes_type`, `_status`, `_resolved`, `_cancel_invoice` | 4 |
| TC-N07 | Plan change with a subscription, invoice or requester of another organization; unknown plans | Đổi gói có subscription, hóa đơn hoặc người yêu cầu thuộc tổ chức khác; gói không tồn tại | `23503` `fk_subscription_changes_subscription`, `_invoice`, `_requester`, `_from_plan`, `_target_plan` | 5 |
| TC-N08 | One invoice used by an applied change and a new one | Một hóa đơn dùng cho thay đổi đã áp dụng và thay đổi mới | `23505` `uq_subscription_changes_invoice` | 1 |
| TC-N09 | Subscription with an unknown status | Subscription có status lạ | `23514` `ck_subscriptions_status` | 1 |
| TC-N10 | Two links with one token; token not 32 bytes; expired before created; both used and revoked; unknown user | Hai link cùng token; token không đủ 32 byte; hết hạn trước lúc tạo; vừa dùng vừa thu hồi; user không tồn tại | `23505` `uq_user_tokens_hash`; `23514` `ck_user_tokens_hash`, `_expiry`, `_resolved`; `23503` `fk_user_tokens_user` | 5 |
| TC-N11 | Role with rank 0; unknown role; memberships, invitations and permissions refer to the role table | Role bậc 0; role lạ; thành viên, lời mời, quyền tham chiếu bảng role | `23514` `ck_organization_roles_rank`, `_role`; catalog shows `fk_memberships_role`, `fk_invitations_role`, `fk_role_permissions_role` / có trong catalog | 5 |

### Known failures of the scripts / Lỗi đã biết của script

Found on 2026-12-04, not fixed. / Phát hiện ngày 2026-12-04, chưa sửa.

| ID | Case EN | Tình huống VI | Now / Hiện tại | Expected after a fix / Mong đợi sau khi sửa |
|---|---|---|---|---|
| TC-N12 | A migration file contains its own `COMMIT` and then fails | File migration tự chứa `COMMIT` rồi lỗi | Reports "rolled back" but the table stays / Báo "rolled back" nhưng bảng vẫn còn | Refused before anything runs / Từ chối trước khi chạy |
| TC-N13 | The connection is lost during a migration | Mất kết nối khi đang migrate | Data is safe, but the script crashes with a stack trace / Dữ liệu an toàn nhưng script văng lỗi thô | Clear message; exit 1 / Thông báo rõ; exit 1 |
| TC-N14 | `--check` when `DATABASE_URL` already has `options` | `--check` khi `DATABASE_URL` có sẵn `options` | Writes nothing, but the read-only protection is off / Không ghi gì, nhưng lớp chỉ đọc bị tắt | Read-only in every case / Luôn chỉ đọc |
| TC-N15 | Seed while another runner holds the lock | Seed khi lệnh khác giữ khóa | Waits without limit / Chờ không giới hạn | Stops after 60 s / Dừng sau 60 giây |

## 8. Not covered at all / Chưa có kế hoạch test

**EN:** other cases with two sessions at once, large data, PostgreSQL 15–17, `.gitattributes` with git, backup and restore. Rules that the backend must keep (for example, only the Org Owner grants billing) need API tests, because no API exists yet.

**VI:** các trường hợp khác có hai phiên cùng lúc, dữ liệu lớn, PostgreSQL 15–17, `.gitattributes` với git, sao lưu và khôi phục. Quy tắc do backend đảm bảo (ví dụ chỉ Org Owner được cấp billing) cần test API, hiện chưa có API.
