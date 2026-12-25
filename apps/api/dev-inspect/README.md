# Zone D: dev inspect / Vùng D: xem dữ liệu khi phát triển

`apps/api/dev-inspect/`

**EN:** A separate, read-only process that shows the rows of the development database as JSON, so that data can be reviewed from Postman instead of pgAdmin. It is not part of the API: it is outside `src/`, not built into `dist/`, not mounted by `app.ts`, and never deployed. Approved by the Project Owner on 2026-12-12.

**VI:** Một tiến trình riêng, chỉ đọc, trả dữ liệu của database phát triển dưới dạng JSON, để rà soát bằng Postman thay cho pgAdmin. Không thuộc API: nằm ngoài `src/`, không có trong `dist/`, không được `app.ts` gắn vào, không bao giờ triển khai. Project Owner duyệt ngày 2026-12-12.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [server.js](server.js) | The process: Express on `127.0.0.1`, port `DEV_INSPECT_PORT` (default 3002), `GET /dev` and `GET /dev/<name>` | Tiến trình: Express trên `127.0.0.1`, cổng `DEV_INSPECT_PORT` (mặc định 3002), `GET /dev` và `GET /dev/<name>` |
| #2 | [queries.js](queries.js) | One read-only query per endpoint, with its filters | Mỗi endpoint một câu truy vấn chỉ đọc, kèm bộ lọc |
| #3 | `postman/RecruitFlow dev inspect/` | Postman collection, one request per endpoint (Postman v3 YAML) | Collection Postman, mỗi endpoint một request (YAML v3 của Postman) |
| #4 | `postman/RecruitFlow dev inspect local.environment.yaml` | `inspectUrl`, `slug`, `email`, `action`, `limit` | Các biến lọc |

## How to use / Cách dùng

1. **EN:** In `apps/api`, run `pnpm dev:inspect` (beside `pnpm dev`, in a second terminal). / **VI:** Trong `apps/api`, chạy `pnpm dev:inspect` (song song với `pnpm dev`, ở terminal thứ hai).
2. **EN:** In Postman, open the collection "RecruitFlow dev inspect" with the environment "RecruitFlow dev inspect local". / **VI:** Trong Postman, mở collection "RecruitFlow dev inspect" với environment "RecruitFlow dev inspect local".
3. **EN:** To filter, set `slug` or `email` in the environment; `*` is a wildcard (`t3-*`, `*@example.com`); empty means no filter. `limit` is 100 by default, at most 500. / **VI:** Muốn lọc thì điền `slug` hoặc `email` trong environment; `*` là ký tự đại diện; để trống là không lọc. `limit` mặc định 100, tối đa 500.

## Endpoints

| Path | Shows / Hiển thị | Filters / Lọc |
|---|---|---|
| `/dev` | List of endpoints / Danh sách endpoint | — |
| `/dev/users` | Accounts, no password hash / Tài khoản, không có hash mật khẩu | `email`, `status` |
| `/dev/sessions` | Sessions, no token hash, `active` flag / Session, không có hash token | `email` |
| `/dev/organizations` | With active members and current subscription / Kèm số thành viên và gói hiện hành | `slug`, `status` |
| `/dev/memberships` | Role and status per member / Role, trạng thái từng thành viên | `slug`, `email`, `status` |
| `/dev/suspensions` | Open and lifted / Đang mở và đã gỡ | `slug` |
| `/dev/invitations` | No token hash / Không có hash token | `slug`, `email`, `status` |
| `/dev/pipeline-stages` | In position order / Theo thứ tự | `slug` |
| `/dev/audit-logs` | Newest first, actor email / Mới nhất trước, kèm email người làm | `slug`, `email`, `action` |
| `/dev/plans` | With entitlements / Kèm quyền lợi | `status` (`active`) |
| `/dev/subscriptions` | Plan code, entitlement snapshot / Mã gói, bản chụp quyền lợi | `slug`, `status` |
| `/dev/jobs` | Jobs with active assignees and application counts (T5) / Job kèm người được giao và số hồ sơ | `slug`, `status` |
| `/dev/job-assignments` | Active and revoked assignments (T5) / Việc giao job còn hiệu lực và đã thu hồi | `slug`, `email` |
| `/dev/applications` | Applications with job, candidate, current stage / Hồ sơ kèm job, ứng viên, stage hiện tại | `slug`, `status` |
| `/dev/stage-history` | Stage history, newest first, reason and actor / Lịch sử chuyển stage, lý do, người làm | `slug`, `email` |
| `/dev/candidates` | Candidates (T6): counts of applications and active files; length of `notes`, never its text / Ứng viên: số hồ sơ, số file; chỉ độ dài `notes`, không có nội dung | `slug`, `status` |
| `/dev/candidate-files` | Candidate files (T6): metadata, provider and key, active and deleted / File ứng viên: metadata, nơi lưu và khóa | `slug`, `status` |

## Safety rules / Quy tắc an toàn

| # | Rule EN | Quy tắc VI |
|---|---|---|
| DI-1 | Separate process and path `/dev/...`; nothing in `src/`, no change to modules or `app.ts` | Tiến trình và đường dẫn riêng; không có gì trong `src/`, không sửa module hay `app.ts` |
| DI-2 | Uses `DATABASE_URL` with the guards of the migration scripts: local host only; refuses `NODE_ENV=production` and production-named databases. Listens on `127.0.0.1` only | Dùng `DATABASE_URL` với các chốt chặn của script migrate: chỉ host local; từ chối `NODE_ENV=production` và database có tên production. Chỉ nghe trên `127.0.0.1` |
| DI-3 | Read only: every connection runs with `default_transaction_read_only=on` (a write fails with `25006`), 5 s per query, at most 500 rows. Never selects `password_hash`, `token_hash` or tokens | Chỉ đọc: mọi kết nối chạy với `default_transaction_read_only=on` (lệnh ghi lỗi `25006`), 5 giây mỗi truy vấn, tối đa 500 dòng. Không bao giờ lấy `password_hash`, `token_hash` hay token |
| DI-4 | No login: it is protected by being local only. It reads every organization, so never expose it beyond this machine | Không đăng nhập: được bảo vệ vì chỉ chạy local. Nó đọc mọi tổ chức, nên không bao giờ mở ra ngoài máy này |
| DI-5 | Every task that adds tables adds their queries to `queries.js` and a request to the collection, in the same task | Task nào thêm bảng thì thêm truy vấn vào `queries.js` và request vào collection, trong cùng task |

**Why the owner role / Vì sao dùng role sở hữu:** the API role `recruitflow_app` cannot read `audit_logs` (it may only insert), so the inspector uses `DATABASE_URL` and forces read-only instead. / Role API không đọc được `audit_logs` (chỉ được thêm), nên inspector dùng `DATABASE_URL` và ép chế độ chỉ đọc.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-12 | Folder created: server, 11 queries, Postman collection / Tạo thư mục: server, 11 truy vấn, collection Postman | `DRAFT` | Claude Code (S04) | Temporary PostgreSQL 18 cluster (deleted) with T3 test data: all 11 endpoints answered, no secret column in any answer, unknown name → 404, POST → 404, an `UPDATE` through the same connection options failed with `25006`. Postman requests not run by Claude Code / Cụm tạm (đã xóa) với dữ liệu thử T3: 11 endpoint đều trả lời, không có cột bí mật, tên lạ → 404, POST → 404, `UPDATE` qua cùng cấu hình kết nối bị chặn với `25006`. Claude Code chưa chạy các request Postman |
| 2026-12-23 | T5 queries `jobs`, `job-assignments`, `applications`, `stage-history` and requests 11–14 (DI-5) / truy vấn và request T5 | `DRAFT` | Claude Code (S04) | Started on a disposable database with `t5-test-data.sql` (dropped afterwards): the four new endpoints and `pipeline-stages` answered `200` (3 jobs, 0 assignments, 1 application, 1 history row, 7 stages); no secret column selected. Postman requests not run by Claude Code / Chạy trên database dùng một lần (đã xóa): bốn endpoint mới và `pipeline-stages` trả `200`; không lấy cột bí mật. Claude Code chưa chạy request Postman |
| 2026-12-23 | `candidates`, `candidate-files` queries and Postman requests 15, 16 (DI-5, T6) / thêm hai truy vấn T6 | `DRAFT` | Claude Code (S04) | All 16 queries run once, read-only, on a disposable database with one candidate and one file (scratch script, database dropped); the new rows show `notes_length` 11 and no notes text. Not started through `pnpm dev:inspect`, Postman requests not run / 16 truy vấn chạy chỉ đọc trên database dùng một lần; không có nội dung ghi chú. Chưa chạy qua `pnpm dev:inspect` và Postman |
