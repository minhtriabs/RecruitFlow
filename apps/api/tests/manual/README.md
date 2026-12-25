# Manual checks / Kiểm tra thủ công

`apps/api/tests/manual/`

**EN:** Files to check a task by hand with Postman (or any client that imports Postman collections, such as Thunder Client or Insomnia). Not automated tests.

**VI:** File để tự kiểm tra một task bằng Postman (hoặc công cụ nhập được collection Postman như Thunder Client, Insomnia). Không phải test tự động.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | `RecruitFlow T2 - sign in, sign out, me/` | 18 Postman requests (YAML) with checks for ID-01, ID-02, ID-03 | 18 request Postman (YAML) kèm kiểm tra cho ID-01, ID-02, ID-03 |
| #2 | `RecruitFlow T2 local.environment.yaml` | Addresses, test accounts, session tokens | Địa chỉ, tài khoản thử, token session |
| #3 | [t2-test-data.sql](t2-test-data.sql) | Two accounts and four organizations for T2 | Hai tài khoản và bốn tổ chức cho T2 |
| #4 | [t2-cleanup.sql](t2-cleanup.sql) | Removes that data and its sessions | Xóa dữ liệu đó và các session |
| #5 | `RecruitFlow T3 - organizations/` | 28 Postman requests (YAML) with checks for OR-01 to OR-06 | 28 request Postman (YAML) kèm kiểm tra cho OR-01 đến OR-06 |
| #6 | `RecruitFlow T3 local.environment.yaml` | Address, origin, the three session tokens of the test data | Địa chỉ, origin, ba token session của dữ liệu thử |
| #7 | [t3-test-data.sql](t3-test-data.sql) | Three accounts with ready sessions (T3-0), four organizations, two trials | Ba tài khoản có sẵn session (T3-0), bốn tổ chức, hai gói dùng thử |
| #8 | [t3-cleanup.sql](t3-cleanup.sql) | Removes every `t3-` organization and `t3.` account, with their audit rows | Xóa mọi tổ chức `t3-`, tài khoản `t3.` và dòng audit của chúng |
| #9 | [TEST_API_POSTMAN_MAP.md](TEST_API_POSTMAN_MAP.md) | Each `pnpm test:api` case and how to repeat it in Postman (existing request, SQL first, or automated only) | Từng ca của `pnpm test:api` và cách làm lại bằng Postman (request có sẵn, SQL chạy trước, hoặc chỉ test tự động) |
| #10 | `RecruitFlow T4 - members, invitations/` | 18 Postman requests for MB-01, MB-02, MB-04, IV-01..IV-06 (cookie jar off in every request) | 18 request Postman cho T4 (mọi request tắt cookie jar) |
| #11 | `RecruitFlow T4 local.environment.yaml` | Addresses, three session tokens, `inviteToken` to fill by hand | Địa chỉ, ba token session, `inviteToken` điền tay |
| #12 | [t4-test-data.sql](t4-test-data.sql) | Organization `t4-acme` on a Starter trial with 4 members (one seat left), sessions for Owner, Admin, Viewer | Tổ chức `t4-acme` dùng thử Starter, 4 thành viên (còn 1 chỗ) |
| #13 | [t4-cleanup.sql](t4-cleanup.sql) | Removes every `t4-` organization and `t4.` account; refuses production-named databases | Xóa dữ liệu `t4-`, `t4.`; từ chối database tên production |
| #14 | `RecruitFlow T5 - jobs, pipeline stages/` | 29 Postman requests for JB-01..JB-07, PL-01..PL-05 (cookie jar off in every request) | 29 request Postman cho T5 (mọi request tắt cookie jar) |
| #15 | `RecruitFlow T5 local.environment.yaml` | Addresses, four session tokens; IDs are filled by the requests themselves | Địa chỉ, bốn token session; ID do chính các request điền |
| #16 | [t5-test-data.sql](t5-test-data.sql) | Organization `t5-acme` on a Starter trial (3 open jobs at most), default stages, two open jobs, one paused job with an application in Interview; sessions for Owner, Recruiter, Hiring Manager, Viewer | Tổ chức `t5-acme` dùng thử Starter (tối đa 3 job mở), stage mặc định, hai job mở, một job tạm dừng có hồ sơ ở Interview; session cho bốn vai trò |
| #17 | [t5-cleanup.sql](t5-cleanup.sql) | Removes every `t5-` organization and `t5.` account with jobs, applications and history; refuses production-named databases | Xóa dữ liệu `t5-`, `t5.` kèm job, hồ sơ, lịch sử; từ chối database tên production |
| #18 | `RecruitFlow T6 - candidates, files/` | 24 Postman requests for CD-01..CD-06, CF-01..CF-04 (cookie jar off in every request) | 24 request Postman cho CD-01..CD-06, CF-01..CF-04 (tắt cookie jar ở mọi request) |
| #19 | `RecruitFlow T6 local.environment.yaml` | Addresses, five session tokens; IDs and the download link are filled by the requests | Địa chỉ, năm token session; ID và link tải do các request tự điền |
| #20 | [t6-test-data.sql](t6-test-data.sql) | Organization `t6-acme` on a Starter trial, default stages, one open job assigned to the Hiring Manager, candidates Lan (notes, application, interview), Minh, Old (archived) | Tổ chức `t6-acme`, stage mặc định, một job giao cho Hiring Manager, ba ứng viên |
| #21 | [t6-cleanup.sql](t6-cleanup.sql) | Removes every `t6-` organization and `t6.` account with candidates, files, interviews and history; stored files stay in `FILE_STORAGE_DIR` | Xóa dữ liệu `t6-`, `t6.`; file đã lưu vẫn nằm trong `FILE_STORAGE_DIR` |
| #22 | `t6-files/` | `cv-sample.pdf`, `cv-sample.docx` (valid small files), `not-a-pdf.pdf` (text, must be refused) for CF-01 | File mẫu cho CF-01: PDF, DOCX hợp lệ và một file văn bản đặt tên `.pdf` |
| #23 | `RecruitFlow T7 - applications, dashboard/` | 23 Postman requests for AP-01..AP-09, DB-01 (cookie jar off in every request) | 23 request Postman cho AP-01..AP-09, DB-01 (tắt cookie jar ở mọi request) |
| #24 | `RecruitFlow T7 local.environment.yaml` | Address, five session tokens; IDs filled by the requests | Địa chỉ, năm token session; ID do request tự điền |
| #25 | [t7-test-data.sql](t7-test-data.sql) | Organization `t7-acme`, default stages, one open job assigned to the Hiring Manager, candidates Lan (no application), Minh (active in Interview, interview tomorrow), Hoa (rejected from Offer) | Tổ chức `t7-acme`, một job giao cho Hiring Manager, ba ứng viên |
| #26 | [t7-cleanup.sql](t7-cleanup.sql) | Removes every `t7-` organization and `t7.` account with applications, history and interviews; refuses production-named databases | Xóa dữ liệu `t7-`, `t7.` |

## How to run T2 / Cách chạy T2

1. **EN:** In pgAdmin, as `recruitflow_migrator` on your development database, run `t2-test-data.sql`. / **VI:** Trong pgAdmin, bằng `recruitflow_migrator` trên database phát triển, chạy `t2-test-data.sql`.
2. **EN:** In `apps/api`, run `pnpm dev`; `http://localhost:3001/health` must answer `ok`. / **VI:** Trong `apps/api`, chạy `pnpm dev`; `/health` phải trả `ok`.
3. **EN:** In Postman, open the collection "RecruitFlow T2 - sign in, sign out, me" and the environment file "RecruitFlow T2 local" (YAML), select that environment, then run the collection in order (Collection Runner). Every request has its own checks. / **VI:** Trong Postman, mở collection "RecruitFlow T2 - sign in, sign out, me" và file environment "RecruitFlow T2 local" (YAML), chọn environment đó, rồi chạy collection theo thứ tự (Collection Runner). Mỗi request có kiểm tra riêng.
4. **EN:** Afterwards run `t2-cleanup.sql`. / **VI:** Thử xong chạy `t2-cleanup.sql`.

## How to run T3 / Cách chạy T3

1. **EN:** Add `SUPPORT_CONTACT=...` to `apps/api/.env`; the API does not start without it. / **VI:** Thêm `SUPPORT_CONTACT=...` vào `apps/api/.env`; thiếu thì API không chạy.
2. **EN:** Run `npm run db:seed` once (the plans of seed `003`), then, in pgAdmin as `recruitflow_migrator`, `t3-test-data.sql`. / **VI:** Chạy `npm run db:seed` một lần (gói của seed `003`), rồi trong pgAdmin bằng `recruitflow_migrator` chạy `t3-test-data.sql`.
3. **EN:** `pnpm dev`, import both T3 files into Postman, select "RecruitFlow T3 local", run the collection in order. No sign-in is needed: the sessions come from the test data. / **VI:** `pnpm dev`, nhập hai file T3 vào Postman, chọn "RecruitFlow T3 local", chạy collection theo thứ tự. Không cần đăng nhập: session có sẵn trong dữ liệu thử.
4. **EN:** Afterwards run `t3-cleanup.sql`. It switches the append-only guard of `audit_logs` off and on inside one transaction to remove the test rows; use it only on a development database. / **VI:** Thử xong chạy `t3-cleanup.sql`. Script tắt rồi bật lại trigger bảo vệ của `audit_logs` trong cùng một transaction để xóa dòng thử; chỉ dùng trên database phát triển.

## How to run T4 / Cách chạy T4

1. **EN:** `pnpm db:seed` once, then `t4-test-data.sql` in pgAdmin as `recruitflow_migrator`. / **VI:** Chạy `pnpm db:seed` một lần, rồi `t4-test-data.sql` bằng `recruitflow_migrator`.
2. **EN:** `pnpm dev`; optional `DEV_MAIL_DIR` in `.env` (default: the system temp folder `recruitflow-mail`). / **VI:** `pnpm dev`; có thể đặt `DEV_MAIL_DIR` trong `.env`.
3. **EN:** Run requests 01-12 of "RecruitFlow T4 - members, invitations" with the environment "RecruitFlow T4 local". / **VI:** Chạy request 01-12.
4. **EN:** Open the newest file in the mail folder, copy the text after `#token=` into the variable `inviteToken`, then run 13-18. / **VI:** Mở file thư mới nhất, chép phần sau `#token=` vào biến `inviteToken`, rồi chạy 13-18.
5. **EN:** Run `t4-cleanup.sql`. / **VI:** Chạy `t4-cleanup.sql`.

## How to run T5 / Cách chạy T5

1. **EN:** `pnpm db:seed` once (seed `001` must contain `job.reopen`, T5-19b), then `t5-test-data.sql` in pgAdmin as `recruitflow_migrator`. / **VI:** Chạy `pnpm db:seed` một lần (seed `001` phải có `job.reopen`), rồi `t5-test-data.sql` bằng `recruitflow_migrator`.
2. **EN:** `pnpm dev`, select the environment "RecruitFlow T5 local" and run "RecruitFlow T5 - jobs, pipeline stages" in order (Collection Runner). No value needs to be copied by hand. / **VI:** `pnpm dev`, chọn environment "RecruitFlow T5 local", chạy collection theo thứ tự. Không cần chép giá trị nào bằng tay.
3. **EN:** After request 16 and 18, check `/dev/applications?slug=t5-*` and `/dev/stage-history?slug=t5-*` in zone D: the application goes to `rejected` with `job_closed`, then back to `interview` with `job_reopened`. / **VI:** Sau request 16 và 18, xem hai trang trên ở vùng D: hồ sơ sang `rejected` với `job_closed`, rồi về `interview` với `job_reopened`.
4. **EN:** Run `t5-cleanup.sql`. / **VI:** Chạy `t5-cleanup.sql`.

## How to run T6 / Cách chạy T6

1. **EN:** Add `FILE_URL_SECRET` (at least 32 random characters) to `apps/api/.env`; the API does not start without it. `FILE_STORAGE_DIR` is optional. / **VI:** Thêm `FILE_URL_SECRET` (ít nhất 32 ký tự ngẫu nhiên) vào `apps/api/.env`; thiếu thì API không chạy. `FILE_STORAGE_DIR` không bắt buộc.
2. **EN:** `pnpm install` (new dependency `multer`), `pnpm db:seed` once (seed `001` must contain `candidate.notes.view`, T6-1), then `t6-test-data.sql` in pgAdmin as `recruitflow_migrator`. / **VI:** `pnpm install` (dependency mới `multer`), chạy `pnpm db:seed` một lần (seed `001` phải có `candidate.notes.view`), rồi `t6-test-data.sql` bằng `recruitflow_migrator`.
3. **EN:** `pnpm dev`, select "RecruitFlow T6 local" and run "RecruitFlow T6 - candidates, files" in order. Requests 16–18 and 20 send files from `t6-files/` (form-data, key `file`); set Postman's working directory to `apps/api/tests/manual`, or pick the file again in Body > form-data. / **VI:** `pnpm dev`, chọn environment, chạy collection theo thứ tự. Request 16–18 và 20 gửi file trong `t6-files/`; đặt thư mục làm việc của Postman là `apps/api/tests/manual`, hoặc chọn lại file trong Body > form-data.
4. **EN:** After request 16 and 23, check `/dev/candidate-files?slug=t6-*` in zone D: the file is `active`, then `deleted`; the stored bytes are under `FILE_STORAGE_DIR/<organization id>/<candidate id>/`. / **VI:** Sau request 16 và 23, xem `/dev/candidate-files?slug=t6-*`: file `active`, rồi `deleted`; nội dung nằm trong `FILE_STORAGE_DIR/<id tổ chức>/<id ứng viên>/`.
5. **EN:** Run `t6-cleanup.sql`; delete the stored files by hand if wanted. / **VI:** Chạy `t6-cleanup.sql`; tự xóa file đã lưu nếu muốn.

## How to run T7 / Cách chạy T7

1. **EN:** `t7-test-data.sql` in pgAdmin as `recruitflow_migrator` (no new seed for T7). / **VI:** Chạy `t7-test-data.sql` bằng `recruitflow_migrator` (T7 không đổi seed).
2. **EN:** `pnpm dev`, select "RecruitFlow T7 local" and run "RecruitFlow T7 - applications, dashboard" in order. No value needs to be copied by hand. / **VI:** `pnpm dev`, chọn environment, chạy collection theo thứ tự. Không cần chép giá trị nào bằng tay.
3. **EN:** After requests 14, 17, 19 check `/dev/applications?slug=t7-*` and `/dev/stage-history?slug=t7-*` in zone D: Minh `rejected`, Lan `hired`, Hoa back in `offer`. / **VI:** Sau request 14, 17, 19 xem hai trang trên ở vùng D.
4. **EN:** Run `t7-cleanup.sql`. / **VI:** Chạy `t7-cleanup.sql`.

## Notes / Ghi chú

- The session cookie is `Secure`; over plain `http://localhost` some clients do not keep it. The collection therefore reads the token from `Set-Cookie` and sends it in a `Cookie` header itself.
  - VI: Cookie session có `Secure`; qua `http://localhost` một số công cụ không giữ cookie. Vì vậy collection tự đọc token từ `Set-Cookie` và tự gửi lại trong header `Cookie`.
- Writes need the header `Origin: http://localhost:5173`, as in `WEB_ORIGIN`. Request 09 checks the refusal without it.
  - VI: Thao tác ghi cần header `Origin` khớp `WEB_ORIGIN`. Request 09 kiểm tra việc bị từ chối khi thiếu header.
- Requests 02 and 03 should take about the same time (T2-2); Postman shows the time of each request.
  - VI: Request 02 và 03 nên mất thời gian gần bằng nhau (T2-2); Postman hiện thời gian của từng request.
- If you change `API_PORT` or `WEB_ORIGIN`, change `baseUrl`, `healthUrl` and `origin` in the environment.
  - VI: Đổi `API_PORT` hoặc `WEB_ORIGIN` thì sửa các biến tương ứng trong environment.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-10 | T2 files / File T2 | `DRAFT` | Claude Code (S04) | JSON parses; the same 12 cases passed with curl on a temporary database. The Postman scripts themselves were not run by Claude Code / JSON hợp lệ; cùng 12 trường hợp đã đạt bằng curl trên database tạm. Claude Code chưa chạy chính các script Postman |
| 2026-12-10 | T3 files / File T3 | `DRAFT` | Claude Code (S04) | JSON generated and parses; the same cases passed with curl (34, including database checks) on a temporary database; both SQL files run there, cleanup twice. The Postman scripts themselves were not run by Claude Code / JSON hợp lệ; cùng các trường hợp đã đạt bằng curl (34, kèm kiểm tra database) trên database tạm; hai file SQL đã chạy ở đó, cleanup hai lần. Claude Code chưa chạy chính các script Postman |
| 2026-12-15 | `TEST_API_POSTMAN_MAP.md` | `DRAFT` | Claude Code | Map written at the Project Owner's request from the 52 integration cases: 19 rows with an existing request, 17 possible with SQL first or a new request, 3 automated only / Bảng đối chiếu theo yêu cầu của Project Owner: 19 dòng có request sẵn, 17 dòng cần SQL trước hoặc request mới, 3 dòng chỉ test tự động |
| 2026-12-20 | T4 files / File T4 | `DRAFT` | Claude Code (S04) | The 18 steps replayed with curl against the built API on a temporary database (deleted): all expected answers; the invitation token was only in the mail file, never in the log; `t4-cleanup.sql` left 0 rows. Postman itself not run by Claude Code / 18 bước chạy lại bằng curl đều đúng; token chỉ có trong file thư, không có trong log; cleanup còn 0 dòng. Claude Code chưa chạy chính Postman |
| 2026-12-23 | T5 manual files #14–#17 / file kiểm tra thủ công T5 | `DRAFT` | Claude Code (S04) | Replayed by a script on a disposable database with the test server: 29/29 requests, 53/53 checks; `t5-cleanup.sql` run twice, no `t5-` row left. Not run in Postman by Claude Code / Chạy lại bằng script trên database dùng một lần: 29/29 request, 53/53 kiểm tra; cleanup chạy hai lần, không còn dòng `t5-`. Claude Code chưa chạy trong Postman |
| 2026-12-23 | T6 Postman collection (24 requests), environment, `t6-test-data.sql`, `t6-cleanup.sql`, `t6-files/` / bộ kiểm tra thủ công T6 | `DRAFT` | Claude Code (S04) | Replayed by a scratch script on a disposable database loaded with `t6-test-data.sql` and the real app: 24/24 statuses as expected; afterwards 1 active and 1 deleted file, audit `candidate.created/updated/archived/restored`, `candidate_file.uploaded` ×2, `downloaded`, `deleted`. The script checks statuses and passes IDs, not the Postman test scripts; not run in the Postman app (U-18) / Phát lại bằng script trên database dùng một lần: 24/24 đúng mã trạng thái; script không chạy phần kiểm tra của Postman; chưa chạy trong ứng dụng Postman |
| 2026-12-23 | [TEST_API_POSTMAN_MAP.md](TEST_API_POSTMAN_MAP.md): sections ⑩ candidates, ⑪ candidate files, two T6-17 rows in ⑧; summary 99 rows / thêm mục ⑩, ⑪ và hai dòng T6-17 | `DRAFT` | Claude Code (S04) | One row per new automated case (31) / Mỗi ca tự động mới một dòng (31) |
| 2026-12-25 | T7 Postman collection (23 requests), environment, `t7-test-data.sql`, `t7-cleanup.sql`; [TEST_API_POSTMAN_MAP.md](TEST_API_POSTMAN_MAP.md) sections ⑫ ⑬ and a T7-4 row in ⑧ / bộ kiểm tra thủ công T7 | `DRAFT` | Claude Code (S04) | Replayed by a scratch script on a disposable database loaded with `t7-test-data.sql` and the real app: 23/23 statuses as expected. The script checks statuses and passes IDs, not the Postman test scripts; not run in the Postman app (U-19) / Phát lại bằng script: 23/23 đúng mã trạng thái; chưa chạy trong ứng dụng Postman |
| 2026-12-25 | Catalog rows #1, #2, #5, #6 and the T2 run step: the T2 and T3 checks are YAML collections; the JSON files listed before no longer exist (X5) / danh mục và bước chạy T2: bộ T2, T3 là collection YAML; các file JSON cũ không còn | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Documentation only; the older status log rows that mention JSON are kept as history / Chỉ sửa tài liệu; giữ nguyên các dòng nhật ký cũ |
