# 01 — Conventions / Quy ước chung

> `artifact_status: DRAFT`

## 1. URLs and session / URL và session

| Topic / Chủ đề | Rule (EN) | Quy tắc (VI) |
|---|---|---|
| Base path | `/api/v1` | `/api/v1` |
| Organization routes | `/api/v1/orgs/{orgSlug}/...`. The slug only **selects** an organization; access comes from the caller's active membership. | Slug chỉ để **chọn** tổ chức; quyền truy cập lấy từ membership đang hoạt động. |
| Session | Opaque token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. `user_sessions` stores only its SHA-256 digest. FE never reads the token. | Token ngẫu nhiên trong cookie; `user_sessions` chỉ lưu SHA-256. FE không đọc token. |
| CSRF | Every cookie-authenticated write must have an allowed `Origin` (`WEB_ORIGIN`). Provider notifications are exempt and use signatures. | Mọi request ghi dùng cookie phải có `Origin` hợp lệ. Thông báo từ cổng thanh toán được miễn và dùng chữ ký. |
| Request ID | BE returns `X-Request-Id` and stores it as `audit_logs.correlation_id` (UUID). | BE trả `X-Request-Id` và lưu vào `audit_logs.correlation_id`. |

## 2. Data mapping / Ánh xạ dữ liệu

| Kind / Loại | DB | JSON (BE → FE) | Note EN / VI |
|---|---|---|---|
| Names / Tên | `snake_case` | `camelCase` | BE converts at the boundary. / BE chuyển đổi tại biên. |
| ID | `UUID` | string | |
| Time / Thời điểm | `TIMESTAMPTZ` | ISO 8601 UTC, e.g. `2026-12-07T03:00:00.000Z` | FE displays in the organization time zone; interviews use their own `timezone`. / FE hiển thị theo múi giờ tổ chức; phỏng vấn dùng `timezone` riêng. |
| Money / Tiền | `BIGINT` VND | integer number | The `pg` driver returns `BIGINT` as a string; BE converts it and rejects values above `Number.MAX_SAFE_INTEGER`. / Driver `pg` trả `BIGINT` dạng chuỗi; BE chuyển sang số và từ chối giá trị vượt ngưỡng an toàn. |
| Enum | `VARCHAR + CHECK` | the same value, e.g. `full_time` | FE maps values to English labels. / FE đổi sang nhãn tiếng Anh. |
| Empty / Trống | `NULL` | `null` | In `PATCH`, omitted = unchanged, `null` = clear. / Trong `PATCH`, bỏ qua = giữ nguyên, `null` = xóa giá trị. |
| Email | lowercase, trimmed | string | BE normalizes before validation. / BE chuẩn hóa trước khi kiểm tra. |

Never returned / Không bao giờ trả về: `password_hash`, `token_hash`, `storage_key`, `payment_provider_events.payload`.

## 3. Responses / Phản hồi

- One object / Một đối tượng: `{ "data": { ... } }`
- List / Danh sách: `{ "data": [ ... ], "page": { "nextCursor": "..." | null } }`
- Query: `limit` (default 25, max 100), `cursor`. FE keeps earlier cursors to support "Previous". / FE giữ các cursor trước để làm nút "Previous".
- Create / Tạo: `201`. No body / Không có nội dung: `204`.

## 4. Errors / Lỗi

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "...", "fields": { "title": "REQUIRED" }, "requestId": "..." } }
```

`fields` names each wrong field with one code: `REQUIRED`, `TOO_SHORT`, `TOO_LONG` (texts, lists), `TOO_SMALL`, `TOO_LARGE` (numbers), `INVALID`, or a code stated by the endpoint. Nested fields use a dot: `salary.min`. / `fields` nêu từng trường sai kèm một mã; trường lồng nhau dùng dấu chấm.

FE decides behavior from `code`, not from `message`. / FE xử lý theo `code`, không theo `message`.

| HTTP | `code` | When EN | Khi nào VI |
|---|---|---|---|
| 400 | `MALFORMED_REQUEST` | Body or parameter cannot be parsed. Also a write whose body is not JSON (Project Owner, 2026-12-09) | Không đọc được dữ liệu gửi lên. Kể cả thao tác ghi gửi nội dung không phải JSON (Project Owner, 2026-12-09) |
| 401 | `UNAUTHENTICATED` | No session, or it expired or was revoked | Không có session, hết hạn hoặc bị thu hồi |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password; same answer for both | Sai email hoặc mật khẩu; trả lời giống nhau |
| 403 | `PERMISSION_DENIED` | Member of the organization but lacks the permission | Là thành viên nhưng thiếu quyền |
| 403 | `ENTITLEMENT_REQUIRED` | The plan does not allow this action | Gói không cho phép thao tác |
| 403 | `SUBSCRIPTION_REQUIRED` | No trial or plan yet, or it ended and the grace is over (proposal). Only `GET /o/me`, trial, subscription, plans, invoices and payment still work | Chưa có dùng thử hoặc gói, hoặc đã hết hạn và hết ân hạn (đề xuất). Chỉ còn dùng được `GET /o/me`, dùng thử, subscription, gói, hóa đơn, thanh toán |
| 403 | `EMAIL_NOT_VERIFIED` | Later phase: the trial needs a verified email | Giai đoạn sau: dùng thử cần email đã xác minh |
| 403 | `ORGANIZATION_SUSPENDED` | The organization is suspended; only the Org Owner can read the reason (OR-06) | Tổ chức bị tạm ngưng; chỉ Org Owner đọc được lý do (OR-06) |
| 404 | `NOT_FOUND` | Missing, in another organization, or outside the caller's scope | Không tồn tại, thuộc tổ chức khác hoặc ngoài phạm vi |
| 409 | `VERSION_CONFLICT` | Someone else changed the record first | Người khác đã sửa trước |
| 409 | `INVALID_STATE` | The record's status does not allow this action | Trạng thái hiện tại không cho phép |
| 409 | `DUPLICATE` | Unique rule violated | Vi phạm tính duy nhất |
| 409 | `TRIAL_UNAVAILABLE` | Later phase: the account, email or company already used a trial | Giai đoạn sau: tài khoản, email hoặc công ty đã dùng thử |
| 409 | `IDEMPOTENCY_MISMATCH` | Same key, different request | Cùng khóa nhưng nội dung khác |
| 410 | `INVITATION_UNAVAILABLE` | Invitation expired, revoked, or already used | Lời mời hết hạn, bị thu hồi hoặc đã dùng |
| 413 | `PAYLOAD_TOO_LARGE` | Request body or file above the limit (proposal) | Nội dung gửi hoặc file vượt giới hạn (đề xuất) |
| 422 | `VALIDATION_FAILED` | Field rules failed; see `fields` | Trường không hợp lệ; xem `fields` |
| 429 | `RATE_LIMITED` | Too many attempts. Not used until after the V1 deployment (Q-02, 2026-12-09) | Thử quá nhiều lần. Chưa dùng cho tới sau khi triển khai V1 (Q-02, 2026-12-09) |
| 500 | `INTERNAL_ERROR` | Unexpected; no internal detail exposed | Lỗi ngoài dự kiến; không lộ chi tiết |

Database mapping / Ánh xạ lỗi DB: `23505` → `DUPLICATE`; `55000` (immutability triggers / trigger bất biến) → `INVALID_STATE`. `23503` and `23514` mean BE validation missed something: log, and return `INTERNAL_ERROR` unless the endpoint maps it. / `23503` và `23514` nghĩa là BE kiểm tra sót: ghi log và trả `INTERNAL_ERROR`, trừ khi endpoint có ánh xạ riêng.

## 5. Concurrency / Tranh chấp

**EN:** `jobs`, `applications`, `interviews`, `subscriptions` and `candidates` (migration `007` F2) have `version`. Responses include it; user updates must send it back. BE runs `UPDATE ... WHERE organization_id = $1 AND id = $2 AND version = $3` and increments it. Zero rows → `VERSION_CONFLICT`; FE reloads and asks the user to review. Other tables have no `version`: the last write wins (see G-07).

**VI:** Năm bảng `jobs`, `applications`, `interviews`, `subscriptions`, `candidates` (migration `007` F2) có `version`. Response trả về `version`; khi người dùng cập nhật phải gửi lại. BE cập nhật kèm điều kiện `version` và tăng nó lên. Không có dòng nào được sửa → `VERSION_CONFLICT`; FE tải lại và để người dùng xem lại. Bảng khác không có `version`: lần ghi sau cùng thắng (xem G-07).

## 6. Idempotency

**EN:** Endpoints marked **IK** require the `Idempotency-Key` header (a UUID created by FE once per user action). BE stores it in `idempotency_records` with a scope of organization + membership and a SHA-256 of the request. Same key and request → the stored response; same key, different request → `IDEMPOTENCY_MISMATCH`. All cases: [06](06-subscription-payment.md).

**VI:** Endpoint đánh dấu **IK** bắt buộc có header `Idempotency-Key` (UUID do FE tạo một lần cho mỗi thao tác). BE lưu vào `idempotency_records` theo tổ chức + thành viên và SHA-256 của request. Cùng khóa và nội dung → trả lại kết quả cũ; cùng khóa khác nội dung → `IDEMPOTENCY_MISMATCH`. Mọi trường hợp: [06](06-subscription-payment.md).

## 7. Transactions and audit / Transaction và audit

**EN:** Endpoints marked **TX** change several rows and must succeed or fail as a whole. Endpoints marked **AU** insert `audit_logs` in the same transaction. Audit metadata never contains passwords, tokens, CV contents, or full provider payloads.

**VI:** Endpoint đánh dấu **TX** sửa nhiều dòng và phải thành công hoặc thất bại trọn vẹn. Endpoint đánh dấu **AU** ghi `audit_logs` trong cùng transaction. Metadata audit không chứa mật khẩu, token, nội dung CV hoặc toàn bộ payload của cổng thanh toán.

### Updates without a change / Cập nhật không có thay đổi

Project Owner, 2026-12-10 (T3-3). Applies to every endpoint that updates an existing row. / Áp dụng cho mọi endpoint cập nhật một dòng đã có.

| # | Rule EN | Quy tắc VI |
|---|---|---|
| U-1 | A body without any field to change → `422 VALIDATION_FAILED`, `fields.request = REQUIRED` | Body không có trường nào để sửa → `422 VALIDATION_FAILED`, `fields.request = REQUIRED` |
| U-2 | BE locks the row (`SELECT ... FOR UPDATE`) and compares each sent value with the stored one. The database does not do this check | BE khóa dòng (`SELECT ... FOR UPDATE`) rồi so từng giá trị gửi lên với giá trị đang lưu. Database không làm việc kiểm tra này |
| U-3 | Nothing differs → no `UPDATE`, `updated_at` and `version` stay, no audit row; answer `200` with the current row | Không có gì khác → không chạy `UPDATE`, giữ nguyên `updated_at` và `version`, không ghi audit; trả `200` với dòng hiện tại |
| U-4 | Something differs → update only the changed fields; audit metadata lists only them, as `{ changes: { field: { from, to } } }` | Có thay đổi → chỉ sửa các trường đã đổi; metadata audit chỉ liệt kê các trường đó, dạng `{ changes: { field: { from, to } } }` |
| U-5 | For tables with `version` (§5), the version is checked first: a stale version → `VERSION_CONFLICT`, even if nothing differs | Với bảng có `version` (§5), kiểm tra version trước: version cũ → `VERSION_CONFLICT`, kể cả khi không có gì khác |
| U-6 | An endpoint row in 03–06 may state a stricter rule for a state change (for example `INVALID_STATE`); that rule wins | Một endpoint trong 03–06 có thể quy định chặt hơn cho việc đổi trạng thái (ví dụ `INVALID_STATE`); khi đó theo quy định của endpoint |

**Why / Lý do:** audit rows are never changed or deleted, so a row for a save that changed nothing would stay in the history forever and mislead; `updated_at` must show the last real change. / Dòng audit không bao giờ bị sửa hay xóa, nên một dòng cho lần lưu không đổi gì sẽ nằm mãi trong lịch sử và gây hiểu sai; `updated_at` phải cho biết lần sửa thật gần nhất.
