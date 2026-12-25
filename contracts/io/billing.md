# I/O — Subscription & Payment / Gói dịch vụ và thanh toán

> `artifact_status: DRAFT` · Notation / Ký hiệu: [README](README.md) · Rules / Quy tắc: [06](../06-subscription-payment.md) · Invoice and change rules / Quy tắc hóa đơn và đổi gói: [final design](../../apps/api/database/proposals/FINAL_DATABASE_DESIGN.md) §5

## Shared types / Kiểu dùng chung

```ts
type Entitlement = { key: string, value: unknown }
type Plan = { code: string, name: string, billingInterval: 'monthly'|'yearly', priceAmount: money, currency: 'VND', tierRank: int, entitlements: Entitlement[] }
type PendingChange = { changeType: 'upgrade'|'downgrade'|'interval_change'|'cancellation', targetPlanCode: string|null, effectiveAt: time|null, invoiceId: uuid|null }
type Subscription = {
  plan: { code: string, name: string }, status: 'trialing'|'pending_payment'|'active'|'past_due'|'grace'|'expired'|'cancelled',
  currentPeriodStart: time|null, currentPeriodEnd: time|null, graceEndsAt: time|null, accessEndsAt: time|null,
  firstOverdueExtension: { startsAt: time, endsAt: time }|null, entitlements: Entitlement[],
  pendingChange: PendingChange|null, unpaidInvoiceId: uuid|null, version: int
}
type Invoice = {
  id: uuid, invoiceNumber: string, purpose: 'initial'|'renewal'|'upgrade', status: 'draft'|'open'|'paid'|'overdue'|'void',
  currency: 'VND', subtotalAmount: money, creditAmount: money, taxAmount: money, totalAmount: money,
  periodStart: time|null, periodEnd: time|null, issuedAt: time, dueAt: time|null, paidAt: time|null
}
type PaymentAttempt = { id: uuid, provider: 'momo'|'vnpay', status: 'created'|'pending'|'succeeded'|'failed'|'cancelled'|'expired', amount: money, failureCode: string|null, initiatedAt: time, completedAt: time|null }
type InvoiceDetail = Invoice & { items: { description: string, quantity: int, unitAmount: money, lineAmount: money }[], attempts: PaymentAttempt[] }
```

`tierRank`, `pendingChange`, `purpose`, `creditAmount` and the invoice period need [007]; `firstOverdueExtension` needs [006]. FE never sends a price, amount or status. / Các trường trên cần [007], riêng `firstOverdueExtension` cần [006]. FE không bao giờ gửi giá, số tiền hoặc trạng thái.

## Plans, subscription, invoices / Gói, subscription, hóa đơn

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| PN-01 `GET /o/plans` **[007]**, content / nội dung: 06 §Plans | — | Read active `plans`, `plan_entitlements` | Rows / Các dòng | `200 Plan[]`, no paging / không phân trang |
| SB-01 `GET /o/subscription` | — | Read the latest subscription, entitlements, extension [006], pending change and unpaid invoice [007] | Rows or none / Dòng hoặc không | `200 Subscription\|null`, status evaluated by time / trạng thái tính theo thời gian |
| SB-02 `POST /o/subscription` **IK [007]** | `{ planCode }` | **TX** LOCK the organization, then its trial subscription if any. With a trial: insert an `initial` invoice and item on it. Without: insert `subscriptions` (`pending_payment`), `subscription_entitlements`, invoice, item **+audit** | `23505`: `uq_subscriptions_one_current_per_org`, `uq_invoices_one_unpaid` | `201 { subscription: Subscription, invoice: Invoice }`. `INVALID_STATE`: already bought, or an unpaid invoice exists / đã mua, hoặc còn hóa đơn chưa trả. `IDEMPOTENCY_MISMATCH` |
| SB-03 `POST /o/subscription/renewal` **IK [007]** | `{ version }` | **TX** LOCK the subscription; read the unpaid invoice and pending change; if none is unpaid, insert a `renewal` invoice for the next period at the price of the plan that will apply; when `expired`, the period is provisional and BE resets it at payment / khi `expired`, kỳ là tạm tính và BE tính lại lúc trả tiền **+audit** | `23505` `uq_invoices_one_unpaid` on a race: return the existing one / khi tranh chấp: trả hóa đơn đã có | `200` or `201 Invoice`. `VERSION_CONFLICT`. `INVALID_STATE`: cancellation pending, unpaid upgrade, or no renewable subscription / đang chờ hủy, còn hóa đơn nâng gói, hoặc không có gói để gia hạn |
| SB-04 `POST /o/subscription/plan-change` **IK [007]**, Q-07 | `{ version, planCode }` | **TX** LOCK the subscription; compare `tier_rank`; cancel the old pending change and void its unpaid invoice. Upgrade: insert `upgrade` invoice, item, change. Otherwise: insert a change with `effective_at`; void an unpaid renewal invoice. `version+1` **+audit** | Plans, subscription. `23505`: `uq_subscription_changes_pending`, `uq_invoices_one_unpaid` | `201 { subscription: Subscription, invoice: Invoice\|null }`; invoice only for an upgrade / chỉ có khi nâng gói. `VERSION_CONFLICT`. `INVALID_STATE`: same plan, not `active`, or the next period is already paid for a pending change / cùng gói, không `active`, hoặc đã trả kỳ sau cho thay đổi đang chờ |
| SB-05 `POST /o/subscription/cancellation` **IK [007]** | `{ version }` | **TX** LOCK the subscription; cancel the old pending change; void unpaid invoices; insert a `cancellation` with `effective_at` = period end; `version+1` **+audit** | `23505` `uq_subscription_changes_pending` | `200 Subscription`. `VERSION_CONFLICT`, `INVALID_STATE` |
| SB-06 `POST /o/trial` **[007]** | empty / trống | **TX** LOCK the organization; check that it never had a subscription; read the active plan with the lowest `tier_rank` (monthly); insert `subscriptions` (`trialing`, 14 days) and `subscription_entitlements` **+audit** | Plan, earlier subscriptions / Gói, các subscription trước. `23505` `uq_subscriptions_one_current_per_org` | `201 Subscription`. `INVALID_STATE`: had a trial or plan before, or no plan is on sale / đã từng dùng thử hoặc có gói, hoặc chưa có gói đang bán |
| NV-01 `GET /o/invoices` | Query `status?` | Read `invoices` and count by status | Rows and counts / Dòng và số đếm | `200 { data: Invoice[], page, counts: { [status]: int } }` |
| NV-02 `GET /o/invoices/{id}` | — | Read invoice, items, attempts | Rows / Các dòng | `200 InvoiceDetail` |

## Payment / Thanh toán

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| PY-01 `POST /o/invoices/{id}/payment-attempts` **IK** | `{ provider: 'momo'\|'vnpay' }` | **TX** LOCK the invoice; insert `payment_attempts { provider_order_id, amount: invoice total }` **+audit**; commit. After the provider answers: update `checkout_url`, `status=pending` (or `failed`) | Invoice status and total. `23505` `uq_payment_attempts_provider_order` | `201 { attempt: PaymentAttempt, checkoutUrl: string\|null }`; `null` with status `failed` when the provider is unreachable / khi không gọi được cổng. `INVALID_STATE`: not `open` or `overdue` / không chờ trả. `IDEMPOTENCY_MISMATCH` |
| PY-02 `GET /o/payment-attempts/{id}` | — (called after the redirect / gọi sau khi quay về) | Read attempt and invoice | Rows / Các dòng | `200 { attempt: PaymentAttempt, invoiceStatus: Invoice['status'] }` |

## Provider → BE → DB / Cổng thanh toán → BE → DB

FE takes no part. / FE không tham gia.

| ID | 1. Provider → BE | 2. BE → DB | 3. DB → BE | 4. BE → Provider |
|---|---|---|---|---|
| WH-01 `/webhooks/momo` | Provider payload with signature; field names from the provider's documentation, not yet confirmed / Payload có chữ ký; tên trường theo tài liệu cổng, chưa xác nhận | Signature valid → insert `payment_provider_events`. **TX** LOCK subscription, invoice, attempt; compare merchant, order, amount, currency; update attempt, invoice, subscription, entitlements, change [007], event **+audit** | `23505` `uq_provider_events_identity`: read the event; stop if processed / đọc sự kiện; đã xử lý thì dừng | Success, or a reply that asks for a retry; format from the provider's documentation / Thành công hoặc yêu cầu gửi lại; định dạng theo tài liệu cổng |
| WH-02 `/webhooks/vnpay` | as WH-01 / như WH-01 | as WH-01 | as WH-01 | as WH-01 |

Payment on an invoice that is no longer unpaid: record the attempt and event, flag for manual handling, do not change the subscription. / Tiền đến cho hóa đơn không còn chờ trả: ghi nhận, đánh dấu xử lý thủ công, không đổi subscription.
