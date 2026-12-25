# Backend architecture / Kiến trúc backend

> Built step by step with the Project Owner. A section is added only after it is accepted. / Xây từng bước cùng Project Owner. Mỗi mục chỉ được thêm sau khi duyệt.

| Step / Bước | Content / Nội dung | Status / Trạng thái |
|---:|---|---|
| 1 | Request flow and dependencies / Luồng request và phụ thuộc (§1–2) | `ACCEPTED`, 2026-12-04; corrected / chỉnh lại 2026-12-05 |
| 2 | Folders, names, rules between parts / Thư mục, tên, quy tắc gọi nhau (§3–6) | `ACCEPTED`, 2026-12-05 |
| 3 | Shared parts: configuration, database, errors / Phần dùng chung (§7) | `ACCEPTED`, 2026-12-05 |
| 4 | Middleware of zones A, B, C / Middleware theo vùng A, B, C (§8) | `ACCEPTED`, 2026-12-05 |
| 5 | 17 routers and server start / 17 router và khởi động server (§9) | `ACCEPTED`, 2026-12-06 |
| 6 | Tests and Codex review / Test và Codex review | Closed / Đã đóng, 2026-12-09: T1 accepted by the Project Owner without Codex review; automated tests deferred (WF-05) / Project Owner nghiệm thu T1, không qua Codex review; hoãn test tự động (WF-05) |

Decisions by the Project Owner. The code in `src/` follows steps 1 to 5 and has no feature yet. T1 was accepted by the Project Owner on 2026-12-09; it has no automated test and no independent review, so its `work_status` stays `DRAFT`. / Quyết định của Project Owner. Code trong `src/` theo bước 1 đến 5, chưa có tính năng. Project Owner nghiệm thu T1 ngày 2026-12-09; chưa có test tự động và chưa có review độc lập nên `work_status` vẫn là `DRAFT`.

## 1. Request flow / Luồng request

This is the order **at run time**, not the rule for imports (section 2). / Đây là thứ tự **lúc chạy**, không phải quy tắc `import` (mục 2).

```
HTTP Request → Middleware → Router → Controller → Service → Repository → PostgreSQL
HTTP Response ← Controller ← Service ← Repository ←
Any error / Mọi lỗi → error handler / bộ xử lý lỗi → HTTP Response
```

| Layer / Lớp | Does EN | Must not EN | Làm | Không làm |
|---|---|---|---|---|
| Middleware | Session, membership, suspension, plan, permission, `Origin`; provider signature in zone B | Rules of one feature | Session, thành viên, tạm ngưng, gói, quyền, `Origin`; chữ ký cổng thanh toán ở vùng B | Nghiệp vụ của từng tính năng |
| Router | Connects a path to a controller; states the permission | Read data; call a service or SQL | Nối đường dẫn với controller; khai báo quyền | Đọc dữ liệu; gọi service hoặc SQL |
| Controller | Checks the input format, calls one use case, chooses status and response | Business decisions; SQL; own a transaction | Kiểm tra định dạng đầu vào, gọi một use case, chọn mã HTTP và dữ liệu trả về | Quyết định nghiệp vụ; SQL; sở hữu transaction |
| Service | Implements use cases: data scope, states, plan limits, transaction boundary | Know HTTP; write SQL | Triển khai use case: phạm vi dữ liệu, trạng thái, giới hạn gói, ranh giới transaction | Biết về HTTP; viết SQL |
| Repository | SQL; tenant data always limited to the organization | Business decisions; open a transaction | SQL; dữ liệu tenant luôn giới hạn theo tổ chức | Quyết định nghiệp vụ; mở transaction |
| Database | Rejects wrong data even when the code has a mistake | Replace the checks of the service | Chặn dữ liệu sai, kể cả khi code có lỗi | Thay thế kiểm tra ở service |

## 2. Dependencies in the code / Phụ thuộc trong code

| Part / Thành phần | May import / Được import | Must not import / Không được import |
|---|---|---|
| `app.ts` | Routers, middleware and injected participants or queries from each module's `index.ts` / Router, middleware, participant hoặc query cần nối từ `index.ts` | Files inside a module / File bên trong module |
| Router | Controller, permission middleware | Service, repository |
| Middleware | Service of its resource, `index.ts` of other modules | Repository, controller |
| Controller | Service, schemas, `shared/http`, request context helpers (`getSession`, `getAccess`) | Repository, `pg` |
| Service | Own repositories, participants, queries, `audit`, `shared/database`, `shared/errors` | Express, `shared/http`, router, controller |
| Participant, query | Own repositories, `shared/errors`, types of `shared/database` | Use cases, Express, `withTransaction` |
| Repository | Types of `shared/database` | Every layer above / Mọi lớp phía trên |
| `shared/` | Libraries, itself, the type of `config.ts` / Thư viện, chính nó, kiểu của `config.ts` | Modules |

Modules depend in one direction. A module may use those to its left. / Module phụ thuộc một chiều. Module chỉ được dùng các module bên trái.

```
auth, audit  ←  organizations  ←  billing  ←  recruitment  ←  interviews
```

**EN:** Two cases need a module on the right, which would be a circle: creating an organization needs the default stages of `recruitment` (T3, Project Owner 2026-12-09), and invitations need the member capacity of `billing` (`getMemberCapacity`: plan active and `members.max`, T4-3, Project Owner 2026-12-20). In both, `organizations` states the function it needs and `app.ts` passes it in; every import still goes through the module's `index.ts`. A third case needs a Project Owner decision and a review of the module borders.

**VI:** Hai trường hợp cần module bên phải, nếu gọi thẳng sẽ thành vòng: tạo tổ chức cần stage mặc định của `recruitment` (T3, Project Owner 2026-12-09), và lời mời cần sức chứa thành viên của `billing` (`getMemberCapacity`: gói còn hiệu lực và `members.max`, T4-3, Project Owner 2026-12-20). Cả hai, `organizations` chỉ khai báo hàm cần, còn `app.ts` truyền vào; mọi import vẫn đi qua `index.ts` của module. Trường hợp thứ ba cần Project Owner quyết định và xem lại ranh giới module.

**EN:** Each wiring is added in its task, T3 (OR-01, OR-02) and T4 (IV-02, IV-05), which is therefore allowed to change `app.ts` once (Project Owner, 2026-12-09 and 2026-12-20).

**VI:** Mỗi phần nối được thêm trong task của nó, T3 (OR-01, OR-02) và T4 (IV-02, IV-05), vì vậy mỗi task được sửa `app.ts` một lần (Project Owner, 2026-12-09 và 2026-12-20).

## 3. Folders and names / Thư mục và tên

```
apps/api/src/
  server.ts  app.ts  config.ts
  shared/        database/  http/  errors.ts  logger.ts  dependencies.ts
  modules/
    <module>/
      index.ts                    the only door for other parts / cửa duy nhất cho nơi khác
      <resource>/
        <resource>.routes.ts      Router
        <resource>.controller.ts  Controller
        <resource>.schemas.ts     input format, used by the controller / định dạng đầu vào
        <resource>.service.ts     use case entry points; never in index.ts / không đưa ra index.ts
        <resource>.participant.ts transaction participants / hàm tham gia transaction
        <resource>.query.ts       reads for other modules / hàm đọc cho module khác
        <resource>.repository.ts  SQL
        <resource>.middleware.ts  for session, access, plan-access / cho ba phần này
        <resource>.types.ts       shared types of the resource / kiểu dùng chung
```

Create a file only when it is needed. / Chỉ tạo file khi cần.

| Module | Resources / Tài nguyên |
|---|---|
| `auth` | `sign-in`, `session`, `users` (added in T2, Project Owner 2026-12-10: account reads; `users.query.ts` serves other modules / thêm ở T2: đọc tài khoản; `users.query.ts` phục vụ module khác). T3 adds `users.participant.ts` (create an account in the caller's transaction) and `users.password.ts` (Argon2id hashing, run before a transaction); T4 adds `markEmailVerified`, `findAccountIdByEmail` and `readOptionalSession` (public routes that recognise a signed-in caller, IV-05) / T3 thêm `users.participant.ts` và `users.password.ts`; T4 thêm `markEmailVerified`, `findAccountIdByEmail` và `readOptionalSession` (route công khai nhận ra người đã đăng nhập, IV-05) |
| `audit` | files directly in the module; no router in V1 / file nằm ngay trong module; V1 không có router |
| `organizations` | `organization`, `members`, `invitations`, `access`, `me`. T5 adds `members.query.ts` (`findMemberSummaries`: names and statuses of memberships for `recruitment`, which may not read `organization_memberships` or `users`, MOD-04) and `organization.participant.ts` (`lockOrganizationRow`: locks the organization row in the caller's transaction for the open-job limit) / T5 thêm `members.query.ts` (tên và trạng thái thành viên cho `recruitment`, vì module này không được đọc hai bảng đó) và `organization.participant.ts` (khóa dòng tổ chức trong transaction của nơi gọi, cho giới hạn job mở) |
| `billing` | `subscription`, `invoices`, `payments`, `plan-access`; `billing.routes.ts` in the module folder serves the first three / phục vụ ba tài nguyên đầu. T5 adds `getOpenJobLimit` (`jobs.open.max`) to `plan-access/entitlements.query.ts`; `recruitment` imports it through `billing/index.ts`, the allowed direction, so no `app.ts` wiring (T5-1a). T6 adds `getFileStorageLimit` (`candidate_files.storage_mb`) the same way (T6-9) / T5 thêm `getOpenJobLimit`; `recruitment` import qua `index.ts` của billing, đúng chiều, không nối qua `app.ts`. T6 thêm `getFileStorageLimit` theo cùng cách |
| `recruitment` | `jobs`, `candidates`, `applications`, `pipeline-stages`, `dashboard`. T6: `candidates` also holds the files of CF-01..CF-04: `candidate-files.storage.ts` (storage interface, local-disk driver, signed links; T6-5, T6-6) and `candidate-files.content.ts` (type check, file names; T6-7), like `invitation.mailer.ts` in `invitations`. The storage is created by the router from `config`, so `shared/` is unchanged. T7: `applications` and `dashboard` reuse the scope SQL of `jobs` (`scopeCondition`) and `candidates` (`applicationInScope`, `scopeParams`) inside the module; they read `interviews` and `interview_participants` only (READ-03) / T6: `candidates` chứa luôn phần file: interface lưu trữ, driver đĩa cục bộ, link có chữ ký; kiểm tra loại file, tên file. Router tạo storage từ `config`, nên `shared/` không đổi. T7: `applications` và `dashboard` dùng lại SQL phạm vi của `jobs` và `candidates` trong cùng module; chỉ đọc hai bảng phỏng vấn (READ-03) |
| `interviews` | `interviews`, `feedback` |

Files and folders: `kebab-case`. Functions: `camelCase`. Types: `PascalCase`. Columns become `camelCase` in the repository. / File, thư mục: `kebab-case`. Hàm: `camelCase`. Kiểu: `PascalCase`. Tên cột đổi sang `camelCase` tại repository.

**Middleware** lives where its meaning belongs: request ID, `Origin` and errors in `shared/http`; session in `auth`; membership, suspension and permission in `organizations/access`; plan in `billing/plan-access`. `app.ts` decides the order. / **Middleware** đặt theo ý nghĩa: mã request, `Origin`, lỗi ở `shared/http`; session ở `auth`; thành viên, tạm ngưng, quyền ở `organizations/access`; gói ở `billing/plan-access`. `app.ts` quyết định thứ tự.

## 4. Transactions / Transaction

| Term / Khái niệm | Responsibility EN | Trách nhiệm VI | Transaction |
|---|---|---|---|
| Use case entry point (`*.service.ts`) | Completes one business goal; called by a controller | Hoàn thành một mục tiêu nghiệp vụ; controller gọi | May open one, when several changes must be atomic or a lock is needed / Có thể mở, khi nhiều thay đổi phải nguyên tử hoặc cần khóa |
| Participant (`*.participant.ts`) | Does one part of another use case | Làm một phần của use case khác | Must receive the current `Transaction` / Bắt buộc nhận `Transaction` hiện tại |
| Transaction manager (`withTransaction`) | Connection, `BEGIN`, `COMMIT`, `ROLLBACK` | Kết nối, `BEGIN`, `COMMIT`, `ROLLBACK` | Runs the lifecycle, knows no business rule / Thực thi vòng đời, không biết nghiệp vụ |

Three mechanisms for three problems / Ba cơ chế cho ba vấn đề:

| Mechanism / Cơ chế | Solves EN | Giải quyết VI |
|---|---|---|
| `ROLLBACK` | Undoes the changes of a failed transaction | Khôi phục thay đổi của transaction thất bại |
| `SELECT ... FOR UPDATE` | Controls competition between transactions on the same rows | Kiểm soát cạnh tranh giữa các transaction trên cùng dòng |
| `version` | Detects that data changed since it was read | Phát hiện dữ liệu đã đổi kể từ lúc đọc |

**A swallowed error is not caught by the tools.** If a participant fails in application code and the error is caught and ignored, the transaction commits incomplete data. Only rule TX-04 and review prevent this. If a SQL statement failed, PostgreSQL answers `COMMIT` with `ROLLBACK` and no error; the transaction manager turns this into an error (TX-06). / **Công cụ không bắt được lỗi bị nuốt.** Nếu participant lỗi ở tầng ứng dụng mà lỗi bị bỏ qua, transaction vẫn commit dữ liệu thiếu. Chỉ TX-04 và review ngăn được. Nếu câu SQL đã lỗi, PostgreSQL trả lời `COMMIT` bằng `ROLLBACK` mà không báo lỗi; transaction manager biến nó thành lỗi (TX-06).

## 5. Rules / Quy tắc

| ID | Rule EN | Quy tắc VI | Checked by / Kiểm tra bằng |
|---|---|---|---|
| TX-01 | The use case sets the transaction boundary | Use case xác định ranh giới transaction | Review |
| TX-02 | The transaction manager owns connection and lifecycle | Transaction manager quản lý kết nối và vòng đời | Architecture test (step 6) / Test kiến trúc |
| TX-03 | A participant must receive a `Transaction` | Participant bắt buộc nhận `Transaction` | TypeScript |
| TX-04 | An error that makes the use case fail must reach the transaction manager. Catch it only with a valid recovery after which every invariant still holds | Lỗi làm use case thất bại phải tới transaction manager. Chỉ `catch` khi có phục hồi hợp lệ và kết quả vẫn đúng mọi invariant | Review, tests of the use case |
| TX-05 | No external provider call inside a transaction | Không gọi dịch vụ ngoài trong transaction | Review |
| TX-06 | Report success only after PostgreSQL confirmed `COMMIT` | Chỉ báo thành công khi PostgreSQL xác nhận `COMMIT` | Transaction manager |
| MOD-01 | Use another module only through its `index.ts` | Chỉ dùng module khác qua `index.ts` | Architecture test |
| MOD-02 | Only the owner writes a table ([08](../../contracts/08-data-ownership.md)) | Chỉ module sở hữu được ghi bảng | Architecture test |
| MOD-03 | No circle between modules | Không phụ thuộc vòng giữa các module | Architecture test |
| MOD-04 | Read tables of another module only as listed below; otherwise use its `*.query.ts` | Chỉ đọc bảng module khác theo danh sách bên dưới; còn lại dùng `*.query.ts` | Architecture test |
| MOD-05 | An entry point does not call another entry point; shared work becomes a participant | Entry point không gọi entry point khác; phần chung tách thành participant | Review, partly architecture test |
| SHR-01 | `shared/` follows section 6 | `shared/` theo mục 6 | Review, partly architecture test |
| EXT-01 | Important external effects have a way to retry | Tác động ra ngoài quan trọng có cách thử lại | Review |
| EXT-02 | Payment state changes are idempotent | Chuyển trạng thái thanh toán phải idempotent | Unique rules, row locks, tests |

**Architecture tests / Test kiến trúc:** deferred on 2026-12-09 (WF-05), restarted on 2026-12-14 (WF-06). The rules marked "Architecture test" (MOD-01 to MOD-04, SHR-01, TX-02) run in `pnpm test` from [tests/architecture/rules.ts](tests/architecture/rules.ts): `TABLE_OWNER` follows [08](../../contracts/08-data-ownership.md), `ALLOWED_READS` follows READ-01 to READ-03 below. Changing either list needs a Project Owner decision. / Hoãn ngày 2026-12-09 (WF-05), bật lại ngày 2026-12-14 (WF-06). Các quy tắc ghi "Architecture test" chạy trong `pnpm test` từ `rules.ts`: `TABLE_OWNER` theo contract 08, `ALLOWED_READS` theo READ-01 đến READ-03 bên dưới. Muốn đổi một trong hai danh sách phải có quyết định của Project Owner.

**Allowed reads across modules / Đọc chéo module được phép** (read only, in the repository / chỉ đọc, trong repository):

| ID | Module | Reads / Đọc | Why EN | Lý do VI |
|---|---|---|---|---|
| READ-01 | `organizations` | `users`: ID, email, display name | Search members by name with paging | Tìm thành viên theo tên, có phân trang |
| READ-02 | `interviews` | `jobs`, `job_assignments`, `applications`, `candidates` | A Hiring Manager sees only interviews of assigned jobs | Hiring Manager chỉ thấy phỏng vấn của job được giao |
| READ-03 | `recruitment` | `interviews`, `interview_participants` | An Interviewer sees only jobs and applications of own interviews; next interview; dashboard | Interviewer chỉ thấy job, hồ sơ của buổi mình tham gia; buổi kế tiếp; dashboard |

READ-02 and READ-03 tie two modules to each other's tables. If more exceptions are needed there, review the border between them. / READ-02 và READ-03 làm hai module phụ thuộc bảng của nhau. Nếu cần thêm ngoại lệ ở đây, hãy xem lại ranh giới.

**EXT-01 in V1:** payments keep their state in `payment_attempts` and `payment_provider_events` and can be processed again. A failed invitation email is sent again by a person ("Invite again"); there is no queue table. / Thanh toán lưu trạng thái trong hai bảng này nên xử lý lại được. Email lời mời gửi lỗi thì người dùng bấm "Invite again"; chưa có bảng hàng đợi.

## 6. What may enter `shared/` / Điều kiện vào `shared/`

All five / Đủ cả năm:

1. No business meaning. / Không có nghiệp vụ.
2. Owns no table. / Không sở hữu bảng.
3. Imports no module. / Không `import` module.
4. Needed by the application frame, or used by at least two modules **now**. / Cần cho khung ứng dụng, hoặc **đang** có ít nhất hai module dùng.
5. A clear name and purpose; no `utils.ts` or `helpers.ts`. / Tên và mục đích rõ; không có `utils.ts`, `helpers.ts`.

When unsure, keep it in the module. A new entry is named in the task's plan. / Chưa chắc thì để trong module. Mục mới phải nêu trong kế hoạch của task.

## 7. Shared parts / Phần dùng chung

| File | Purpose EN | Mục đích VI |
|---|---|---|
| `config.ts` | Checks the environment at start. Missing or wrong: the server does not start, and the message names the variable, never its value | Kiểm tra biến môi trường khi khởi động. Thiếu hoặc sai: server không chạy, thông báo chỉ nêu tên biến, không in giá trị |
| `shared/dependencies.ts` | Type of what every router receives: pool and configuration | Kiểu của thứ mọi router nhận: pool và cấu hình |
| `shared/errors.ts` | Error codes of contract 01 with their status; `AppError` | Mã lỗi của contract 01 kèm status; `AppError` |
| `shared/logger.ts` | One JSON line per event | Mỗi sự kiện một dòng JSON |
| `shared/database/database.ts` | Pool and transaction manager (section 4) | Pool và transaction manager (mục 4) |
| `shared/http/request-context.ts` | Request ID, `Cache-Control: no-store`, request log | Mã request, `Cache-Control: no-store`, log request |
| `shared/http/origin.ts` | Accepts writes only from `WEB_ORIGIN` | Chỉ nhận thao tác ghi từ `WEB_ORIGIN` |
| `shared/http/validation.ts` | `parseBody`, `parseQuery`, `parseId`; controllers use only their results | Controller chỉ dùng kết quả của ba hàm này |
| `shared/http/paging.ts` | Cursor paging of contract 01 §3 for every list (T4-10, added in T4) | Phân trang cursor cho mọi danh sách (T4-10, thêm ở T4) |
| `shared/http/error-handler.ts` | The only place that turns errors into responses | Nơi duy nhất đổi lỗi thành phản hồi |

**Environment / Biến môi trường:** `API_DATABASE_URL` (role `recruitflow_app`), `WEB_ORIGIN` and `SUPPORT_CONTACT` are required; `API_PORT` defaults to 3001, `NODE_ENV` to `development`. `DATABASE_URL` is only for the migration scripts. `SUPPORT_CONTACT` is RecruitFlow's support address or phone, shown to the Owner of a suspended organization (OR-06; Project Owner, 2026-12-10, T3-1). `DEV_MAIL_DIR` (optional) is where the development mailer writes invitation emails; production refuses to start until an email provider exists (T4-1, Q-02). `FILE_STORAGE_DIR` (optional, default `<system temp>/recruitflow-files`) is the folder of the local file storage; `FILE_URL_SECRET` (required, at least 32 characters) signs the 5-minute download links; production also refuses to start until an S3 storage driver exists (T6-5, T6-6, Q-11). / `API_DATABASE_URL`, `WEB_ORIGIN` và `SUPPORT_CONTACT` bắt buộc; `DATABASE_URL` chỉ dành cho script migrate. `SUPPORT_CONTACT` là email hoặc số điện thoại hỗ trợ của RecruitFlow, hiển thị cho Owner của tổ chức bị tạm ngưng (OR-06; Project Owner, 2026-12-10, T3-1). `DEV_MAIL_DIR` (không bắt buộc) là nơi mailer phát triển ghi email lời mời; production không khởi động cho tới khi có nhà cung cấp email (T4-1, Q-02). `FILE_STORAGE_DIR` (không bắt buộc) là thư mục kho file cục bộ; `FILE_URL_SECRET` (bắt buộc, ít nhất 32 ký tự) ký link tải 5 phút; production cũng không khởi động cho tới khi có driver S3 (T6-5, T6-6, Q-11).

**Database limits / Giới hạn database:** 10 connections; 5 s to get one; 10 s per statement; 10 s idle in a transaction. `BIGINT` becomes a number and is refused above the safe range. / 10 kết nối; chờ lấy kết nối 5 giây; mỗi câu SQL 10 giây; transaction để không 10 giây. `BIGINT` đổi thành số, từ chối nếu vượt mức an toàn.

| Error / Lỗi gốc | Response / Phản hồi |
|---|---|
| `AppError` | Its own code / Đúng mã đã nêu |
| Request that Express cannot read / Express không đọc được | `MALFORMED_REQUEST`; above 100 KB / quá 100 KB: `PAYLOAD_TOO_LARGE` |
| PostgreSQL `23505` | `DUPLICATE`. A service should name the field first; this is the safety net / Service nên nêu trường trước; đây là lưới an toàn |
| PostgreSQL `55000` | `INVALID_STATE` |
| Anything else, also CHECK and foreign keys / Mọi lỗi khác, kể cả CHECK và khóa ngoại | `INTERNAL_ERROR`; details only in the log / chi tiết chỉ ở log |

**Log:** time, request ID, method, path, status, duration. Never bodies, the part after `?`, cookies, passwords, tokens. For database errors only the code, constraint, table and code position, because PostgreSQL messages can repeat a user's value. / Không ghi nội dung gửi lên, phần sau `?`, cookie, mật khẩu, token. Lỗi database chỉ ghi mã, ràng buộc, bảng và vị trí code, vì thông báo của PostgreSQL có thể lặp lại dữ liệu người dùng.

## 8. Middleware of the zones / Middleware theo vùng

```
every request / mọi request → request ID, log
  ├─ B  /api/v1/webhooks           provider signature (task T11) / chữ ký cổng thanh toán
  ├─ Origin check, JSON body / kiểm tra Origin, đọc JSON
  ├─ A  /auth /me /organizations /invitations
  └─ C  /api/v1/orgs/:orgSlug
        1 session            → 401 UNAUTHENTICATED
        2 active membership  → 404 NOT_FOUND
        ── C1 suspension page / trang lý do tạm ngưng
        3 not suspended      → 403 ORGANIZATION_SUSPENDED
        ── C2 /me, plans, subscription, invoices, payments
        4 trial or plan      → 403 SUBSCRIPTION_REQUIRED
        ── C3 everything else / mọi phần còn lại
        5 permission of the route / quyền của route → 403 PERMISSION_DENIED
```

**Zone D / Vùng D** (Project Owner, 2026-12-12): not part of this application. A separate read-only process in [dev-inspect/](dev-inspect/README.md), started with `pnpm dev:inspect`, shows development data to Postman on `127.0.0.1`. It is outside `src/`, imports no module and is never deployed. / Không thuộc ứng dụng này. Tiến trình riêng, chỉ đọc, trong `dev-inspect/`, chạy bằng `pnpm dev:inspect`, cho Postman xem dữ liệu phát triển trên `127.0.0.1`. Nằm ngoài `src/`, không import module nào, không bao giờ triển khai.

| ID | Decision EN | Quyết định VI |
|---|---|---|
| S4-1 | The order above; each check protects everything below it | Thứ tự trên; mỗi bước bảo vệ mọi thứ bên dưới |
| S4-2 | A session ends after 8 hours unused and 7 days at most; it is extended at most every 5 minutes | Session hết hạn sau 8 giờ không dùng, tối đa 7 ngày; gia hạn tối đa 5 phút một lần |
| S4-3 | Not a member, unknown or terminated organization: the same `404`, so that outsiders cannot find out which companies use RecruitFlow | Không phải thành viên, tổ chức không tồn tại hoặc đã chấm dứt: cùng `404`, để người ngoài không dò được công ty nào dùng RecruitFlow |
| S4-4 | Plan access is decided by time: trial without grace; 3 days only for the first overdue period, once in the organization's life (P-1, 2026-12-10); none after a cancellation takes effect | Quyền dùng gói tính theo thời gian: dùng thử không có ân hạn; 3 ngày chỉ cho lần quá hạn đầu, một lần trong suốt đời tổ chức (P-1, 2026-12-10); không có sau khi hủy có hiệu lực |
| S4-5 | Membership, role and permissions are read from the database on every request; no cache until measured | Thành viên, role, quyền đọc từ database ở mỗi request; chưa dùng bộ nhớ đệm khi chưa đo |

- Controllers read the result with `getSession` and `getAccess`; `organizationId` always comes from there, never from the request. / Controller đọc kết quả qua hai hàm này; `organizationId` luôn lấy từ đây, không lấy từ request.
- Zone A is open by default: a route there that needs a signed-in user must say so. / Vùng A mở mặc định: route nào cần đăng nhập phải tự khai báo.
- Tried on 2026-12-05 with the restricted role on a temporary database: sessions, membership, suspension, twelve plan states, billing grants (removed on 2026-12-15, T4-2a), all C3 routers. / Đã thử ngày 2026-12-05 bằng role ít quyền trên database tạm.

## 9. Routers and server start / Router và khởi động server

**Mounting / Gắn router:** `app.ts` states once, at start, which router handles which path prefix and which checks run before it. Express then matches every request against it. / `app.ts` khai báo một lần lúc khởi động: tiền tố nào giao cho router nào, chạy sau bước kiểm tra nào. Express dùng bảng đó để khớp từng request.

| ID | Decision EN | Quyết định VI |
|---|---|---|
| S5-1 | `/me` requires a session where it is mounted, because every route in it does. The other zone A routers mix public and signed-in routes, so each route states it | `/me` bắt buộc đăng nhập ngay khi gắn, vì mọi route của nó đều cần. Các router vùng A khác có cả route công khai, nên từng route tự khai báo |
| S5-2 | The server does not start when the database cannot be reached | Server không khởi động khi không kết nối được database |
| S5-3 | `GET /health`: `200 { data: { status: 'ok' } }`, or `503 { data: { status: 'unavailable' } }` when the database fails. No session, no error details. Other endpoints keep `500 INTERNAL_ERROR` | `/health` trả 200 hoặc 503 khi database lỗi. Không cần đăng nhập, không lộ chi tiết lỗi. Endpoint khác vẫn trả `500 INTERNAL_ERROR` |
| S5-4 | Scripts / Lệnh: `dev` (`tsx watch`), `build` (to `dist/`), `start`, `typecheck` | |

| Start-up case / Tình huống khởi động | Behavior / Hành vi |
|---|---|
| Missing or wrong configuration / Thiếu hoặc sai cấu hình | Names the variable, exit code 1 / Nêu tên biến, mã thoát 1 |
| Database unreachable / Không kết nối được database | Log, exit code 1 / Ghi log, mã thoát 1 |
| Port in use / Trùng cổng | Log, exit code 1 / Ghi log, mã thoát 1 |
| Database lost while running / Mất database khi đang chạy | Keeps running; `/health` answers 503 / Vẫn chạy; `/health` trả 503 |
| Ctrl+C or SIGTERM | Finishes running requests, closes the pool, stops within 10 s / Xử lý xong request đang chạy, đóng kết nối, dừng trong 10 giây |
