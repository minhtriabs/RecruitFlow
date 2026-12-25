# Schema Proposal 006 — Organization access controls / Đề xuất schema 006 — Kiểm soát truy cập của tổ chức

> Status / Trạng thái: `DESIGN APPROVED` (Project Owner, 2026-12-04) · Implementation: `IMPLEMENTED`, not run on the Owner's databases · Verification: `PENDING`
>
> Prepared with S02 on 2026-12-03; merged into `migrations/` on 2026-12-04. / Soạn bằng S02 ngày 2026-12-03; đưa vào `migrations/` ngày 2026-12-04.

SQL: [006_organization_access_controls.sql](../migrations/006_organization_access_controls.sql)

## 1. What changes / Thay đổi gì

| # | Need | Nhu cầu | Change / Thay đổi |
|---|---|---|---|
| 1 | The Org Owner lets chosen Org Admins manage billing | Org Owner cho phép từng Org Admin quản lý billing | Table `billing_access_grants`; default Admin billing permissions removed / bỏ quyền billing mặc định của Admin |
| 2 | The Org Owner sees why the organization is suspended | Org Owner thấy lý do tổ chức bị tạm ngưng | Table `organization_suspensions` |
| 3 | The first time an organization is overdue, it gets 3 days of grace; later, access stops when the period ends | Quá hạn lần đầu được ân hạn 3 ngày; các lần sau ngừng sử dụng ngay khi hết kỳ | Table `overdue_extensions` |
| 4 | Every interview participant can give feedback; Owner and Admin manage the pipeline | Mọi người tham gia phỏng vấn được đánh giá; Owner và Admin quản lý pipeline | Seed only, no schema change / Chỉ sửa seed |

Not included: scheduled plan changes, plan ranking, Platform Admin identity, data retention. / Không gồm: lịch đổi gói, thứ bậc gói, danh tính Platform Admin, thời hạn lưu dữ liệu.

## 2. Evidence / Căn cứ

| Item / Nội dung | Classification | Source / Nguồn |
|---|---|---|
| Billing access by switch, feedback for participants, `pipeline.manage` | `APPROVED BASELINE` | Owner decisions D2–D8, 2026-12-03 |
| Owner sees the suspension reason and support contact | `APPROVED BASELINE` | Owner answer, 2026-12-03 |
| 3-day grace period, first overdue only. Replaces the 7 days in `TABLE_CATALOG.md` / Ân hạn 3 ngày, chỉ lần đầu. Thay cho 7 ngày trong `TABLE_CATALOG.md` | `APPROVED BASELINE` | Owner decision, 2026-12-04 |
| `organizations.status` allows `suspended` but has no reason; the seed gives every Admin billing management | `FACT` | Migration `001`, seed `001` |
| The SQL needs no change: the backend sets the dates / SQL không phải sửa: backend tính ngày | `FACT` | Draft SQL 006 |
| Existing databases contain no suspended organization | `ASSUMPTION` | Migration stops if this is false / Migration tự dừng nếu sai |

## 3. Rules that must hold / Quy tắc phải luôn đúng

| ID | Rule EN | Quy tắc VI | Enforced by / Đảm bảo bởi | Limit / Giới hạn |
|---|---|---|---|---|
| R1 | A member has at most one active billing grant | Mỗi thành viên có tối đa một grant còn hiệu lực | `uq_billing_access_active` | |
| R2 | Member, granter and revoker belong to the same organization | Người nhận, người cấp, người thu hồi cùng tổ chức | Composite foreign keys / FK ghép | |
| R3 | Only the Org Owner grants, and only to an active Org Admin | Chỉ Org Owner cấp, chỉ cho Org Admin đang hoạt động | Backend, in one transaction | The DB cannot check another table's role with a simple constraint / DB không kiểm tra role ở bảng khác bằng constraint đơn giản |
| R4 | Losing `admin` or `active` ends the grant | Mất `admin` hoặc `active` thì hết grant | Backend, same transaction | The permission check also requires an active `admin` / Khi tính quyền cũng yêu cầu `admin` đang hoạt động |
| R5 | An organization has at most one open suspension, always with a message | Tối đa một lần tạm ngưng đang mở, luôn có nội dung | `uq_org_suspensions_active`, `ck_org_suspensions_message` | |
| R6 | `status = 'suspended'` exactly when an open suspension exists | `status = 'suspended'` khi và chỉ khi có lần tạm ngưng đang mở | Same transaction, plus a check query | Not enforced by the DB / DB không tự đảm bảo |
| R7 | The 3-day grace is used once per organization | Mỗi tổ chức chỉ được ân hạn 3 ngày một lần | `uq_overdue_extensions_org` | The length is set by the backend / Số ngày do backend quy định |

## 4. Main design choices / Lựa chọn thiết kế chính

| Choice | Chosen / Chọn | Alternative / Phương án khác | Why / Lý do |
|---|---|---|---|
| Billing grant | One row per switch; the backend maps it to `subscription.manage` and `payment.manage` / Một dòng cho một công tắc | `membership_permission_grants`, one row per permission (V1 requirements draft, section 3.1) / một dòng cho mỗi quyền | The Owner approved one switch. Two rows could leave only half of it on. A general table is useful only if other permissions are delegated later. / Owner đã duyệt một công tắc. Hai dòng có thể làm công tắc chỉ bật một nửa. |
| Suspension reason | Separate history table / Bảng lịch sử riêng | Columns on `organizations` / Thêm cột | Keeps earlier suspensions / Giữ được các lần tạm ngưng trước |
| Overdue | Stays in `subscriptions`; does not set `organizations.status` / Giữ ở `subscriptions` | Suspend the organization when overdue / Tạm ngưng tổ chức khi quá hạn | One source of truth: paying must not lift a suspension for a violation / Trả tiền không được gỡ tạm ngưng do vi phạm |
| Extension | Table with one row per organization / Bảng, mỗi tổ chức một dòng | Column on `subscriptions` | A new subscription would otherwise allow a second "first time" / Nếu không, đăng ký mới sẽ được "lần đầu" lần nữa |
| Support contact | Backend configuration / Cấu hình backend | Column per suspension | The same for every organization / Giống nhau cho mọi tổ chức |

## 5. Operations / Thao tác

| Operation | Transaction (EN) | Transaction (VI) | Race / Tranh chấp |
|---|---|---|---|
| Turn billing on | Lock the Owner and target memberships in ID order; recheck roles and status; insert grant; audit | Khóa membership của Owner và người nhận theo thứ tự ID; kiểm tra lại role, status; thêm grant; audit | Two clicks: the second hits R1 and returns the current state / Bấm hai lần: lần sau trả trạng thái hiện tại |
| Turn billing off, demote, suspend or remove a member | Lock memberships in the same order; change the member if needed; set `revoked_at`; audit | Khóa theo cùng thứ tự; đổi thành viên nếu cần; ghi `revoked_at`; audit | The shared lock prevents a grant being added during demotion / Khóa chung ngăn việc cấp quyền giữa lúc hạ role |
| Suspend or lift | Lock the organization; change `status`; insert or close the suspension; audit | Khóa tổ chức; đổi `status`; thêm hoặc đóng lần tạm ngưng; audit | R5 blocks a second open suspension / R5 chặn lần thứ hai |
| Give the first extension | Lock the subscription; recheck that it is unpaid; `INSERT ... ON CONFLICT (organization_id) DO NOTHING`; audit if inserted | Khóa subscription; kiểm tra lại chưa trả; thêm nếu chưa có; audit nếu đã thêm | Payment uses the same lock, so a paid subscription gets no extension / Thanh toán dùng cùng khóa nên đã trả thì không bị ghi extension |

**EN:** `starts_at` is the stored deadline, not the time the code runs, so a late job does not give extra days. During the extension the subscription stays in `grace`; no new status is needed.

**VI:** `starts_at` là hạn đã lưu, không phải lúc code chạy, nên tác vụ chạy trễ không làm tăng số ngày. Trong thời gian thêm, subscription vẫn ở `grace`; không cần trạng thái mới.

## 6. What the Owner sees / Owner thấy gì

Example wording; final text is an Owner decision. / Nội dung ví dụ; câu chữ cuối cùng do Owner chốt.

| Case | EN (UI language in V1 / ngôn ngữ UI ở V1) | VI |
|---|---|---|
| Violation / Vi phạm | {Organization} is suspended because it violated the acceptable use policy: {owner_message}. Contact {support} for help. | {Tổ chức} bị tạm ngưng sử dụng do vi phạm chính sách sử dụng: {owner_message}. Liên hệ {support} để được hỗ trợ. |
| First overdue / Quá hạn lần đầu | Your plan has expired. You can keep using RecruitFlow until {ends_at}. Renew to avoid interruption. | Gói của bạn đã hết hạn. Bạn được sử dụng thêm đến {ends_at}. Hãy gia hạn để không bị gián đoạn. |
| Grace used or over / Đã dùng hoặc hết ân hạn | Your plan has expired and access is paused. Renew to continue. | Gói của bạn đã hết hạn và quyền sử dụng đang tạm ngưng. Hãy gia hạn để tiếp tục. |

**EN:** The overdue text does not say data will be lost, because no deletion policy exists and V1 does not delete business data (P-02). Members other than the Owner see only that the organization is unavailable.

**VI:** Nội dung quá hạn chưa ghi "mất dữ liệu" vì chưa có chính sách xóa và V1 không xóa dữ liệu nghiệp vụ (P-02). Thành viên khác chỉ thấy tổ chức tạm thời không dùng được.

## 7. Seed and code changes in the same task / Seed và code phải sửa cùng task

| File | Change / Thay đổi |
|---|---|
| `seeds/001_permissions_and_role_permissions.sql` | Remove `('admin','subscription.manage')` and `('admin','payment.manage')`. Add permission `pipeline.manage` for `owner`, `admin`. Add `interview_feedback.create`, `.update_draft`, `.submit` for `recruiter`, `hiring_manager`, `viewer`. Change the description of `interview_feedback.create` to "active interview participant". / Bỏ hai quyền của admin, thêm các quyền đã duyệt, sửa mô tả |
| `scripts/seed.js` | Require migrations `000`–`006` / Yêu cầu đủ `000`–`006` |
| `tests/database.integration.test.js` | Tables 27 → 30, foreign keys 44 → 49, CHECK 102 → 109, migrations 6 → 7; triggers stay 4. Add the tests in section 9. / Cập nhật số đếm và thêm test |
| `specification/` | Add the new tables and the grant exception in a reviewed update. The text "permissions come only from the role" is no longer complete. / Bổ sung bảng mới và ngoại lệ grant |

Expected seed totals after the change / Tổng seed sau khi sửa: 37 permissions, 131 role mappings (122 − 2 + 2 + 9).

## 8. Rollout / Triển khai

1. Back up the target database. / Sao lưu database đích.
2. Merge the SQL as `migrations/006_organization_access_controls.sql` with the seed, script and test changes. / Đưa SQL vào `migrations/` cùng các thay đổi seed, script, test.
3. Run `db:migrate`, then `db:seed`. On a new database the `DELETE` finds nothing, which is expected. / Trên database mới, lệnh `DELETE` không có gì để xóa, đúng như dự kiến.
4. As the migration role, give the runtime role `SELECT, INSERT, UPDATE` on the first two tables and `SELECT, INSERT` on `overdue_extensions`; no `DELETE`. / Cấp quyền cho role runtime, không cấp `DELETE`.
5. Check R6: no organization has `status = 'suspended'` without an open suspension, or the reverse. / Kiểm tra R6 hai chiều.

**EN:** Creating the new tables briefly locks the referenced tables against writes; there is no data copy. Until the API exists, nobody is affected. Once applied, corrections need a new migration. **VI:** Tạo bảng mới khóa ghi ngắn trên các bảng được tham chiếu, không chép dữ liệu. Chưa có API nên chưa ảnh hưởng ai. Đã chạy rồi thì muốn sửa phải thêm migration mới.

**Indexes / Index:** only those needed for uniqueness. More are added when real queries show a need. / Chỉ tạo index cho tính duy nhất; thêm khi truy vấn thực tế cần.

## 9. Verification plan / Kế hoạch kiểm tra

To be refined by Codex (S05) and run only after approval, on a disposable `*_test` database. / Codex (S05) hoàn thiện và chỉ chạy sau khi duyệt, trên database tạm.

| ID | Scenario EN | Tình huống VI | Expected / Kết quả |
|---|---|---|---|
| T1 | Migrate and seed a new database; seed again | Migrate và seed database mới; seed lại | Admin has neither billing management permission; totals match section 7 |
| T2 | Upgrade a database with `000`–`005` and the old seed | Nâng cấp database đã có `000`–`005` và seed cũ | Same as T1 / Như T1 |
| T3 | Grant with a member, granter or revoker from another organization | Grant có người thuộc tổ chức khác | `23503` |
| T4 | Second active grant; grant again after revocation | Grant thứ hai còn hiệu lực; cấp lại sau thu hồi | `23505`; then success / sau đó thành công |
| T5 | Second open suspension; empty message | Tạm ngưng thứ hai đang mở; nội dung trống | `23505`; `23514` |
| T6 | Two sessions add the first extension at once | Hai phiên cùng thêm extension | One row / Một dòng |
| T7 | Extension for a second subscription of the same organization | Extension cho subscription khác của cùng tổ chức | `23505` |
| T8 | Run the migration when a suspended organization exists | Chạy migration khi đã có tổ chức bị tạm ngưng | Stops; nothing changes / Dừng, không đổi gì |

## 10. Open decisions / Quyết định còn mở

| ID | Question EN | Câu hỏi VI | Recommendation / Khuyến nghị | Blocks this SQL? / Chặn SQL này? |
|---|---|---|---|---|
| P-01 | **Decided 2026-12-04:** the 3 days replace the 7-day grace period: 3 days the first time, 0 later | **Đã chốt 2026-12-04:** 3 ngày thay cho 7 ngày ân hạn: lần đầu 3 ngày, các lần sau 0 | — | No / Không |
| P-02 | Is data ever deleted after expiry, and when? | Hết hạn bao lâu thì xóa dữ liệu, hay không xóa? | Do not delete automatically in V1; set a policy with legal advice before launch / V1 không tự xóa; chốt chính sách có tư vấn pháp lý trước khi ra mắt | No / Không |
| P-03 | While suspended for a violation, can members still view data? | Khi bị tạm ngưng do vi phạm, thành viên còn xem được dữ liệu không? | No; the Owner sees only the notice and support contact / Không; Owner chỉ thấy thông báo và liên hệ hỗ trợ | No / Không |

## 11. Approval / Phê duyệt

| Item / Nội dung | Decision / Quyết định | By / Người duyệt | Date / Ngày |
|---|---|---|---|
| Design / Thiết kế | **Approved / Đã duyệt** | Project Owner | 2026-12-04 |
| Merge the SQL into `migrations/` / Đưa SQL vào `migrations/` | **Approved / Đã duyệt** | Project Owner | 2026-12-04 |
| Seed, script and test changes (section 7) / Thay đổi seed, script, test (mục 7) | **Approved / Đã duyệt** | Project Owner | 2026-12-04 |
