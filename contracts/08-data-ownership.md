# 08 — Data ownership / Sở hữu dữ liệu (S02 → S01)

> Accepted by the Project Owner on 2026-12-05 as part of the [backend architecture](../apps/api/ARCHITECTURE.md). Prepared with S02 as input for [09-router-groups.md](09-router-groups.md). / Project Owner duyệt ngày 2026-12-05 cùng kiến trúc backend. Soạn bằng S02, làm đầu vào cho 09.

**EN:** Which backend module owns each of the 33 tables, which endpoints write it, and what the router design must respect. Sources: migrations `000`–`007` and contracts `03`–`06`, [io/](io/README.md).

**VI:** Mỗi bảng trong 33 bảng thuộc module backend nào, endpoint nào ghi, và thiết kế router phải tôn trọng điều gì. Nguồn: migration `000`–`007` và contract `03`–`06`, [io/](io/README.md).

**Rule / Quy tắc:** only the owner module writes its tables; other modules call a participant of the owner and pass the current transaction. Reading another module's tables is allowed only as listed in READ-01 to READ-03 of [ARCHITECTURE.md](../apps/api/ARCHITECTURE.md); otherwise through its public query. / Chỉ module sở hữu được ghi bảng; module khác gọi participant và truyền transaction đang mở. Chỉ được đọc bảng của module khác theo READ-01 đến READ-03; còn lại đi qua public query.

## 1. Tables by module / Bảng theo module

"Other readers" lists other modules that use the data. Only READ-01 to READ-03 read with SQL; every other use goes through a function in the owner's `index.ts` (query, participant, or the `Access` of the membership check), as MOD-04 requires and the architecture test checks (corrected 2026-12-23). / "Module khác đọc" liệt kê module khác có dùng dữ liệu. Chỉ READ-01 đến READ-03 đọc bằng SQL; mọi trường hợp khác đi qua hàm trong `index.ts` của module sở hữu (query, participant, hoặc `Access` của bước kiểm tra thành viên), đúng MOD-04 và được test kiến trúc kiểm tra (sửa 2026-12-23).

### `auth`

| Table | Written by / Endpoint ghi | Other readers / Module khác đọc | Must know EN | Cần biết VI |
|---|---|---|---|---|
| `users` | ID-05, ID-07, OR-01, IV-05 | `organizations` (SQL, READ-01); `recruitment`, `interviews` (names, through `organizations` `findMemberSummaries` / tên, qua hàm của `organizations`) | Global, no `organization_id`; never return `password_hash` | Dùng chung, không có `organization_id`; không trả `password_hash` |
| `user_sessions` | ID-01, ID-02, ID-05, OR-01, IV-05 | — | Read on every signed-in request; only the hash is stored | Đọc ở mọi request đã đăng nhập; chỉ lưu hash |
| `user_tokens` | ID-04, ID-05, ID-06, ID-07 | — | Single use; lock before use | Dùng một lần; khóa trước khi dùng |

### `organizations`

| Table | Written by / Endpoint ghi | Other readers / Module khác đọc | Must know EN | Cần biết VI |
|---|---|---|---|---|
| `organizations` | OR-01, OR-02, OR-05 | `auth`, `billing` (through functions or `Access`, no SQL / qua hàm hoặc `Access`, không dùng SQL) | Tenant root; slug never changes | Gốc của tenant; slug không đổi |
| `organization_memberships` | OR-01, OR-02, MB-02, MB-04, IV-05 | every module, through `Access` (membership check) and `findMemberSummaries`; no SQL outside `organizations` / mọi module, qua `Access` và `findMemberSummaries`; không dùng SQL ngoài `organizations` | Read on every `/o` request; lock rows in ID order | Đọc ở mọi request `/o`; khóa theo thứ tự ID |
| `invitations` | IV-02, IV-03, IV-05, IV-06 | — | Three endpoints work without membership | Ba endpoint dùng khi chưa là thành viên |
| `billing_access_grants` | none / không có | — | Not used in V1: billing is the Org Owner's only (T4-2a, 2026-12-15); the API role has no privilege on it | Không dùng trong V1: chỉ Org Owner quản lý billing; role API không có quyền trên bảng |
| `organization_suspensions` | no endpoint / không có | — | Written by a platform script; read by OR-06 | Script của nền tảng ghi; OR-06 đọc |
| `organization_roles` | no endpoint / không có | — | Fixed by migration `007` | Cố định trong migration `007` |
| `permissions` | no endpoint / không có | — | Seed only | Chỉ seed ghi |
| `role_permissions` | no endpoint / không có | — | Seed only; can be cached in memory | Chỉ seed ghi; có thể giữ trong bộ nhớ |

### `recruitment`

| Table | Written by / Endpoint ghi | Other readers / Module khác đọc | Must know EN | Cần biết VI |
|---|---|---|---|---|
| `jobs` | JB-02, JB-04, JB-05, JB-07 | `interviews` | `version` | `version` |
| `job_assignments` | JB-02, JB-06 | `interviews` | Decides what a Hiring Manager sees | Quyết định Hiring Manager thấy gì |
| `candidates` | CD-02, CD-04, CD-05, CD-06 | `interviews` | `version`; personal data | `version`; dữ liệu cá nhân |
| `candidate_files` | CF-01, CF-03 | — | File bytes live outside the database | Nội dung file nằm ngoài database |
| `pipeline_stages` | OR-01, OR-02, PL-02, PL-03, PL-04, PL-05 | — | Created together with the organization | Tạo cùng lúc với tổ chức |
| `applications` | AP-02, AP-04, AP-05, AP-06, AP-07, AP-08, AP-09; JB-05, JB-07 (T5-20, T5-21, T5-19c) | `interviews` | `version`; stage and status change in one `UPDATE` | `version`; đổi stage và status trong một `UPDATE` |
| `application_stage_history` | AP-02, AP-04, AP-05, AP-06, AP-08, AP-09; JB-05, JB-07 (T5-20, T5-21, T5-19c) | — | Insert only | Chỉ thêm |

### `interviews`

| Table | Written by / Endpoint ghi | Other readers / Module khác đọc | Must know EN | Cần biết VI |
|---|---|---|---|---|
| `interviews` | IN-02, IN-04, IN-06, IN-07 | `recruitment` (next interview, dashboard) | `version`; IN-02 locks the application | `version`; IN-02 khóa hồ sơ |
| `interview_participants` | IN-02, IN-05 | `recruitment` (what an Interviewer sees / phạm vi của Interviewer) | Decides what an Interviewer sees; reuse the same row | Quyết định Interviewer thấy gì; dùng lại cùng dòng |
| `interview_feedback` | FB-02, FB-03 | — | Final after submission | Gửi rồi không sửa được |

### `billing`

| Table | Written by / Endpoint ghi | Other readers / Module khác đọc | Must know EN | Cần biết VI |
|---|---|---|---|---|
| `plans` | no endpoint / không có | — | Platform script; global | Script của nền tảng; dùng chung |
| `plan_entitlements` | no endpoint / không có | — | Platform script; global | Script của nền tảng; dùng chung |
| `subscriptions` | SB-02, SB-04, SB-05, SB-06, WH-01, WH-02 | plan check / bước kiểm tra gói | `version`; lock it first in every billing transaction | `version`; luôn khóa trước tiên trong mọi transaction billing |
| `subscription_entitlements` | SB-02, SB-06, WH-01, WH-02 | plan check / bước kiểm tra gói | Copied from the plan | Chụp lại từ gói |
| `subscription_changes` | SB-04, SB-05, WH-01, WH-02 | — | Also applied by a timed job | Tác vụ định kỳ cũng áp dụng |
| `overdue_extensions` | no endpoint / không có | — | Written by a timed job | Tác vụ định kỳ ghi |
| `invoices` | SB-02, SB-03, SB-04, SB-05, WH-01, WH-02 | — | One unpaid invoice per subscription | Một hóa đơn chưa trả mỗi subscription |
| `invoice_items` | SB-02, SB-03, SB-04 | — | Not changed later | Không sửa về sau |
| `payment_attempts` | PY-01, WH-01, WH-02 | — | Never call the provider inside a transaction | Không gọi cổng thanh toán trong transaction |
| `idempotency_records` | SB-02, SB-03, SB-04, SB-05, PY-01 | — | Written by the use case in its own transaction, not by middleware. Cases: [06](06-subscription-payment.md) | Use case ghi trong transaction của mình, không phải middleware. Các trường hợp: [06](06-subscription-payment.md) |
| `payment_provider_events` | WH-01, WH-02 | — | No `organization_id`; checked by signature | Không có `organization_id`; kiểm tra bằng chữ ký |

### `audit` (no router in V1 / V1 không có router)

| Table | Written by / Endpoint ghi | Other readers / Module khác đọc | Must know EN | Cần biết VI |
|---|---|---|---|---|
| `audit_logs` | every endpoint marked **AU** / mọi endpoint có **AU** | — | Insert only. The calling use case decides when and what; `audit` writes it in the caller's transaction | Chỉ thêm. Use case gọi quyết định khi nào và nội dung; `audit` ghi trong transaction của nơi gọi |

`shared/` owns no table. / `shared/` không sở hữu bảng nào.

## 2. Writes that cross modules / Thao tác ghi qua nhiều module

| Endpoint | Owner / Module chính | Also writes / Ghi thêm | One transaction / Một transaction |
|---|---|---|---|
| OR-01 | `organizations` | `auth`: user, session · `recruitment`: 7 stages | Yes / Có |
| OR-02 | `organizations` | `recruitment`: 7 stages | Yes / Có |
| IV-05 | `organizations` | `auth`: user, session | Yes / Có |

**EN:** These three are the only ones. Every other endpoint writes one module, plus audit. This supports one router group per module.

**VI:** Chỉ có ba trường hợp này. Mọi endpoint khác chỉ ghi một module, cộng thêm audit. Đây là căn cứ để chia router theo module.

## 3. What the router design must respect / Thiết kế router phải tôn trọng

| # | EN | VI |
|---|---|---|
| R1 | Every query on tenant data is limited by the organization from the membership, never from the request | Mọi truy vấn dữ liệu tenant giới hạn theo tổ chức lấy từ membership, không lấy từ request |
| R2 | Session, membership, role, permissions and grants are read once per request, before the handler | Session, membership, role, quyền, grant đọc một lần mỗi request, trước handler |
| R3 | Three kinds of caller: not a member yet, member, payment provider. They need different checks | Ba loại người gọi: chưa là thành viên, thành viên, cổng thanh toán. Mỗi loại cần bước kiểm tra khác nhau |
| R4 | A suspended organization reaches only OR-06; an organization without a plan reaches only `/o/me` and billing | Tổ chức bị tạm ngưng chỉ vào được OR-06; tổ chức chưa có gói chỉ vào được `/o/me` và billing |
| R5 | Grace, expiry, scheduled plan changes and upgrade invoices past due need a timed job, not a router | Ân hạn, hết hạn, đổi gói theo lịch và hóa đơn nâng gói quá hạn cần tác vụ định kỳ, không phải router |
| R6 | Plans and suspensions are managed by platform scripts in V1, so they have no write routes | V1 quản lý gói và tạm ngưng bằng script của nền tảng nên không có route ghi |
