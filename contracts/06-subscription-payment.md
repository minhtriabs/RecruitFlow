# 06 — Subscription & Payment / Gói dịch vụ và thanh toán

> `artifact_status: DRAFT` · Marks **TX**, **AU**, **IK**: see [01-conventions.md](01-conventions.md). `/o` = `/api/v1/orgs/{orgSlug}`. Rows marked **BLOCKED** cannot be built before the listed gap or question is resolved. / Dòng **BLOCKED** chưa thể làm trước khi xử lý mục được nêu.

## Endpoints

| ID | Method, path | Screen / Màn hình | Permission | Tables (R read, W write) | Rules EN | Quy tắc VI |
|---|---|---|---|---|---|---|
| PN-01 | `GET /o/plans` | `change-plan` | `subscription.view` | R `plans`, `plan_entitlements` | Active plans only. Content: §Plans (Q-06 decided 2026-12-10) | Chỉ gói đang bán. Nội dung: mục Gói (Q-06 chốt 2026-12-10) |
| SB-01 | `GET /o/subscription` | `subscription`, `subscription-view-only` | `subscription.view` | R `subscriptions`, `subscription_entitlements`, `plans` | Returns `null` when there is none. Status is evaluated against the current time, not only the stored value. Includes `accessEndsAt` and the first-overdue extension (proposal 006) | Trả `null` nếu chưa có. Trạng thái tính theo thời gian hiện tại, không chỉ theo giá trị lưu. Kèm `accessEndsAt` và số ngày thêm khi quá hạn lần đầu (đề xuất 006) |
| SB-02 | `POST /o/subscription` | none yet / chưa có | `subscription.manage` | W `subscriptions`, `subscription_entitlements`, `invoices`, `invoice_items`, `audit_logs` | **TX AU IK** First purchase. With a running or ended trial: open invoice on that subscription. Without one: `pending_payment` plus an open invoice. Price from `plans`, before VAT (G-6) | Mua lần đầu. Đang hoặc đã hết dùng thử: tạo hóa đơn trên subscription đó. Chưa dùng thử: `pending_payment` và hóa đơn mở. Giá lấy từ `plans`, chưa gồm VAT (G-6) |
| SB-03 | `POST /o/subscription/renewal` | `subscription` | `subscription.manage` | W `invoices`, `invoice_items`, `audit_logs` | **TX AU IK** Returns the open renewal invoice if there is one; otherwise creates it for the next period. Also works when `expired` | Trả hóa đơn gia hạn đang mở nếu có; nếu không thì tạo cho kỳ sau. Dùng được cả khi `expired` |
| SB-04 | `POST /o/subscription/plan-change` | `change-plan` | `subscription.manage` | W depends on G-02 / tùy G-02 | **TX AU IK** Upgrade starts after verified payment; downgrade at period end (D10). **BLOCKED**: G-02, G-03, Q-07 | Nâng gói sau khi xác minh thanh toán; hạ gói khi hết kỳ (D10). **BLOCKED** |
| SB-05 | `POST /o/subscription/cancellation` | `cancel-plan` | `subscription.manage` | W depends on G-02 / tùy G-02 | **TX AU IK** Takes effect at `current_period_end` (D10). **BLOCKED**: G-02 | Có hiệu lực khi hết kỳ (D10). **BLOCKED**: G-02 |
| SB-06 | `POST /o/trial` | none yet / chưa có | role `owner` | W `subscriptions`, `subscription_entitlements`, `audit_logs` | **TX AU** Starts 14 days on the lowest plan on sale, without payment; status `trialing`. Only if the organization never had a subscription. Further rules against repeated trials: later phase (Q-14). In V1 the trial plan is `starter-monthly` | Bắt đầu 14 ngày theo gói thấp nhất đang bán, không cần thanh toán; status `trialing`. Chỉ khi tổ chức chưa từng có subscription. Quy tắc chống dùng thử nhiều lần khác: giai đoạn sau (Q-14). Trong V1 gói dùng thử là `starter-monthly` |
| NV-01 | `GET /o/invoices` | `subscription` | `invoice.view` | R `invoices` | Filter `status`; returns count per status | Lọc `status`; kèm số lượng mỗi trạng thái |
| NV-02 | `GET /o/invoices/{id}` | `pay-invoice` | `invoice.view` | R `invoices`, `invoice_items`, `payment_attempts` | Includes earlier attempts | Kèm các lần thanh toán trước |
| PY-01 | `POST /o/invoices/{id}/payment-attempts` | `pay-invoice` | `payment.manage` | W `payment_attempts`, `audit_logs` | **AU IK** Body: `provider` only. Amount comes from the invoice. Commit the attempt, then call the provider outside the transaction, then store the checkout URL | Chỉ gửi `provider`. Số tiền lấy từ hóa đơn. Commit trước, gọi cổng thanh toán ngoài transaction, rồi lưu checkout URL |
| PY-02 | `GET /o/payment-attempts/{id}` | return from provider / quay về từ cổng | `invoice.view` | R `payment_attempts`, `invoices` | FE polls this after the redirect. The redirect itself proves nothing | FE hỏi lại sau khi quay về. Việc quay về không chứng minh đã trả tiền |
| WH-01 | `/webhooks/momo` (under `/api/v1`) | none / không | provider signature | W `payment_provider_events`, `payment_attempts`, `invoices`, `subscriptions`, `subscription_entitlements`, `audit_logs` | **TX AU** Steps below. HTTP method and reply format: confirm in provider documentation | Các bước bên dưới. Method và định dạng trả lời: xác nhận theo tài liệu cổng |
| WH-02 | `/webhooks/vnpay` (under `/api/v1`) | none / không | provider signature | as WH-01 | Second provider, after MoMo works | Cổng thứ hai, làm sau MoMo |

## Provider notification steps / Các bước xử lý thông báo thanh toán

| # | EN | VI |
|---|---|---|
| 1 | Verify the signature **before** writing to `payment_provider_events`. Otherwise a forged message could take the event ID and block the real one. | Xác minh chữ ký **trước** khi ghi `payment_provider_events`. Nếu không, tin giả có thể chiếm mã sự kiện và chặn tin thật. |
| 2 | Insert the event. If it already exists and was processed, reply success and stop. If it was received but not processed, continue safely. | Ghi sự kiện. Đã xử lý rồi thì trả thành công và dừng. Đã nhận nhưng chưa xử lý thì tiếp tục an toàn. |
| 3 | Lock the subscription, then the invoice, then the attempt, in the same order as every other billing operation, to avoid deadlocks. | Khóa subscription, rồi hóa đơn, rồi attempt, cùng thứ tự với mọi thao tác billing khác để tránh deadlock. |
| 4 | Check merchant, order, amount and currency against the stored attempt and invoice. | Đối chiếu merchant, đơn hàng, số tiền, tiền tệ với dữ liệu đã lưu. |
| 5 | Mark the attempt `succeeded` and the invoice `paid`; activate or extend the subscription; add audit. All in one transaction. | Cập nhật attempt, hóa đơn, subscription và audit trong một transaction. |
| 6 | If the invoice was already paid by another attempt, record the event and flag it for manual handling; do not extend twice. | Hóa đơn đã được trả bằng lần khác thì ghi nhận để xử lý thủ công; không gia hạn hai lần. |

## Idempotency records / Bản ghi lũy đẳng

**EN:** Sending the same request again must not create a second invoice, change or payment. FE creates one `Idempotency-Key` per user action and sends the **same** key when it retries that action. A record belongs to one organization + member, one operation and one key. The use case writes it in the same transaction as the work.

**VI:** Gửi lại cùng một yêu cầu không được tạo thêm hóa đơn, thay đổi gói hoặc thanh toán. FE tạo một `Idempotency-Key` cho mỗi thao tác và gửi **cùng** khóa khi thử lại thao tác đó. Mỗi bản ghi thuộc một tổ chức + thành viên, một thao tác và một khóa. Use case ghi bản ghi trong cùng transaction với công việc.

**Uses it / Có dùng:** SB-02, SB-03, SB-04, SB-05, PY-01.

| # | Case EN | Trường hợp VI | Result / Kết quả |
|---:|---|---|---|
| I1 | First time this key arrives | Khóa xuất hiện lần đầu | Does the work; stores the response / Thực hiện; lưu kết quả |
| I2 | Same key, same content, finished. For example, the response was lost on the network | Cùng khóa, cùng nội dung, đã xong. Ví dụ mất mạng trước khi nhận kết quả | Returns the stored response; does nothing again / Trả kết quả đã lưu; không làm lại |
| I3 | Same key, different content | Cùng khóa, khác nội dung | `IDEMPOTENCY_MISMATCH` |
| I4 | Two requests with the same key at once, for example a double click | Hai yêu cầu cùng khóa đến cùng lúc, ví dụ bấm đúp | The second waits for the first, then I2 / Yêu cầu sau chờ yêu cầu trước, rồi như I2 |
| I5 | The work fails or the server stops before `COMMIT` | Công việc lỗi hoặc server dừng trước `COMMIT` | No record remains; the same key may try again / Không còn bản ghi; cùng khóa được thử lại |
| I6 | I4, but the first fails | Như I4 nhưng yêu cầu đầu lỗi | The second does the work / Yêu cầu sau thực hiện công việc |
| I7 | Same key from another member, or for another operation | Cùng khóa từ thành viên khác, hoặc cho thao tác khác | Independent, as I1 / Độc lập, như I1 |
| I8 | Key missing or not a UUID | Thiếu khóa hoặc không phải UUID | `VALIDATION_FAILED` on `Idempotency-Key` |
| I9 | Key older than 24 hours (proposal) | Khóa cũ hơn 24 giờ (đề xuất) | Treated as new; a timed job deletes old records / Coi như mới; tác vụ định kỳ xóa bản ghi cũ |

I1 to I7 were tried on a temporary PostgreSQL database on 2026-12-05 with a small test program, not with the final code; the server stop in I5 was not tried. / I1 đến I7 đã được thử trên PostgreSQL tạm ngày 2026-12-05 bằng chương trình nhỏ, chưa phải code cuối cùng; chưa thử trường hợp server dừng ở I5.

**PY-01 is special, because the provider is called between two transactions (TX-05). Proposal for task T10 / PY-01 đặc biệt vì phải gọi cổng thanh toán giữa hai transaction. Đề xuất cho task T10:**

| # | Case EN | Trường hợp VI | Result / Kết quả |
|---:|---|---|---|
| I10 | Same key while the provider is being called | Cùng khóa khi đang gọi cổng thanh toán | Record is `processing`: `INVALID_STATE`, try again shortly / Bản ghi `processing`: `INVALID_STATE`, thử lại sau |
| I11 | The server stopped after the attempt was saved | Server dừng sau khi đã lưu lần thanh toán | After a short limit, the same key continues the **same** attempt and order number / Sau một thời hạn ngắn, cùng khóa tiếp tục **đúng** lần thanh toán và mã đơn đó |

**Not covered by this table / Không thuộc bảng này:**

| Case EN | Trường hợp VI | Protected by / Được bảo vệ bởi |
|---|---|---|
| The user reloads the page and starts the same action with a **new** key | Người dùng tải lại trang và thao tác lại với khóa **mới** | One unpaid invoice, one pending change per subscription (`uq_invoices_one_unpaid`, `uq_subscription_changes_pending`). For PY-01 a new attempt is allowed; money received for an invoice already paid is flagged / PY-01 cho phép tạo lần mới; tiền đến cho hóa đơn đã trả được đánh dấu |
| MoMo or VNPAY sends a notification twice | MoMo hoặc VNPAY gửi thông báo hai lần | `payment_provider_events`, unique event ID / mã sự kiện duy nhất |
| Registering, inviting, starting a trial twice | Đăng ký, mời, bắt đầu dùng thử hai lần | Unique email, slug, pending invitation, current subscription / Tính duy nhất của các dữ liệu này |
| Two people edit the same record | Hai người sửa cùng bản ghi | `version` |

## States / Trạng thái

| Record / Bản ghi | Values / Giá trị |
|---|---|
| Subscription | `trialing` (007), `pending_payment`, `active`, `past_due`, `grace`, `expired`, `cancelled` |
| Invoice | `draft`, `open`, `paid`, `overdue`, `void` |
| Payment attempt | `created`, `pending`, `succeeded`, `failed`, `cancelled`, `expired` |

These are three separate lifecycles and must not share one status. The first time an organization is overdue it gets 3 days of grace (`grace`) and a renewal notice. After that, or when overdue again, the status is `expired` and access is paused until payment; data is kept (Owner decision, 2026-12-04, replacing the 7 days). An ended trial becomes `expired` without grace. V1 does not write `past_due` (proposal). / Ba vòng đời riêng, không dùng chung một trạng thái. Quá hạn lần đầu được ân hạn 3 ngày (`grace`) kèm thông báo gia hạn. Sau đó, hoặc khi quá hạn lần nữa, trạng thái là `expired` và tạm ngưng sử dụng đến khi thanh toán; dữ liệu giữ nguyên (Owner quyết định 2026-12-04, thay cho 7 ngày). Hết dùng thử thì `expired` ngay, không có ân hạn. V1 không ghi `past_due` (đề xuất).

## Plans / Gói

Project Owner, 2026-12-10, decisions G-1 to G-6 (Q-06). Seeded by `apps/api/database/seeds/003_plans.sql`. G-1 to G-6 are plan decisions, not the gaps G-01, G-02… of [07](07-gaps-and-decisions.md). / Project Owner quyết định G-1 đến G-6 ngày 2026-12-10 (Q-06). Seed bằng file trên. G-1 đến G-6 là quyết định về gói, không phải các khoảng trống G-01, G-02… trong 07.

| Plan / Gói | `code` | Monthly / Tháng (VND) | Yearly / Năm (VND) | `tier_rank` | `members.max` | `jobs.open.max` | `candidate_files.storage_mb` |
|---|---|---:|---:|---:|---:|---:|---:|
| Starter | `starter-monthly`, `starter-yearly` | 490,000 | 4,900,000 | 10 | 5 | 3 | 2048 |
| Growth | `growth-monthly`, `growth-yearly` | 1,490,000 | 14,900,000 | 20 | 20 | 15 | 10240 |
| Business | `business-monthly`, `business-yearly` | 3,490,000 | 34,900,000 | 30 | 60 | no limit / không giới hạn | 51200 |

| ID | Decision EN | Quyết định VI |
|---|---|---|
| G-1 | This is the real V1 catalog, seeded by `db:seed` (`001`, then `003`). Development trials for test organizations stay in `database/dev-seeds/` | Đây là danh mục gói thật của V1, seed bằng `db:seed` (`001` rồi `003`). Dùng thử cho tổ chức thử nghiệm vẫn nằm ở `database/dev-seeds/` |
| G-2 | Prices and limits above. Yearly = 10 months. The trial (SB-06) uses `starter-monthly`, the lowest `tier_rank` | Giá và giới hạn như bảng trên. Giá năm = 10 tháng. Dùng thử (SB-06) theo `starter-monthly`, `tier_rank` thấp nhất |
| G-3 | Plans differ only in three limits; every plan has every V1 feature. Value format `{"max": n}`; `{"max": null}` means no limit. Over a limit → `403 ENTITLEMENT_REQUIRED` | Các gói chỉ khác nhau ở ba giới hạn; gói nào cũng có đủ tính năng V1. Giá trị dạng `{"max": n}`; `{"max": null}` là không giới hạn. Vượt giới hạn → `403 ENTITLEMENT_REQUIRED` |
| G-4 | `members.max` counts active members and pending invitations; checked by IV-02 and IV-05 (T4). `jobs.open.max`: jobs with status `open`, checked when a job is created or opened (T5). `candidate_files.storage_mb`: total uploaded size, checked by CF-01 (T6) | `members.max` tính thành viên đang hoạt động và lời mời đang chờ; kiểm tra ở IV-02, IV-05 (T4). `jobs.open.max`: job đang `open`, kiểm tra khi tạo hoặc mở job (T5). `candidate_files.storage_mb`: tổng dung lượng đã tải lên, kiểm tra ở CF-01 (T6) |
| G-5 | The seed only adds missing plans and entitlements; it never changes an existing row, because invoices depend on its price. A new price is a new `code`; the old plan gets `is_active = false` | Seed chỉ thêm gói và quyền lợi còn thiếu, không sửa dòng đã có, vì hóa đơn dựa vào giá đó. Giá mới là `code` mới; gói cũ đặt `is_active = false` |
| G-6 | Prices are before VAT: `plans.price_amount` is the invoice subtotal and `tax_amount` is added. The VAT rate is decided in T10 | Giá chưa gồm VAT: `plans.price_amount` là subtotal của hóa đơn, `tax_amount` cộng thêm. Thuế suất quyết định ở T10 |

## Fields / Trường dữ liệu

| UI field | JSON | DB column | Rule / Quy tắc |
|---|---|---|---|
| Plan | `planCode` | `plans.code` | FE sends the code, never the price / FE gửi mã, không gửi giá |
| Period, grace | `currentPeriodStart`, `currentPeriodEnd`, `graceEndsAt` | `subscriptions.*` | Read only / Chỉ đọc |
| Entitlements | `entitlements[].key`, `.value` | `subscription_entitlements.*` | Snapshot at subscription time / Chụp lại khi đăng ký |
| Invoice number | `invoiceNumber` | `invoices.invoice_number` | Created by BE, unique / BE tạo, duy nhất |
| Subtotal, Tax, Total | `subtotalAmount`, `taxAmount`, `totalAmount` | `invoices.*` | Total = subtotal + tax; items must add up to the subtotal (BE check) / Tổng các dòng phải bằng subtotal (BE kiểm tra) |
| Provider | `provider` | `payment_attempts.provider` | `momo`, `vnpay` |
| Result | `status`, `failureCode` | `payment_attempts.status`, `failure_code` | FE shows its own text for each code / FE tự hiển thị nội dung theo mã |
