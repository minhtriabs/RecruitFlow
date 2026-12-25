# 09 — Router groups / Nhóm router (S01)

> Prepared with S01 on 2026-12-04. RT-01 to RT-04 are `ACCEPTED` by the Project Owner (section 8). No code exists; acceptance does not authorize implementation. / Soạn bằng S01 ngày 2026-12-04. Project Owner đã duyệt RT-01 đến RT-04 (mục 8). Chưa có code; duyệt thiết kế chưa phải cho phép triển khai.

## 1. Question / Câu hỏi

**EN:** Which framework should route requests, and how should the 73 endpoints be grouped?

**VI:** Dùng framework nào để định tuyến, và gom 73 endpoint thành các nhóm thế nào?

**Baseline / Căn cứ:** Modular Monolith, Node.js + Express + TypeScript. `package.json` declared Express `^4.21.2` when this was written; since 2026-12-04 it declares `^5.3.0` (RT-01). There is no API code yet. / Khi soạn, `package.json` khai báo Express `^4.21.2`; từ 2026-12-04 là `^5.3.0` (RT-01). Chưa có code API.

## 2. Is Express still a good choice? / Express còn phù hợp không?

npm downloads, 2026-11-27 to 2026-12-03, read from `api.npmjs.org` on 2026-12-04. / Lượt tải npm, lấy từ `api.npmjs.org` ngày 2026-12-04.

| Package | Downloads / Lượt tải | Latest / Mới nhất |
|---|---:|---|
| `express` | 210.7 M | 5.3.0 |
| `hono` | 116.8 M | 4.13.23 |
| `h3` | 43.3 M | 2.0.8 |
| `@nestjs/core` | 25.2 M | 12.6.3 |
| `fastify` | 24.3 M | 5.12.8 |
| `koa` | 9.8 M | 3.3.0 |

**EN:** Downloads include automated builds and installs through other packages (NestJS uses Express by default), so they show reach, not how many teams choose it. Of Express downloads, 57% are version 5 and 43% version 4.

**VI:** Lượt tải gồm cả build tự động và cài gián tiếp qua gói khác (NestJS mặc định dùng Express), nên cho thấy độ phủ, không phải số đội chủ động chọn. Trong lượt tải Express, 57% là bản 5 và 43% là bản 4.

| Option / Phương án | For / Lợi | Against / Hại | Result / Kết luận |
|---|---|---|---|
| **Express 5** | Project baseline; most documentation and middleware; errors in `async` handlers reach the error handler by themselves / Đúng baseline; nhiều tài liệu và middleware nhất; lỗi trong handler `async` tự tới bộ xử lý lỗi | No built-in validation or types for requests / Không có sẵn kiểm tra dữ liệu và kiểu cho request | **Recommended / Khuyến nghị** |
| Express 4 | Already declared / Đã khai báo sẵn | Older line; `async` errors must be passed on by hand / Dòng cũ; phải tự chuyển lỗi `async` | No reason to start on it / Không có lý do bắt đầu với bản này |
| Fastify | Built-in validation, higher throughput in published benchmarks / Có sẵn kiểm tra dữ liệu, benchmark công bố cao hơn | Changes the baseline; no measured need for the speed / Phải đổi baseline; chưa có nhu cầu tốc độ đo được | Not now / Chưa cần |
| NestJS | Strong structure for large teams / Cấu trúc chặt cho đội lớn | Many new concepts for a small team; changes the baseline / Nhiều khái niệm mới với đội nhỏ; phải đổi baseline | Not now / Chưa cần |
| Hono | Light; also runs on edge platforms / Nhẹ; chạy được trên nền tảng edge | RecruitFlow runs on a normal server with PostgreSQL; changes the baseline / RecruitFlow chạy trên server thường với PostgreSQL; phải đổi baseline | Not now / Chưa cần |

**EN:** Since no API code exists, starting on Express 5 costs only a version change. Express 5 needs Node.js 18 or newer; the project requires 22. Differences that matter here: a wildcard needs a name (`/*splat`), and `req.body` is `undefined` when nothing was parsed.

**VI:** Vì chưa có code API, bắt đầu với Express 5 chỉ tốn công đổi phiên bản. Express 5 cần Node.js 18 trở lên; dự án yêu cầu 22. Khác biệt cần nhớ: wildcard phải có tên (`/*splat`), và `req.body` là `undefined` khi không có nội dung được đọc.

Sources / Nguồn: [migration guide](https://expressjs.com/en/guide/migrating-5.html), [support](https://expressjs.com/en/support/), [routing](https://expressjs.com/en/guide/routing.html).

### What Express 5 changes for this architecture / Express 5 ảnh hưởng gì tới kiến trúc này

Checked on 2026-12-04 with a temporary server built like section 4, on Express 5.3.0 and `@types/express` 5.0.6. / Kiểm tra ngày 2026-12-04 bằng server tạm dựng theo mục 4.

| Part / Phần | Effect EN | Ảnh hưởng VI |
|---|---|---|
| Database, frontend, endpoint list | None. No endpoint path uses `*`, `?` or a pattern | Không. Không endpoint nào dùng `*`, `?` hoặc mẫu đặc biệt |
| Zones A, B, C1–C3 | Work in the order of section 4 | Chạy đúng theo thứ tự ở mục 4 |
| Errors | An error thrown in an `async` handler or check reaches the error handler; no wrapper library is needed | Lỗi trong handler hoặc bước kiểm tra `async` tự tới bộ xử lý lỗi; không cần thư viện bọc |

Rules for the code / Quy tắc khi viết code:

| # | EN | VI |
|---|---|---|
| E1 | `req.query` cannot be replaced. Put checked input in a separate value, never back into `req.query` | Không gán lại được `req.query`. Đặt dữ liệu đã kiểm tra vào biến riêng |
| E2 | A repeated query value arrives as a list, and `f[x]=1` as a key named `f[x]`. Check every query value before use | Tham số lặp lại thành danh sách, `f[x]=1` thành khóa tên `f[x]`. Kiểm tra mọi giá trị query trước khi dùng |
| E3 | `req.body` is `undefined` when no JSON was sent. Check the body before reading its fields | `req.body` là `undefined` khi không gửi JSON. Kiểm tra body trước khi đọc trường |
| E4 | TypeScript types a path parameter as text or list. Validate it as UUID or slug first | TypeScript coi tham số đường dẫn là chuỗi hoặc danh sách. Kiểm tra UUID hoặc slug trước |
| E5 | A sub-router does not see `orgSlug` without `mergeParams`. Use the organization found by the membership check, not `req.params` | Router con không thấy `orgSlug` nếu thiếu `mergeParams`. Dùng tổ chức do bước kiểm tra thành viên tìm được, không dùng `req.params` |
| E6 | Unreadable JSON and a wrongly encoded path arrive as status 400: answer `MALFORMED_REQUEST`. A body above the limit arrives as 413: answer `PAYLOAD_TOO_LARGE` | JSON hỏng và đường dẫn mã hóa sai có status 400: trả `MALFORMED_REQUEST`. Body quá giới hạn có status 413: trả `PAYLOAD_TOO_LARGE` |
| E7 | Start-up errors, such as a port in use, reach the `listen` callback. Check its error argument | Lỗi khởi động, ví dụ trùng cổng, tới callback của `listen`. Phải kiểm tra tham số lỗi |

## 3. Proposed groups / Nhóm đề xuất

Five modules with routers, 17 routers; a sixth module, `audit`, has no router. A module owns its tables ([08](08-data-ownership.md)); a router holds the routes of one resource. / Năm module có router, 17 router; module thứ sáu, `audit`, không có router. Module sở hữu bảng của mình; mỗi router chứa các route của một tài nguyên.

`/o` = `/api/v1/orgs/:orgSlug`. Other paths start at `/api/v1`. / Các đường dẫn khác bắt đầu từ `/api/v1`.

| # | Module | Router | Path | Endpoints | Count | Zone / Vùng |
|---:|---|---|---|---|---:|---|
| 1 | `auth` | `auth` | `/auth` | ID-01, ID-02, ID-04, ID-05, ID-06, ID-07 | 6 | A |
| 2 | `organizations` | `me` | `/me` | ID-03 | 1 | A |
| 3 | `organizations` | `organization-create` | `/organizations` | OR-01, OR-02 | 2 | A |
| 4 | `organizations` | `invitation-response` | `/invitations` | IV-04, IV-05, IV-06 | 3 | A |
| 5 | `billing` | `webhooks` | `/webhooks` | WH-01, WH-02 | 2 | B |
| 6 | `organizations` | `suspension` | `/o/suspension` | OR-06 | 1 | C1 |
| 7 | `organizations` | `organization-me` | `/o/me` | OR-03 | 1 | C2 |
| 8 | `billing` | `billing` | `/o/plans`, `/o/subscription`, `/o/trial`, `/o/invoices`, `/o/payment-attempts` | PN-01, SB-01, SB-02, SB-03, SB-04, SB-05, SB-06, NV-01, NV-02, PY-01, PY-02 | 11 | C2 |
| 9 | `organizations` | `organization-settings` | `/o` | OR-04, OR-05 | 2 | C3 |
| 10 | `organizations` | `members` | `/o/members`, `/o/ownership-transfer` | MB-01, MB-02, MB-04 (MB-03 removed, T4-2a) | 3 | C3 |
| 11 | `organizations` | `invitations` | `/o/invitations` | IV-01, IV-02, IV-03 | 3 | C3 |
| 12 | `recruitment` | `jobs` | `/o/jobs` | JB-01, JB-02, JB-03, JB-04, JB-05, JB-06, JB-07 | 7 | C3 |
| 13 | `recruitment` | `candidates` | `/o/candidates` | CD-01, CD-02, CD-03, CD-04, CD-05, CD-06, CF-01, CF-02, CF-03, CF-04 (T6-3, T6-6). CF-01 reads `multipart/form-data` itself (T6-8) / CF-01 tự đọc multipart | 10 | C3 |
| 14 | `recruitment` | `applications` | `/o/applications` | AP-01, AP-02, AP-03, AP-04, AP-05, AP-06, AP-07, AP-08, AP-09 (T7-2) | 9 | C3 |
| 15 | `recruitment` | `pipeline-stages` | `/o/pipeline-stages` | PL-01, PL-02, PL-03, PL-04, PL-05 | 5 | C3 |
| 16 | `recruitment` | `dashboard` | `/o/dashboard` | DB-01 | 1 | C3 |
| 17 | `interviews` | `interviews` | `/o/interviews` | IN-01, IN-02, IN-03, IN-04, IN-05, IN-06, IN-07, IN-08, FB-01, FB-02, FB-03 | 11 | C3 |

## 4. Zones / Các vùng

**EN:** The zone decides which checks run before the handler. The checks are attached once to the zone, not repeated in each route.

**VI:** Vùng quyết định những bước kiểm tra chạy trước handler. Các bước này gắn một lần vào vùng, không lặp lại ở từng route.

| Zone | Who / Ai gọi | Checks, in order / Kiểm tra theo thứ tự | Count |
|---|---|---|---:|
| **A** | Visitor or signed-in user / Khách hoặc người đã đăng nhập | JSON body, `Origin` on writes, rate limit; session only where the contract says so / session chỉ ở endpoint contract yêu cầu | 12 |
| **B** | MoMo, VNPAY | Own body parsing, signature; no cookie, no `Origin` / Tự đọc body, kiểm tra chữ ký; không cookie, không `Origin` | 2 |
| **C1** | Member / Thành viên | JSON, `Origin`, session, membership | 1 |
| **C2** | Member / Thành viên | C1 + organization not suspended / tổ chức không bị tạm ngưng | 12 |
| **C3** | Member / Thành viên | C2 + trial or plan in force / đang dùng thử hoặc còn gói | 52 |

Each route then states its own permission, for example `requirePermission('job.create')`. Scope, state and plan limits are checked in the module. / Sau đó mỗi route khai báo quyền riêng. Phạm vi, trạng thái và giới hạn gói kiểm tra trong module.

Order sketch, not final code / Phác thảo thứ tự, chưa phải code cuối:

```ts
app.use('/api/v1/webhooks', webhooksRouter);               // B: before JSON and Origin checks
app.use(express.json(), checkOrigin);
app.use('/api/v1/auth', authRouter);                       // A (also /me, /organizations, /invitations)

const org = express.Router({ mergeParams: true });         // C
org.use(requireSession, requireMembership);
org.use('/suspension', suspensionRouter);                  // C1
org.use(requireOrganizationNotSuspended);
org.use('/me', organizationMeRouter);                      // C2
org.use(billingRouter);
org.use(requireTrialOrPlan);
org.use('/jobs', jobsRouter);                              // C3: everything else
app.use('/api/v1/orgs/:orgSlug', org);
```

**EN:** A router added later below the last check is protected by default. The order is therefore a security rule and must be covered when the API is built.

**VI:** Router thêm sau ở dưới bước kiểm tra cuối được bảo vệ mặc định. Vì vậy thứ tự này là quy tắc bảo mật, cần được kiểm tra khi xây API.

## 5. Folders / Thư mục

Folders, layers and rules are in [ARCHITECTURE.md](../apps/api/ARCHITECTURE.md), accepted on 2026-12-05. They replace the sketch that stood here. / Thư mục, các lớp và quy tắc nằm trong [ARCHITECTURE.md](../apps/api/ARCHITECTURE.md), đã duyệt ngày 2026-12-05, thay cho bản phác thảo cũ ở đây.

## 6. Alternatives for grouping / Phương án gom nhóm khác

| Option / Phương án | Why not / Vì sao không |
|---|---|
| By technical layer: all routes, all services, all SQL / Theo tầng kỹ thuật | One feature is spread over three folders; module borders disappear / Một tính năng nằm rải ở ba thư mục; mất ranh giới module |
| One router per table: 33 / Mỗi bảng một router | Many tables have no route, and several change together / Nhiều bảng không có route, nhiều bảng thay đổi cùng nhau |
| One router per module: 5 / Mỗi module một router | `recruitment` would hold 27 endpoints; `organizations` and `billing` span several zones / `recruitment` chứa 27 endpoint; `organizations`, `billing` nằm ở nhiều vùng |

## 7. Build order / Thứ tự xây dựng

| Step / Bước | Content / Nội dung | Needs / Cần |
|---|---|---|
| 1 | Frame: `app.ts`, errors, database, session and membership checks / Khung | Migrations `006`, `007` on the local database / Đã chạy `006`, `007` trên database local |
| 2 | `auth` (without ID-04 to ID-07), `organizations` | Email service for invitations (Q-02) / Dịch vụ email cho lời mời |
| 3 | `recruitment` | CV storage (Q-11) for CF-01 to CF-03 / Nơi lưu CV |
| 4 | `interviews` | Q-05 |
| 5 | `billing`, timed job / tác vụ định kỳ | Plans and prices (Q-06), Q-07 / Gói và giá |

**EN:** Until billing exists, nobody can start a trial, so zone C3 would reject everyone. Proposal: for local development, a script creates a plan and a trial for a test organization. The check itself stays on.

**VI:** Khi chưa có billing thì không ai bắt đầu dùng thử được, nên vùng C3 sẽ từ chối tất cả. Đề xuất: khi phát triển local, dùng script tạo gói và dùng thử cho tổ chức thử nghiệm. Bước kiểm tra vẫn bật.

## 8. Decisions / Quyết định

| ID | Question / Câu hỏi | Recommendation / Khuyến nghị | Status |
|---|---|---|---|
| RT-01 | Express 5 instead of 4? / Dùng Express 5 thay cho 4? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-04 |
| RT-02 | Five modules and 17 routers (section 3)? / Năm module, 17 router? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-04 |
| RT-05 | `audit` as a sixth module without a router; `GET /me` in `organizations`; `idempotency_records` in `billing`? / `audit` là module thứ sáu không có router; `GET /me` ở `organizations`; `idempotency_records` ở `billing`? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-05 |
| RT-03 | Zones A, B, C1–C3 and their order (section 4)? / Các vùng và thứ tự? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-04 |
| RT-04 | Own session check on `user_sessions`; remove `express-session` and `connect-pg-simple` (G-05)? / Tự kiểm tra session; bỏ hai thư viện này? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-04 |

Not decided here / Chưa quyết ở đây: the input-validation library, logging, file storage, email service. / Thư viện kiểm tra dữ liệu, log, lưu file, dịch vụ email.
