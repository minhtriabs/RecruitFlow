# Final V1 Database Design / Thiết kế database V1 cuối cùng

> `artifact_status: APPROVED DESIGN` (Project Owner, 2026-12-04) · Implementation: `IMPLEMENTED`, not run on the Owner's databases · Verification: `PENDING`
>
> Prepared with S02. `006` and `007` are in `migrations/` since 2026-12-04. / Soạn bằng S02. `006`, `007` nằm trong `migrations/` từ 2026-12-04.

## 1. Result / Kết quả

| Layer / Lớp | Content EN | Nội dung VI | Status / Trạng thái |
|---|---|---|---|
| `000`–`005` | 27 tables, unchanged | 27 bảng, giữ nguyên | Applied locally / Đã chạy local |
| [006](006_schema_proposal.md) | 3 tables: billing grants, suspension reasons, first overdue grace. The document records the 3-day decision | 3 bảng: quyền billing, lý do tạm ngưng, ân hạn lần đầu. Tài liệu ghi quyết định 3 ngày | In `migrations/`, not run on the Owner's databases / Đã vào `migrations/`, chưa chạy trên database của Owner |
| [007](../migrations/007_billing_changes_and_integrity.sql) | 3 tables, plus changes to 10 existing tables | 3 bảng và thay đổi ở 10 bảng có sẵn | In `migrations/`, not run on the Owner's databases / Đã vào `migrations/`, chưa chạy trên database của Owner |
| [Deferred / Dời lại](deferred_trial_claims.draft.sql) | 1 table against repeated trials; not in the target below | 1 bảng chống dùng thử nhiều lần; không tính trong schema đích bên dưới | Later phase / Giai đoạn sau |

Target / Đích: **33 tables, 58 foreign keys, 130 CHECK constraints, 4 triggers** (now / hiện tại: 27, 44, 102, 4).

## 2. Owner decisions and their effect / Quyết định của Owner và ảnh hưởng

| Decision, 2026-12-04 | Quyết định | Database effect / Ảnh hưởng tới DB |
|---|---|---|
| Q-01: a Recruiter sees the whole organization | Recruiter xem toàn tổ chức | None; backend scope rule / Không; quy tắc ở backend |
| Q-08: no data access while suspended or terminated | Không truy cập dữ liệu khi bị tạm ngưng hoặc chấm dứt | None beyond 006 / Không thêm ngoài 006 |
| Q-10: only the Org Owner appoints or invites an Org Admin | Chỉ Org Owner bổ nhiệm hoặc mời Org Admin | None; backend checks the inviter's role / Không; backend kiểm tra role người mời |
| Q-02: no verification needed to invite others | Không cần xác minh khi mời người khác | No email verification table; `users.email_verified_at` stays and may be empty / Không thêm bảng xác minh; cột này giữ lại, được để trống |
| Q-02: password at least 6 characters | Mật khẩu tối thiểu 6 ký tự | None; the DB stores only a hash / Không; DB chỉ lưu hash |
| Q-12: 3 days of grace the first time, none later (replaces 7 days) | Ân hạn 3 ngày lần đầu, các lần sau không có (thay cho 7 ngày) | Uses `overdue_extensions` (006) as it is / Dùng nguyên `overdue_extensions` (006) |
| Rank for plans and for organization roles | Thứ bậc cho gói và cho role trong tổ chức | F4 (already there / đã có), F8 (new / mới) |
| Q-06: 14-day free trial, then paid. Rules against repeated trials come in a later phase | Dùng thử 14 ngày rồi trả phí. Chống dùng thử nhiều lần làm ở giai đoạn sau | F9 |
| The trial uses the lowest plan; a trial status is needed | Dùng thử theo gói thấp nhất; cần có trạng thái dùng thử | Status `trialing` (F9); the plan is chosen by `tier_rank` (F4) / Status `trialing` (F9); chọn gói theo `tier_rank` (F4) |

## 3. Changes in 007 / Thay đổi trong 007

| ID | Change EN | Thay đổi VI | Why / Lý do | Closes / Giải quyết |
|---|---|---|---|---|
| F1 | An application's status must equal its stage type (foreign key). One `hired`, `rejected`, `withdrawn` stage each; these and the default stage cannot be disabled | Status của hồ sơ phải khớp loại stage (khóa ngoại). Mỗi loại `hired`, `rejected`, `withdrawn` một stage; các stage này và stage mặc định không tắt được | Today the DB accepts a "rejected" application in the "Offer" stage. The locked-stage rule (pipeline option B) gets a DB guard / Hiện DB chấp nhận hồ sơ "rejected" nằm ở stage "Offer" | Baseline app-level rule / Quy tắc trước đây chỉ ở app |
| F2 | `candidates.version` | `candidates.version` | Two people editing long notes could silently overwrite each other / Hai người sửa ghi chú có thể ghi đè nhau mà không biết | Part of G-07 / Một phần G-07 |
| F3 | Drop index `idx_job_assignments_job_active` | Bỏ index này | Exact duplicate of `uq_job_assignments_active` / Trùng hoàn toàn index duy nhất đã có | — |
| F4 | `plans.tier_rank` | `plans.tier_rank` | Tells upgrade from downgrade without using price / Phân biệt nâng và hạ gói không dựa vào giá | G-03 |
| F5 | `invoices`: `purpose`, `period_start`, `period_end`, `credit_amount`; at most one unpaid invoice per subscription; number sequence | `invoices`: mục đích, kỳ, khấu trừ; tối đa một hóa đơn chưa trả mỗi subscription; sequence cấp số | Payment must know what it pays for; two open invoices could both be paid. Credit supports any answer to Q-07 / Thanh toán phải biết trả cho việc gì; hai hóa đơn mở có thể bị trả cả hai | Q-07 storage / phần lưu trữ |
| F6 | Table `subscription_changes` | Bảng `subscription_changes` | Stores an upgrade waiting for payment and a downgrade or cancellation waiting for the end of the period (D10) / Lưu nâng gói chờ trả tiền, hạ hoặc hủy gói chờ hết kỳ | G-02 |
| F7 | Table `user_tokens` (password reset, email verification) | Bảng `user_tokens` (đặt lại mật khẩu, xác minh email) | Without reset, an Org Owner who forgets the password cannot recover the organization, and nobody can take back an email address somebody else registered. The deferred trial rules need email verification / Không có đặt lại mật khẩu thì Org Owner quên mật khẩu sẽ mất quyền vào tổ chức, và không ai lấy lại được email bị người khác đăng ký trước. Quy tắc chống dùng thử nhiều lần (dời lại) cần xác minh email | G-04 |
| F8 | Table `organization_roles` with `rank`: Owner 30, Admin 20, the other four 10. Roles in memberships, invitations and permissions reference it | Bảng `organization_roles` có `rank`: Owner 30, Admin 20, bốn role còn lại 10. Role ở thành viên, lời mời, quyền tham chiếu tới bảng này | One rule covers who manages whom, including Q-10 / Một quy tắc chung cho việc ai quản lý ai, gồm cả Q-10 | Owner proposal, 2026-12-04 / Đề xuất của Owner |
| F9 | Subscription status `trialing`, with a required end date | Status `trialing`, bắt buộc có ngày kết thúc | Separates a trial from a paid plan / Tách dùng thử khỏi gói trả phí | Q-06 (trial / dùng thử) |

Considered and not added / Đã xem xét, không thêm:

| Item / Nội dung | Reason EN | Lý do VI |
|---|---|---|
| `version` on organizations, memberships, pipeline stages | Short edits by few people; last write wins | Sửa ngắn, ít người sửa; chấp nhận lần ghi sau thắng |
| Session table for `connect-pg-simple` | `user_sessions` already covers it (G-05) | `user_sessions` đã đủ |
| Platform Admin tables, public application form | Outside V1 (G-08, G-09) | Ngoài V1 |
| Rate-limit table | One API process can count in memory in V1; counters reset on restart | V1 chạy một process, đếm trong bộ nhớ; khởi động lại thì mất số đếm |
| Text-search indexes | No measured query yet | Chưa có truy vấn thực tế để đo |

## 4. Final table list / Danh sách bảng cuối cùng

Picture / Hình: [DATABASE_OVERVIEW.png](DATABASE_OVERVIEW.png) · CHECK rules / Các CHECK: [CHECK_CONSTRAINTS.md](CHECK_CONSTRAINTS.md)

| Domain | Tables / Bảng | Count |
|---|---|---:|
| Identity & Organization | `users`, `user_sessions`, `organizations`, `organization_memberships`*, `invitations`*, **`organization_suspensions`** (006), **`user_tokens`** (007) | 7 |
| Authorization | `permissions`, `role_permissions`*, **`billing_access_grants`** (006), **`organization_roles`** (007) | 4 |
| Recruitment | `pipeline_stages`*, `jobs`, `job_assignments`*, `candidates`*, `candidate_files`, `applications`*, `application_stage_history` | 7 |
| Interview | `interviews`, `interview_participants`, `interview_feedback` | 3 |
| Subscription & Payment | `plans`*, `plan_entitlements`, `subscriptions`*, `subscription_entitlements`, `invoices`*, `invoice_items`, `payment_attempts`, `payment_provider_events`, `idempotency_records`, **`overdue_extensions`** (006), **`subscription_changes`** (007) | 11 |
| Audit | `audit_logs` | 1 |
| **Total / Tổng** | | **33** |

\* changed by 007 / được 007 thay đổi

## 5. How billing uses the new structure / Billing dùng cấu trúc mới thế nào

Every row below is one transaction that first locks the subscription. / Mỗi dòng là một transaction, khóa subscription trước tiên.

| Event / Sự kiện | EN | VI |
|---|---|---|
| Upgrade requested / Yêu cầu nâng gói | Cancel any pending change and void its unpaid invoice; create an `upgrade` invoice, then a pending `upgrade` pointing to it | Hủy thay đổi đang chờ và void hóa đơn chưa trả; tạo hóa đơn `upgrade`, rồi tạo `upgrade` đang chờ trỏ tới hóa đơn đó |
| Upgrade paid / Đã trả tiền nâng gói | Attempt, invoice, subscription plan and period, entitlement snapshot, change `applied`, audit | Cập nhật lần thanh toán, hóa đơn, gói và kỳ, quyền lợi, change `applied`, audit |
| Downgrade or interval change / Hạ gói hoặc đổi chu kỳ | Pending change with `effective_at` = current period end. The renewal invoice uses the target plan's price | Tạo thay đổi chờ với `effective_at` = cuối kỳ. Hóa đơn gia hạn tính theo giá gói mới |
| Cancellation / Hủy gói | Pending change; void the unpaid renewal invoice | Tạo thay đổi chờ; void hóa đơn gia hạn chưa trả |
| `effective_at` reached / Đến hạn | A job applies the change. Until it runs, the API evaluates the change by time | Tác vụ nền áp dụng. Trước đó API tự tính theo thời gian |
| Trial started / Bắt đầu dùng thử | Insert a `trialing` subscription for 14 days on the **lowest plan on sale**: active plan with the smallest `tier_rank`, monthly version. Copy its entitlements; no invoice. Only for an organization that never had a subscription. Without an active plan, no trial can start | Tạo subscription `trialing` 14 ngày theo **gói thấp nhất đang bán**: gói đang hoạt động có `tier_rank` nhỏ nhất, bản tháng. Chụp lại quyền lợi của gói; không tạo hóa đơn. Chỉ dành cho tổ chức chưa từng có subscription. Chưa có gói đang bán thì chưa dùng thử được |
| Bought during or after the trial / Mua trong hoặc sau dùng thử | `initial` invoice on the **same** subscription, which keeps its status until paid. Then `active` with the bought plan; unused trial days are added to the first paid period (proposal) | Hóa đơn `initial` trên **cùng** subscription; giữ nguyên status đến khi trả tiền. Sau đó `active` với gói đã mua; số ngày dùng thử còn lại được cộng vào kỳ trả phí đầu tiên (đề xuất) |
| Trial over, not paid / Hết dùng thử, chưa trả | `expired` at once, without the 3-day grace; data is kept | `expired` ngay, không có 3 ngày ân hạn; dữ liệu giữ nguyên |
| First overdue / Quá hạn lần đầu | Status `grace`; insert `overdue_extensions` from the period end to 3 days later; `grace_ends_at` has the same end | Status `grace`; thêm `overdue_extensions` từ cuối kỳ đến 3 ngày sau; `grace_ends_at` cùng thời điểm kết thúc |
| Grace over, or overdue again / Hết ân hạn, hoặc quá hạn lần sau | Status `expired`: access is paused, data is kept. `organizations.status` does not change, so paying never lifts a suspension for a violation | Status `expired`: tạm ngưng sử dụng, dữ liệu giữ nguyên. Không đổi `organizations.status`, nên trả tiền không gỡ được tạm ngưng do vi phạm |
| Renewal paid after expiry / Gia hạn sau khi đã hết hạn | The same subscription becomes `active`; the new period starts at payment (proposal). Within the grace it starts at the old period end | Subscription đó trở lại `active`; kỳ mới tính từ lúc trả tiền (đề xuất). Nếu còn ân hạn thì tính từ cuối kỳ cũ |

Rules the DB cannot check / Quy tắc DB không tự kiểm tra:

- Payment for an invoice that is no longer unpaid is recorded and flagged; it never changes the subscription. / Tiền đến cho hóa đơn không còn chờ trả thì ghi nhận và đánh dấu xử lý thủ công, không đổi subscription.
- `upgrade` means a higher `tier_rank`, `downgrade` a lower one, `interval_change` an equal one. / Phân loại theo `tier_rank` cao hơn, thấp hơn hoặc bằng.
- The change's invoice belongs to the same subscription. / Hóa đơn của thay đổi phải thuộc cùng subscription.
- If the renewal for a pending change is already paid, reject a new change with `INVALID_STATE`; V1 has no refund flow. / Nếu đã trả trước kỳ sau cho thay đổi đang chờ thì từ chối thay đổi mới; V1 chưa có hoàn tiền.
- An upgrade invoice gets a `due_at` no later than the period end, because its credit loses value over time. Past it, the backend voids the invoice and cancels the change. / Hóa đơn nâng gói có `due_at` không muộn hơn cuối kỳ vì khoản khấu trừ giảm dần; quá hạn thì backend void và hủy thay đổi.
- An invoice with total 0 is settled by the backend, not sent to a provider. / Hóa đơn tổng bằng 0 do backend tất toán, không gửi cổng thanh toán.

## 6. Other rules fixed by this design / Quy tắc khác được chốt cùng thiết kế

| Topic / Chủ đề | EN | VI |
|---|---|---|
| Participant role change or re-adding / Đổi vai trò, thêm lại người phỏng vấn | Update or reopen the **same** `interview_participants` row. A new row would detach the person's draft and allow a second feedback. This replaces the IN-05 rule "revoke and add" | Sửa hoặc mở lại **cùng** dòng. Dòng mới sẽ làm mất liên kết bản nháp và cho phép đánh giá lần hai. Thay quy tắc cũ ở IN-05 |
| `audit_logs.actor_id` | For `customer_user` it is `users.id` | Với `customer_user` là `users.id` |
| `updated_at` | Set by the backend; there is no trigger | Backend ghi; không có trigger |
| Password reset / Đặt lại mật khẩu | One transaction: mark the token used, change the hash, revoke all sessions | Một transaction: đánh dấu token đã dùng, đổi hash, thu hồi mọi session |
| `past_due` | Allowed value, not written in V1: the first overdue is `grace`, later ones are `expired` (proposal, Q-06) | Giá trị được phép nhưng V1 không ghi: lần đầu là `grace`, các lần sau là `expired` (đề xuất, Q-06) |
| Role rank / Thứ bậc role | A member changes, suspends, removes or invites only roles of a **lower** rank, and still needs the permission. Rank never grants access to data: a Viewer (leader) sees the whole organization at rank 10. Ownership transfer is the only exception | Chỉ được đổi, tạm ngưng, gỡ hoặc mời role có thứ bậc **thấp hơn**, và vẫn phải có quyền tương ứng. Thứ bậc không cấp quyền xem dữ liệu: Viewer (lãnh đạo) ở bậc 10 vẫn xem toàn tổ chức. Ngoại lệ duy nhất: chuyển quyền sở hữu |

### Deferred: policy against repeated trials / Dời lại: chính sách chống dùng thử nhiều lần

**Deferred to a later phase by the Owner on 2026-12-04.** The rules are kept as a starting point and are not approved. SQL: [deferred_trial_claims.draft.sql](deferred_trial_claims.draft.sql). / **Owner dời sang giai đoạn sau ngày 2026-12-04.** Các quy tắc được giữ làm điểm khởi đầu, chưa được duyệt.

Until then, one rule applies: an organization gets a trial only if it never had a subscription. A person can still create another organization for another trial. / Cho đến lúc đó chỉ có một quy tắc: tổ chức chưa từng có subscription mới được dùng thử. Một người vẫn có thể tạo tổ chức khác để dùng thử tiếp.

| # | Rule EN | Quy tắc VI | Enforced by / Đảm bảo bởi |
|---|---|---|---|
| T1 | Only the Org Owner starts a trial, once per organization and per account | Chỉ Org Owner bắt đầu dùng thử, một lần cho mỗi tổ chức và mỗi tài khoản | Backend; `uq_trial_claims_org`, `uq_trial_claims_user` |
| T2 | The Owner's email must be verified first. Inviting others still needs no verification | Email của Owner phải được xác minh trước. Mời người khác vẫn không cần xác minh | Backend, `users.email_verified_at` |
| T3 | Variants of one mailbox count as one: lowercase, drop `+tag`, and ignore dots for Gmail | Các biến thể của một hộp thư tính là một: chữ thường, bỏ `+tag`, bỏ dấu chấm với Gmail | Backend builds `email_key`; `uq_trial_claims_email` |
| T4 | Known disposable email domains are refused | Từ chối tên miền email dùng tạm đã biết | Backend list / Danh sách ở backend |
| T5 | One trial per company tax code. Branch codes (10 digits + 3) use the first 10 digits; the check digit is validated | Một lần cho mỗi mã số thuế công ty. Mã chi nhánh (10 số + 3) lấy 10 số đầu; kiểm tra số cuối hợp lệ | Backend; `uq_trial_claims_tax_code` |
| T6 | A refused organization can still buy a plan. The answer never says which identity was used or by whom | Tổ chức bị từ chối vẫn mua gói được. Câu trả lời không cho biết thông tin nào đã dùng hoặc ai dùng | Backend |
| T7 | Exceptions go through RecruitFlow staff with a controlled script and audit: a company whose tax code somebody else entered (void that claim), or a customer without a 10-digit code | Ngoại lệ do nhân viên RecruitFlow xử lý bằng script có kiểm soát và audit: công ty bị người khác nhập mã số thuế (void claim đó), hoặc khách không có mã 10 số | `voided_at`; empty `tax_code` / `tax_code` trống |

Limits / Giới hạn: V1 does not look the tax code up in a government registry, so a person with another real mailbox and another valid code can still repeat a trial. / V1 không tra mã số thuế với cơ quan thuế, nên người có hộp thư thật khác và mã hợp lệ khác vẫn lách được.

Not used / Không dùng: blocking by IP address or device, because one office shares an address; payment card checks, because MoMo and VNPAY are manual payments here. / Không chặn theo IP hoặc thiết bị vì một văn phòng dùng chung địa chỉ; không kiểm tra thẻ vì ở đây MoMo và VNPAY là thanh toán thủ công.

Household businesses use the representative's personal ID number as tax code, so V1 does not store it; they follow T7. Confirm the code format against the current tax registration circular before implementation. / Hộ kinh doanh dùng số định danh cá nhân của người đại diện làm mã số thuế nên V1 không lưu; họ theo T7. Xác nhận lại định dạng mã theo thông tư đăng ký thuế hiện hành trước khi triển khai.

## 7. Evidence and limits / Bằng chứng và giới hạn

Run by the author on 2026-12-04 in a temporary PostgreSQL 18 cluster, deleted afterwards. The Owner's databases were not touched. This is not independent verification. / Người soạn chạy ngày 2026-12-04 trên cụm PostgreSQL 18 tạm, đã xóa. Không động tới database của Owner. Đây không phải xác minh độc lập.

| Check / Kiểm tra | Result / Kết quả |
|---|---|
| `000`–`005`, seed `001`, `006`, `007` in order / chạy theo thứ tự | All applied; totals as in section 1 / Chạy hết; số đếm như mục 1 |
| 18 scenarios on 007: 7 allowed, 11 rejected / 18 tình huống: 7 hợp lệ, 11 bị chặn | 18 as expected, run before F8 and F9 were added / 18 đúng mong đợi, chạy trước khi thêm F8, F9 |
| 5 scenarios on F7 and F9: 2 allowed, 3 rejected / 5 tình huống cho F7, F9: 2 hợp lệ, 3 bị chặn | 5 as expected / 5 đúng mong đợi |
| 11 scenarios on the deferred table / 11 tình huống cho bảng dời lại | 11 as expected / 11 đúng mong đợi |
| After the merge: new install, and upgrade from `005` with the old seed and sample data / Sau khi đưa vào `migrations/`: cài mới, và nâng cấp từ `005` có seed cũ và dữ liệu mẫu | Same schema and permissions; existing rows unchanged; `db:test` 29/29 on both / Schema và quyền giống nhau; dữ liệu cũ giữ nguyên; `db:test` 29/29 ở cả hai |
| Two sessions give the first grace at once / Hai phiên cùng ghi ân hạn lần đầu | One row / Một dòng |
| Data that must stop the upgrade / Dữ liệu phải làm nâng cấp dừng | Stopped in all three cases / Dừng ở cả ba trường hợp |

Not tested: other concurrent sessions, and large amounts of data. / Chưa thử: các trường hợp nhiều phiên khác và dữ liệu lớn.

## 8. Implementation steps / Các bước triển khai

Steps 1 (files only) and 2 are done. Commands and grants for the Owner's databases: [database README](../README.md). / Đã xong bước 1 (phần file) và bước 2. Lệnh và SQL cấp quyền cho database của Owner: [README database](../README.md).

1. Apply `006`, then `007`. The files do not depend on each other, but the numbers must stay in order. / Chạy `006` rồi `007`. Hai file không phụ thuộc nhau nhưng phải giữ thứ tự số.
2. Same task: the seed, `seed.js` and test changes of 006 section 7, with the totals of section 1 and 8 migrations. / Cùng task: sửa seed, `seed.js`, test theo mục 7 của 006, dùng số đếm ở mục 1 và 8 migration.
3. Runtime role: `SELECT, INSERT, UPDATE` on `subscription_changes` and `user_tokens`, `SELECT` only on `organization_roles`; `USAGE` on `invoice_number_seq`; `DELETE` only on `subscription_entitlements`, `pipeline_stages`, `idempotency_records`. / Quyền runtime như trên.
4. `plans` and `invoices` must be empty; otherwise 007 stops and changes nothing. / `plans` và `invoices` phải trống; nếu không 007 dừng và không đổi gì.
5. Update `specification/` in a reviewed task. / Cập nhật `specification/` trong task có review.

**Still open, but not blocking the schema / Còn mở nhưng không chặn schema:** Q-03, Q-04, Q-05, Q-06 (plan names, prices, entitlements / tên gói, giá, quyền lợi), Q-07 (formula / công thức), Q-09, Q-11, Q-13, and the email service / và dịch vụ email. If Q-13 later requires deletion, a new design is needed because foreign keys and append-only tables prevent it today. / Nếu sau này cần xóa dữ liệu (Q-13) thì phải thiết kế thêm, vì khóa ngoại và bảng chỉ-thêm hiện đang chặn xóa.

## 9. Approval / Phê duyệt

| Item / Nội dung | Decision / Quyết định | By / Người duyệt | Date / Ngày |
|---|---|---|---|
| Design 006 / Thiết kế 006 | **Approved design / Đã duyệt thiết kế** | Project Owner | 2026-12-04 |
| F1–F6 | **Approved design / Đã duyệt thiết kế** | Project Owner | 2026-12-04 |
| F8, role ranks 30 / 20 / 10 / thứ bậc role | **Approved design / Đã duyệt thiết kế** | Project Owner | 2026-12-04 |
| F9, 14-day trial on the lowest plan, then paid; status `trialing` / dùng thử 14 ngày theo gói thấp nhất rồi trả phí; status `trialing` | **Approved policy / Đã duyệt chính sách** | Project Owner | 2026-12-04 |
| Rules against repeated trials (section 6) / Quy tắc chống dùng thử nhiều lần (mục 6) | **Deferred to a later phase / Dời sang giai đoạn sau** | Project Owner | 2026-12-04 |
| F7, password reset and email verification / đặt lại mật khẩu và xác minh email | **Approved design / Đã duyệt thiết kế** | Project Owner | 2026-12-04 |
| Merge into `migrations/` with seed and tests / Đưa vào `migrations/` kèm seed, test | **Approved / Đã duyệt** | Project Owner | 2026-12-04 |
| Run on `recruitment_saas_test` and `recruitment_saas` / Chạy trên hai database này | Pending / Chờ duyệt | Project Owner | — |
