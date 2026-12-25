# I/O Contract: FE, BE, DB / Contract đầu vào, đầu ra: FE, BE, DB

`contracts/io/`

> `artifact_status: DRAFT` — prepared on 2026-12-04, awaiting Project Owner approval. Does not authorize implementation. / Soạn ngày 2026-12-04, chờ Project Owner duyệt. Không cho phép triển khai.

**EN:** For every endpoint: what each side receives and what it must hand over. Files `03`–`06` in the parent folder keep the permissions and business rules; if they disagree with this folder, stop and report it.

**VI:** Với từng endpoint: mỗi bên nhận gì và phải giao gì. Quyền và quy tắc nghiệp vụ nằm ở file `03`–`06` của thư mục cha; nếu hai nơi khác nhau thì dừng và báo lại.

## Catalog / Danh mục

| # | File | EN | VI |
|---|---|---|---|
| #1 | [identity-organization.md](identity-organization.md) | ID, OR, MB, IV | Đăng nhập, tổ chức, thành viên, lời mời |
| #2 | [recruitment.md](recruitment.md) | JB, CD, CF, AP, PL, DB | Việc làm, ứng viên, hồ sơ, pipeline, dashboard |
| #3 | [interview.md](interview.md) | IN, FB | Phỏng vấn, đánh giá |
| #4 | [billing.md](billing.md) | PN, SB, NV, PY, WH | Gói, hóa đơn, thanh toán |

## The four flows / Bốn luồng

| Column / Cột | From → To | EN | VI |
|---|---|---|---|
| **1. FE → BE** | Request | Path, query, body sent by the screen | Path, query, body màn hình gửi |
| **2. BE → DB** | SQL input | Rows read, locked or written, after BE has checked and completed the data | Dòng được đọc, khóa, ghi sau khi BE đã kiểm tra và bổ sung |
| **3. DB → BE** | SQL output | Rows returned, and constraint errors BE must handle | Dòng trả về và lỗi constraint BE phải xử lý |
| **4. BE → FE** | Response | HTTP status and `data`, or specific errors | HTTP status và `data`, hoặc lỗi riêng |

## Duties of each side / Nghĩa vụ từng bên

| Side / Bên | Input it can trust / Đầu vào được tin | Output it guarantees / Đầu ra phải đảm bảo |
|---|---|---|
| FE | `data` and `error.code` from BE / từ BE | Only the listed fields, correct types; `version` returned as received / Chỉ gửi trường được liệt kê, đúng kiểu; gửi lại `version` đã nhận |
| BE | Nothing from FE until validated; session and membership from DB / Không tin gì từ FE trước khi kiểm tra; session, membership lấy từ DB | To DB: `organization_id` from the membership, parameterized values, one transaction where marked. To FE: only listed fields / Cho DB: `organization_id` lấy từ membership, dùng tham số, một transaction khi có ghi. Cho FE: chỉ trường được liệt kê |
| DB | Values that BE validated; still checks keys, uniqueness and value rules / Giá trị BE đã kiểm tra; DB vẫn kiểm tra khóa, tính duy nhất, giá trị | Whole transaction or nothing; stable constraint names / Trọn transaction hoặc không gì; tên constraint ổn định |

## Notation / Ký hiệu

- `name` required, `name?` optional, `T\|null` may be empty, `T[]` list. `uuid`, `time` (ISO 8601 UTC), `int`, `money` (integer VND). / `name` bắt buộc, `name?` tùy chọn, `T\|null` có thể trống, `T[]` danh sách.
- `/o` = `/api/v1/orgs/{orgSlug}`; other paths start at `/api/v1`. / Đường dẫn khác bắt đầu từ `/api/v1`.
- `org`, `me` = organization and membership ID that BE takes from the session check, never from the request. / ID tổ chức và membership do BE lấy khi kiểm tra session, không lấy từ request.
- **TX** one transaction / một transaction. **+audit** insert `audit_logs` in the same transaction / ghi `audit_logs` cùng transaction. **IK** header `Idempotency-Key` required / bắt buộc. **LOCK** `SELECT ... FOR UPDATE`.
- **[006]**, **[007]**: needs that database proposal / cần đề xuất database đó.

## Common to every endpoint / Chung cho mọi endpoint

| Flow / Luồng | Content / Nội dung |
|---|---|
| FE → BE | Session cookie (browser sends it), JSON body; `Origin` on writes / Cookie session do trình duyệt gửi, body JSON; `Origin` khi ghi |
| BE → DB, before `/o` endpoints / trước endpoint `/o` | Session by `token_hash` → user → membership by slug → role permissions / Session → user → membership theo slug → quyền của role (no billing grant since T4-2a / không còn grant billing từ T4-2a) |
| DB → BE | `{ userId, membershipId, organizationId, role, organizationStatus, permissions }` |
| BE → FE | Success / thành công: `{ data }`, lists / danh sách: `{ data, page: { nextCursor } }`. Failure / lỗi: `{ error: { code, message, fields?, requestId } }` |
| Possible errors everywhere / Lỗi có thể gặp ở mọi nơi | `MALFORMED_REQUEST`, `PAYLOAD_TOO_LARGE`, `UNAUTHENTICATED`, `NOT_FOUND`, `ORGANIZATION_SUSPENDED`, `SUBSCRIPTION_REQUIRED`, `PERMISSION_DENIED`, `VALIDATION_FAILED`, `INTERNAL_ERROR`. Not repeated below / Không lặp lại bên dưới |
| Update with `version` / Cập nhật có `version` | `UPDATE ... WHERE organization_id=org AND id AND version` → 0 rows → `VERSION_CONFLICT` |

Lists accept `limit?` (1–100, default 25) and `cursor?`, except where noted. / Danh sách nhận `limit?`, `cursor?`, trừ khi có ghi chú.

A terminated organization answers `NOT_FOUND` (proposal); a suspended one answers `ORGANIZATION_SUSPENDED`, except OR-06 for the Org Owner. Neither returns business data (Q-08, decided 2026-12-04). / Tổ chức bị chấm dứt trả `NOT_FOUND` (đề xuất); bị tạm ngưng trả `ORGANIZATION_SUSPENDED`, trừ OR-06 cho Org Owner. Cả hai đều không trả dữ liệu nghiệp vụ.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-04 | All endpoints / Mọi endpoint | `NOT_STARTED` | Claude Code | Contract text only; no code / Chỉ có tài liệu; chưa có code |
| 2026-12-10 | ID-01, ID-02 in `identity-organization.md` | `DRAFT` | Claude Code, recording Project Owner decisions / ghi quyết định của Project Owner | T2-1: sign-out always `204`; Q-02: `RATE_LIMITED` after the V1 deployment / Đăng xuất luôn `204`; `RATE_LIMITED` sau khi triển khai V1 |
