# S05 Verification Report: T1–T3 / Báo cáo xác minh S05: T1–T3

> `artifact_status: DRAFT` · `work_status: DRAFT` · Independent review and partial execution by Codex on 2026-12-15. This is not Project Owner acceptance. / Codex review độc lập và chạy được một phần ngày 2026-12-15. Báo cáo này không phải nghiệm thu của Project Owner.

## 1. Scope, sources, and environment / Phạm vi, nguồn và môi trường

**EN.** Reviewed T3 OR-01..OR-06 against contracts 01, 02, 03, 06, 07 and 08, I/O identity-organization, architecture and workflow rules; reviewed organization/auth module boundaries, seeds 001/003, `seed.js`, `dev-trial.sql`, the manual T3 fixture and cleanup, Zone D, and the automated tests. Read the required folder README files first. No code, test, contract, migration, seed, grant, or `.env` was changed or read. No git command was run. No database was created or contacted.

Sources read: `apps/api/README.md`, `tests/README.md`, `tests/TEST_STRATEGY_T1_T2.md`, `WORKFLOW.md`, `ARCHITECTURE.md`, `HANDOFF_CODEX_S05_T3.md`; the relevant API source and test files; `database/README.md`, seed/script/grant/test README files and named SQL/JS files; `dev-inspect/README.md` and source; `contracts/README.md`, 01–03, 06–08, 08 data ownership, and `io/identity-organization.md`. The requested `contracts/07` is named `07-gaps-and-decisions.md` in the catalog and was reviewed under that actual name. Contract artifacts remain DRAFT where their README says so; recorded Project Owner decisions are treated as the stated criteria, not blanket approval of every proposal.

**VI.** Đã review T3 OR-01..OR-06 theo contracts 01, 02, 03, 06, 07 và 08, I/O identity-organization, quy tắc kiến trúc/workflow; đã xem ranh giới module organization/auth, seed 001/003, `seed.js`, `dev-trial.sql`, fixture và cleanup thủ công T3, Zone D, cùng bộ test tự động. Đã đọc README bắt buộc của từng thư mục trước. Không sửa code, test, contract, migration, seed, grant; không đọc `.env`; không chạy lệnh git. Không tạo hoặc kết nối database.

Nguồn đã đọc: các README `apps/api`, `tests`, chiến lược test và database; `WORKFLOW.md`, `ARCHITECTURE.md`, handoff; source API và test liên quan; các README seed/script/grant/database cùng SQL/JS được nêu; README và source `dev-inspect`; `contracts/README.md`, contracts 01–03, 06–08 và `io/identity-organization.md`. File được handoff gọi là `contracts/07` có tên thực tế `07-gaps-and-decisions.md` theo catalog và đã được đọc theo tên đó. Những contract được ghi DRAFT vẫn là DRAFT; các quyết định Project Owner được dùng làm tiêu chí đã nêu, không suy diễn rằng mọi đề xuất đều đã duyệt.

**Execution environment / Môi trường chạy:** Windows PowerShell; Node.js `v24.14.1`; pnpm `11.25.0`; PostgreSQL 18 Windows service was observed running, but `psql` was unavailable and no test-only `TEST_ADMIN_DATABASE_URL`, `DATABASE_URL`, or `API_DATABASE_URL` was present. No PostgreSQL server version was independently queried. The disposable database name pattern is `rf_api_<8 hex>_test`; no name was generated because setup stopped before connecting. To prevent dotenv from loading the project `.env`, database commands were run with `DOTENV_CONFIG_PATH` set to a nonexistent path inside `apps/api`.

**Môi trường thực thi:** Windows PowerShell; Node.js `v24.14.1`; pnpm `11.25.0`; quan sát thấy dịch vụ Windows PostgreSQL 18 đang chạy nhưng không có `psql`, và không có các biến test-only `TEST_ADMIN_DATABASE_URL`, `DATABASE_URL`, `API_DATABASE_URL`. Không truy vấn độc lập phiên bản server PostgreSQL. Mẫu tên database dùng một lần là `rf_api_<8 hex>_test`; không có tên nào được sinh vì setup dừng trước khi kết nối. Để dotenv không nạp `.env` của dự án, các lệnh database được chạy với `DOTENV_CONFIG_PATH` trỏ đến một file không tồn tại trong `apps/api`.

## 2. Commands and results / Lệnh và kết quả

| Command / Lệnh | Result / Kết quả |
|---|---|
| `pnpm typecheck` | PASS, exit 0 (`tsc`). / ĐẠT, exit 0 (`tsc`). |
| `pnpm test` | First sandbox attempt failed before test execution (`spawn EPERM`). Rerun with process-spawn permission: 11/11 pass, 0 fail. / Lần đầu bị `spawn EPERM` trước khi chạy test. Chạy lại có quyền spawn: 11/11 đạt, 0 lỗi. |
| `pnpm test:api` with `DOTENV_CONFIG_PATH` set to nonexistent file | BLOCKED; setup failed at `TEST_ADMIN_DATABASE_URL is required`. Test hook did not create a database; test cases were not executed. Node’s test harness consequently reports child cases as failed/cancelled, which is a setup failure, not 52 feature-test results. / BỊ CHẶN; setup báo thiếu `TEST_ADMIN_DATABASE_URL`. Hook không tạo database; không chạy ca test. Harness báo các ca con fail/cancel do setup, đây không phải kết quả 52 ca kiểm tính năng. |
| `RUN_SLOW_TESTS=1 pnpm test:api` with the same dotenv override | BLOCKED for the same missing variable; S-10 and C-4 were registered but not executed. / BỊ CHẶN vì thiếu biến trên; S-10 và C-4 được đăng ký nhưng không chạy. |
| `pnpm db:test` with the dotenv override | BLOCKED before connection: no `DATABASE_URL`; integration test rejected the missing/non-local URL. No schema/data was touched. / BỊ CHẶN trước kết nối: không có `DATABASE_URL`; test từ chối URL thiếu/không local. Không đụng schema/dữ liệu. |
| `pnpm db:test:plan` | PASS, 14/14, 0 fail. / ĐẠT, 14/14, 0 lỗi. |

Exact database-safe PowerShell invocations (the dotenv path does not exist and no database URLs were set):

```powershell
& { $env:DOTENV_CONFIG_PATH = 'D:\2026\recruitment-talent-saas\apps\api\.codex-no-env-file'; pnpm test:api }
& { $env:DOTENV_CONFIG_PATH = 'D:\2026\recruitment-talent-saas\apps\api\.codex-no-env-file'; $env:RUN_SLOW_TESTS = '1'; pnpm test:api }
& { $env:DOTENV_CONFIG_PATH = 'D:\2026\recruitment-talent-saas\apps\api\.codex-no-env-file'; pnpm db:test }
```

The other exact commands were `pnpm typecheck`, `pnpm test`, and `pnpm db:test:plan`, run from `apps/api`. The first `pnpm test` attempt was blocked by `spawn EPERM`; the successful rerun used the same command with permission for Node’s test runner to spawn its workers. / Các lệnh còn lại là `pnpm typecheck`, `pnpm test`, `pnpm db:test:plan`, chạy tại `apps/api`. Lần đầu `pnpm test` bị `spawn EPERM`; lần chạy lại thành công dùng cùng lệnh với quyền cho test runner tạo worker.

The requested comparison was 11/11; 50 pass + 2 skipped; 52/52 with slow cases; 29/29; 14/14. Independent evidence confirms 11/11 and 14/14 only. The API suites and database integration suite remain unverified here; reported historical/Owner results are not substituted for Codex execution. No disposable DB cleanup could be observed because none was created.

Kết quả tham chiếu được yêu cầu là 11/11; 50 đạt + 2 bỏ qua; 52/52 khi bật ca chậm; 29/29; 14/14. Bằng chứng độc lập hiện có chỉ xác nhận 11/11 và 14/14. API suite và database integration suite chưa được xác minh ở đây; kết quả lịch sử/Project Owner không thay thế kết quả Codex tự chạy. Không thể quan sát cleanup database vì không có database nào được tạo.

## 3. Findings / Phát hiện

### F-01 — Should fix: test commands can load `.env` implicitly

**Evidence:** `apps/api/tests/integration/run.test.ts:3` and `apps/api/database/tests/database.integration.test.js:1` import `dotenv/config`. Without an explicit override, those requested commands load the default `.env` before database safety guards run. I used a nonexistent `DOTENV_CONFIG_PATH`; I did not read `.env`.

**Impact/action:** This conflicts with the task’s no-`.env` boundary and can silently supply database URLs from a developer’s file. Document a safe phase-B invocation that disables dotenv loading, or remove implicit dotenv loading from test entrypoints and require explicit test-only environment values. Do not proceed with database verification until dedicated disposable-database credentials are supplied in the shell.

**Bằng chứng:** `apps/api/tests/integration/run.test.ts:3` và `apps/api/database/tests/database.integration.test.js:1` import `dotenv/config`. Nếu không ghi đè rõ ràng, các lệnh được yêu cầu sẽ nạp `.env` mặc định trước khi chạy chốt an toàn database. Tôi đã dùng `DOTENV_CONFIG_PATH` trỏ đến file không tồn tại; không đọc `.env`.

**Tác động/đề xuất:** Cách này xung đột giới hạn không đọc `.env` và có thể âm thầm lấy URL database từ file của developer. Hãy ghi rõ cách chạy phase B tắt dotenv hoặc bỏ nạp dotenv ngầm khỏi entrypoint test và yêu cầu biến test-only rõ ràng. Chưa chạy xác minh database cho đến khi có credentials của database disposable riêng trong shell.

### F-02 — Should fix: disposable test cleanup does not prove all URLs target one PostgreSQL instance

**Evidence:** `apps/api/tests/support/test-database.ts:25-40, 51-94` checks that each URL host is local and generates a guarded database name. It creates/drops using `TEST_ADMIN_DATABASE_URL`, but migrates and seeds through `DATABASE_URL`, then connects runtime tests through `API_DATABASE_URL`; it does not compare server identity/port across those URLs. A local URL on a different port/server could therefore receive the migrations while cleanup drops only the database on the admin server. No database was contacted in this run.

**Impact/action:** The advertised “always drops” property is not established when credentials refer to different local clusters. Before using this harness, add a safe same-server identity check for admin, migrator, and runtime connections and prove cleanup targets that same server; keep the generated-name and local-host guards. Severity reflects a cleanup/isolation gap, not evidence that a production database was touched.

**Bằng chứng:** `apps/api/tests/support/test-database.ts:25-40, 51-94` kiểm tra từng host là local và sinh tên database có guard. Script tạo/xóa bằng `TEST_ADMIN_DATABASE_URL`, migrate/seed bằng `DATABASE_URL`, rồi chạy API bằng `API_DATABASE_URL`, nhưng không so sánh identity/port của server giữa các URL. Một URL local đến server/cổng khác có thể nhận migration, trong khi cleanup chỉ xóa database trên server admin. Lần chạy này không kết nối database.

**Tác động/đề xuất:** Đặc tính “luôn xóa database” chưa được bảo đảm nếu credentials trỏ đến các cụm local khác nhau. Trước khi dùng harness, bổ sung kiểm tra identity cùng server an toàn cho admin, migrator và runtime, đồng thời xác nhận cleanup xóa trên chính server đó; giữ nguyên guard tên sinh ra và host local. Mức độ này phản ánh lỗ hổng cleanup/cách ly, không phải bằng chứng đã đụng production.

### F-03 — Should fix before acceptance: OR-04 response is not asserted

**Evidence:** `apps/api/tests/integration/organizations.suite.ts:86-93` asserts OR-03 `/o/me`; there is no direct `GET /o` test asserting the OR-04 organization payload. The permission suite at `permissions.suite.ts:15-21` checks only that `GET /o` returns 200 for six roles. It would pass if the response body contained the wrong organization fields or values.

**Action:** Add an OR-04 assertion for the returned organization identity, name, slug, timezone, and status (and the non-disclosing/authorization behavior required by the route contract).

**Bằng chứng:** `organizations.suite.ts:86-93` kiểm OR-03 `/o/me`; không có test `GET /o` trực tiếp khẳng định payload OR-04. `permissions.suite.ts:15-21` chỉ kiểm `GET /o` trả 200 với sáu role. Test vẫn có thể đạt nếu body trả sai trường hoặc giá trị.

**Đề xuất:** Thêm assertion OR-04 cho identity, name, slug, timezone, status của organization và hành vi authorization/không tiết lộ thông tin theo contract route.

### F-04 — Note: T3 rollback/audit assertions cover selected failures, not every transaction participant

**Evidence:** OR-01 tests verify a duplicate slug rolls back the newly inserted user (`organizations.suite.ts:44-53`) and verify successful creation has seven stages, one Owner, session, audit, and no trial (`:23-42`). OR-02 checks stage count and audit count (`:71-83`). There is no injected failure after each participant (stage provisioning, session creation, audit insert) to independently prove all partial writes roll back; OR-02 does not assert the audit actor/metadata or that exactly one default stage exists.

**Action:** Add bounded failure-injection coverage for the transaction boundary and assert complete before/after state. Strengthen OR-02 audit metadata (`via: create`) and default-stage assertions. Existing tests do meaningfully fail for the duplicate mapping, slug, timezone, case-preservation, no-trial, and unchanged-value rules.

**Bằng chứng:** Test OR-01 xác nhận duplicate slug rollback user mới (`organizations.suite.ts:44-53`) và khi thành công có 7 stage, 1 Owner, session, audit, không trial (`:23-42`). OR-02 kiểm số stage và số audit (`:71-83`). Chưa có lỗi được chèn sau từng participant (tạo stage, session, audit) để chứng minh độc lập mọi ghi dở được rollback; OR-02 chưa kiểm actor/metadata audit hoặc đúng một stage mặc định.

**Đề xuất:** Thêm kiểm tra failure injection giới hạn cho ranh giới transaction và so sánh toàn bộ trạng thái trước/sau. Tăng assertion metadata audit OR-02 (`via: create`) và stage mặc định. Các test hiện có vẫn có khả năng bắt lỗi mapping duplicate, slug, timezone, giữ nguyên hoa/thường, không tạo trial và không đổi giá trị không đổi.

### F-05 — Note: architecture tests are useful negative fixtures, not parser-level proofs

**Evidence:** `apps/api/tests/architecture/rules.ts:49-57, 69-87, 90-98` recognizes imports, SQL, and transaction controls with regular expressions. `architecture.test.ts:10-40` proves the checker catches representative deliberately bad strings, and the actual source scan passed in the 11-test run. Regex extraction can miss multiline/dynamic SQL, alternate import syntax, unlisted table names, or transaction calls hidden behind helpers; comments/string literals can also create false positives. These tests can fail, but their proof boundary is narrower than all TypeScript/SQL semantics.

**Action:** Keep the current negative fixtures and state the static rule limitations. For stronger enforcement, parse TypeScript AST and explicitly inventory all table names/SQL sources; retain human review for transaction semantics and participant ownership.

**Bằng chứng:** `rules.ts:49-57, 69-87, 90-98` nhận diện import, SQL và transaction bằng regex. `architecture.test.ts:10-40` chứng minh checker bắt được một số chuỗi vi phạm cố ý; lượt quét source hiện tại đạt trong lần chạy 11 test. Regex có thể bỏ sót SQL động/nhiều dòng, cú pháp import khác, bảng chưa có trong danh sách hoặc transaction ẩn sau helper; comment/string cũng có thể tạo false positive. Các test có khả năng fail, nhưng phạm vi chứng minh hẹp hơn ngữ nghĩa TypeScript/SQL đầy đủ.

**Đề xuất:** Giữ fixture sai hiện có và ghi rõ giới hạn kiểm tra tĩnh. Nếu cần cưỡng chế mạnh hơn, dùng TypeScript AST và inventory đầy đủ tên bảng/nguồn SQL; tiếp tục review thủ công ngữ nghĩa transaction và ownership participant.

### F-06 — Note: concurrency evidence has timing and observability limits

**Evidence:** `organization-concurrency.suite.ts:10-34` infers blocked requests from ungranted `pg_locks` joined to `pg_stat_activity` and polls up to 100 × 20 ms for each arrival. This is a real PostgreSQL signal and is stronger than asserting final state alone, but it counts all ungranted locks from the application name in the test DB, not specifically the target organization row lock; timeout/load can make the wait-count assertion flaky or fail before both requests are observed. C-4 adds an 11-second wall-clock hold; S-6 waits 3 seconds and S-10 waits 6 seconds. Slow coverage is intentionally skipped unless enabled.

**Action:** Scope lock observation to the expected relation/lock and connection/request identity where PostgreSQL exposes them; record timeout as a distinct failure. Keep slow tests in a scheduled/explicit verification run.

**Bằng chứng:** `organization-concurrency.suite.ts:10-34` suy ra request đang chờ từ `pg_locks` chưa được cấp, nối với `pg_stat_activity`, rồi poll tối đa 100 × 20 ms cho mỗi request. Đây là tín hiệu PostgreSQL thật, tốt hơn chỉ kiểm state cuối, nhưng đang đếm mọi lock chưa cấp của application name trong database test chứ không riêng row lock của organization mục tiêu; timeout/tải có thể gây flaky hoặc fail trước khi quan sát đủ request. C-4 giữ lock 11 giây; S-6 chờ 3 giây, S-10 chờ 6 giây. Ca chậm được bỏ qua nếu không bật rõ.

**Đề xuất:** Giới hạn quan sát lock theo relation/lock và identity connection/request khi PostgreSQL cho phép; phân loại timeout riêng. Giữ ca chậm trong lượt xác minh định kỳ/chủ động.

### F-07 — Note: billing-grant behavior and runtime grants are only partially proved

**Evidence:** `permissions.suite.ts:47-74` checks whether billing permissions appear in `GET /o/me`, including absent/revoked grants and demotion. No T3 route consumes `payment.manage` or `subscription.manage`, so this is currently a valid check of effective permission calculation, not proof of a billing endpoint’s access control. The suite does not query the exact grants on `recruitflow_app` or test forbidden writes; `db:test` runs as the migrator role. The runtime test server does use the application URL, but its exercised endpoints do not establish the complete least-privilege matrix.

**Action:** Preserve this check and add exact privilege/negative-write checks for the disposable DB (and route-level grant enforcement when T4 billing-grant routes exist). Do not infer runtime grant correctness solely from `/o/me`.

**Bằng chứng:** `permissions.suite.ts:47-74` kiểm tra quyền billing có xuất hiện trong `/o/me` hay không, gồm grant vắng/thu hồi và hạ role. T3 chưa có route dùng `payment.manage` hoặc `subscription.manage`, nên đây là kiểm hợp lệ cách tính effective permissions, không chứng minh kiểm soát quyền tại endpoint billing. Suite không truy vấn chính xác grants của `recruitflow_app` hoặc thử ghi bị cấm; `db:test` chạy bằng role migrator. Server test dùng URL application role nhưng endpoint được gọi chưa chứng minh ma trận least privilege đầy đủ.

**Đề xuất:** Giữ kiểm tra hiện tại và thêm truy vấn privilege/negative-write trên DB disposable (và kiểm route khi T4 có endpoint grant billing). Không suy ra tính đúng của grants runtime chỉ từ `/o/me`.

### F-08 — Note: seed 001 status records conflict

**Evidence:** Current `database/seeds/001_permissions_and_role_permissions.sql` contains 37 permission entries and a repeatable insert of role mappings without adding the two billing-management permissions to Admin. `database/seeds/README.md` records a 2026-12-10 implementation row as DRAFT because the file/comment changed, but its independent-verification table still has a 2026-12-04 VERIFIED row. The current static seed matches the documented intended Owner-only billing grants; `db:test` could not be rerun, so current database effects were not independently confirmed.

**Action:** Reconcile the seed README’s status history. Do not call the current seed VERIFIED again until the changed artifact has been independently run/checked on a disposable database.

**Bằng chứng:** `001_permissions_and_role_permissions.sql` hiện có 37 permission và insert mapping có thể chạy lại; Admin không được thêm hai quyền quản lý billing. `database/seeds/README.md` ghi hàng triển khai ngày 2026-12-10 là DRAFT vì file/comment đổi, nhưng bảng xác minh độc lập vẫn có hàng VERIFIED ngày 2026-12-04. Seed tĩnh hiện khớp chủ đích chỉ Owner có quyền billing; không chạy lại được `db:test`, nên hiệu quả trên database chưa được xác nhận độc lập.

**Đề xuất:** Đồng bộ lịch sử trạng thái trong README seed. Không ghi lại VERIFIED cho artifact hiện tại trước khi chạy/kiểm tra độc lập trên database disposable.

### F-09 — Note: T3 cleanup trigger change is transactionally contained, but database targeting is a human guard

**Evidence:** `tests/manual/t3-cleanup.sql:14-23` does `BEGIN`, disables the append-only audit trigger, deletes matching T3 rows, reenables it, and commits. The table lock and transactional DDL mean other transactions do not observe the trigger disabled; rollback also restores its state. The script is explicitly development-only, but it has no runtime guard that the current database is disposable, and its `t3-%` / `t3.%@example.com` predicates are broad within that database.

**Action:** The temporary trigger disable is not intrinsically unsafe under the stated owner/local-test assumptions. Safer cleanup is to put manual fixtures in a dedicated disposable database and drop that database after checks, avoiding trigger disabling and broad deletes. If retaining this script, add a database-identity guard before `BEGIN` and narrow fixture identifiers.

**Bằng chứng:** `tests/manual/t3-cleanup.sql:14-23` mở transaction, tắt trigger append-only audit, xóa dòng T3 khớp điều kiện, bật lại trigger rồi commit. Khóa bảng và DDL trong transaction khiến transaction khác không thấy trigger bị tắt; rollback cũng phục hồi trạng thái. Script ghi rõ chỉ dùng phát triển nhưng không có runtime guard xác nhận database hiện tại disposable; predicate `t3-%` / `t3.%@example.com` rộng trong database đó.

**Đề xuất:** Việc tắt trigger tạm không tự thân nguy hiểm theo giả định dùng owner/local-test đã nêu. Cách cleanup an toàn hơn là đặt fixture thủ công trong database disposable riêng rồi drop database sau khi kiểm tra, tránh tắt trigger và xóa theo mẫu rộng. Nếu giữ script, thêm guard identity database trước `BEGIN` và thu hẹp định danh fixture.

## 4. T3 implementation review / Review triển khai T3

**EN.** Static review found the requested design points present in source:

- OR-01/02 write organization, Owner membership, stages and audit within one `withTransaction`; OR-01 also creates user/session. Unique violations are mapped after `withTransaction` rejects (rollback has completed), and only named constraints map to `email` or `slug` (`organization.service.ts:24-33, 84-113`).
- OR-01 hashes the password before opening the transaction (`:84-96`). Slug validation trims and checks lowercase slug shape without lowercasing the input (`organization.schemas.ts:5-7`). Timezone validity uses exact PostgreSQL `pg_timezone_names` lookup (`organization.repository.ts:59-65`). No trial is created (`organization.service.ts:70-82`).
- OR-05 locks the organization row, compares each provided value with stored state, updates only changed fields, and audits only actual changes (`organization.service.ts:143-170`; repository `:35-55`).
- `app.ts` passes `provisionDefaultStages` from the composition root; the organizations module does not import recruitment implementation. Auth and recruitment expose transaction participants. The source tree passed the available architecture scan. No confirmed T3 implementation defect was established by static review; database-backed behavior is not independently verified.
- Seed 003 uses `ON CONFLICT DO NOTHING` for plans and entitlements and matches G-1..G-6 catalog values by inspection. `seed.js` runs 001 then 003 in one transaction and takes the database lock. `dev-trial.sql` is separated from global `db:seed`, only inserts a 14-day starter trial, and skips missing/current-subscription organizations.
- Zone D is outside `src/`, binds only to `127.0.0.1`, uses local/production-name guards from `database-config.js`, sets `default_transaction_read_only=on` and a 5-second timeout, caps rows at 500, and does not select password/token hashes. This is source review, not a Codex runtime test.

**VI.** Review tĩnh thấy các điểm thiết kế được yêu cầu hiện diện trong source:

- OR-01/02 ghi organization, Owner membership, stage và audit trong một `withTransaction`; OR-01 thêm user/session. Lỗi unique được ánh xạ sau khi `withTransaction` reject (rollback đã xong), chỉ constraint định danh mới ánh xạ thành `email` hoặc `slug` (`organization.service.ts:24-33, 84-113`).
- OR-01 hash mật khẩu trước khi mở transaction (`:84-96`). Schema trim và kiểm hình dạng slug chữ thường mà không tự đổi chữ thường (`organization.schemas.ts:5-7`). Timezone được tra chính xác trong `pg_timezone_names` của PostgreSQL (`organization.repository.ts:59-65`). Không tạo trial (`organization.service.ts:70-82`).
- OR-05 khóa row organization, so từng giá trị được gửi với giá trị đang lưu, chỉ update field đã đổi và chỉ audit thay đổi thực (`organization.service.ts:143-170`; repository `:35-55`).
- `app.ts` truyền `provisionDefaultStages` từ composition root; module organizations không import implementation recruitment. Auth và recruitment cung cấp transaction participant. Source tree đạt architecture scan hiện có. Review tĩnh chưa xác nhận lỗi triển khai T3 cụ thể; hành vi dựa database chưa được xác minh độc lập.
- Seed 003 dùng `ON CONFLICT DO NOTHING` cho plan và entitlement và nhìn chung khớp catalog G-1..G-6. `seed.js` chạy 001 rồi 003 trong một transaction và khóa database. `dev-trial.sql` tách khỏi `db:seed` toàn cục, chỉ thêm trial Starter 14 ngày và bỏ qua organization không tồn tại/đã có subscription hiện hành.
- Zone D nằm ngoài `src/`, chỉ bind `127.0.0.1`, dùng guard local/tên database production từ `database-config.js`, đặt `default_transaction_read_only=on` và timeout 5 giây, giới hạn 500 dòng, không select hash password/token. Đây là review source, chưa phải test runtime của Codex.

## 5. Test design and coverage / Thiết kế test và độ bao phủ

**What can fail / Các test có khả năng bắt lỗi:** The architecture suite deliberately feeds representative bad and good fixtures; unit tests assert error mapping and selected config cases; integration cases assert HTTP status/body, persisted session digest, ownership, audit, no-trial behavior, rollback on duplicate slug, unchanged-value behavior, role matrix, and concurrent updates. Database tests assert constraints and seed catalog values. The passing architecture/unit run proves only its 11 declared cases, not all T1–T3 behavior.

**Limitations/gaps against `TEST_STRATEGY_T1_T2.md` and T3 risks / Hạn chế/thiếu so với chiến lược T1–T2 và rủi ro T3:**

- T1 gaps include transaction-manager runtime cases (failed callback, SQL error followed by a `COMMIT` that PostgreSQL turns into rollback, subsequent pool usability), health failure, request ID/cache headers, origin matrix, oversized body, and config/startup failure paths. The current unit config test is limited to valid values and `SUPPORT_CONTACT` missing/blank; it does not establish the whole startup/error/logging contract.
- T2 has substantial session coverage, but no statistical timing criterion is specified (the strategy itself leaves this open). The error unit test checks response redaction, not captured logs; its fake `{ code: '23514' }` has no PostgreSQL `severity`, so the observed test log contains the sentinel stack/message. This does not prove real PostgreSQL error messages leak, but it does mean the logging claim is untested.
- T3 lacks a direct OR-04 response assertion; OR-02 audit metadata/actor and exactly-one-default-stage assertions; injected rollback failures after stages/session/audit; and tests for manual `t3-test-data.sql`, `t3-cleanup.sql`, or `dev-trial.sql` guard/idempotence behavior. OR-06, no trial, slug case, exact timezone, duplicate mapping and no-op OR-05 do have assertions.
- Architecture regex checks can miss valid syntax variations and unknown tables. Negative fixtures establish representative sensitivity only.
- Concurrency tests use PostgreSQL lock observations and polling and are timing-sensitive. C-4, S-10 and S-6 incur real waits (approximately 11, 6 and 3 seconds respectively); S-10/C-4 are opt-in, so the default command omits two meaningful cases.
- Billing grants are checked only as effective permissions in `/o/me`, which is appropriate before a consuming billing endpoint exists but is not route authorization evidence. Exact `recruitflow_app` grants and denied-write behavior are not asserted by the current test suite.
- Seed 003 has database coverage in `database.integration.test.js` for the catalog, but this run could not execute it. Seed 001’s current contents statically preserve the intended owner-only billing permissions; the contradictory README status record remains unresolved pending a fresh database run.

Các test kiến trúc có fixture sai/đúng đại diện; unit test assert ánh xạ lỗi và một số cấu hình; integration test assert HTTP, digest session lưu trong DB, ownership, audit, không trial, rollback duplicate slug, no-op, role matrix và cập nhật đồng thời. Database test kiểm constraint và catalog seed. Lượt architecture/unit đạt chỉ chứng minh 11 ca đã khai báo, không chứng minh toàn bộ T1–T3.

Các khoảng trống gồm transaction-manager runtime (callback lỗi, SQL lỗi nhưng callback vẫn trả về khiến PostgreSQL rollback khi COMMIT, pool dùng tiếp được), health lỗi, request ID/cache headers, ma trận Origin, body quá cỡ và đường lỗi startup/config. Unit config hiện chỉ kiểm giá trị hợp lệ và `SUPPORT_CONTACT` thiếu/trống. T2 có session coverage đáng kể nhưng chưa có tiêu chí timing thống kê. Unit error chỉ kiểm response, không capture log; fake `{ code: '23514' }` thiếu `severity` PostgreSQL nên log quan sát được chứa sentinel trong stack/message. Điều này chưa chứng minh lỗi PostgreSQL thật bị lộ, nhưng logging chưa được test. T3 thiếu assert trực tiếp OR-04, metadata/actor audit OR-02 và đúng một default stage, failure injection rollback sau stages/session/audit, cũng như test guard/idempotence của fixture/cleanup/dev trial. OR-06, no trial, slug case, timezone chính xác, duplicate mapping và no-op OR-05 có assertion. Các giới hạn regex, concurrency lock polling, ca chờ thực và kiểm billing grant chỉ qua `/o/me` được nêu tại F-05..F-07.

## 6. Recommendation to the Project Owner / Khuyến nghị Project Owner

**Do not accept T2 or T3 yet.** This is a verification recommendation, not a decision on product acceptance. The independent run could not execute either API integration or database integration because this shell had no explicitly supplied disposable-database credentials; I deliberately did not read `.env` or use the observed PostgreSQL service. Resolve F-01/F-02, close at least the OR-04 and transaction rollback test gaps, then rerun the requested phase-B suites on a dedicated disposable PostgreSQL database. The currently passing typecheck, 11 unit/architecture cases, and 14 migration-plan tests are useful partial evidence only.

**Hiện chưa nên nghiệm thu T2 hoặc T3.** Đây là khuyến nghị về xác minh, không phải quyết định nghiệm thu sản phẩm. Lượt chạy độc lập không thể chạy API integration hoặc database integration vì shell không có credentials được cấp rõ cho database disposable; tôi chủ động không đọc `.env` hoặc sử dụng dịch vụ PostgreSQL quan sát được. Hãy xử lý F-01/F-02, đóng ít nhất khoảng trống OR-04 và rollback transaction, rồi chạy lại phase B trên PostgreSQL disposable riêng. Typecheck, 11 ca architecture/unit và 14 migration-plan test hiện đạt chỉ là bằng chứng một phần.
