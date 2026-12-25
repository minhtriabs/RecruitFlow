# Backend workflow and worktrees / Quy trình và worktree backend

> Prepared with S01 on 2026-12-04. WF-01 to WF-04 are `ACCEPTED` by the Project Owner (section 8). Acceptance does not authorize a task; each task is assigned separately. / Soạn bằng S01 ngày 2026-12-04. Project Owner đã duyệt WF-01 đến WF-04 (mục 8). Duyệt quy trình chưa phải giao task; mỗi task được giao riêng.

**Based on / Căn cứ:** [router groups](../../contracts/09-router-groups.md) (accepted / đã duyệt), [data ownership](../../contracts/08-data-ownership.md), agent roles in the project instructions / vai trò agent trong hướng dẫn dự án.

**Worktree** (git): a second working folder of the same repository, on its own branch. Two tasks can be changed at the same time without mixing files. / Thư mục làm việc thứ hai của cùng repository, trên nhánh riêng. Hai task có thể sửa cùng lúc mà không lẫn file.

## 1. Recommendation / Khuyến nghị

**EN:** Work in **one lane** until sign-in and organizations are done, then in **at most two lanes**: recruitment with interviews, and billing. Do not open one worktree per module from the start: every module needs the same frame, session and membership checks, so early parallel work would wait or conflict, and one Owner has to review everything.

**VI:** Làm **một luồng** cho đến khi xong đăng nhập và tổ chức, sau đó **tối đa hai luồng**: tuyển dụng kèm phỏng vấn, và billing. Không mở mỗi module một worktree ngay từ đầu: module nào cũng cần chung phần khung, session và kiểm tra thành viên, nên làm song song sớm sẽ phải chờ hoặc xung đột, và một mình Owner phải duyệt tất cả.

```
Stage 1 (one lane)    T1 frame → T2 auth → T3 organization → T4 members, invitations
                                                                   │
Stage 2 (two lanes)                                ┌───────────────┴───────────────┐
                                   Lane A: T5 → T6 → T7 → T8        Lane B: T9 → T10 → T11
                                   recruitment, interviews          billing
```

## 2. Tasks / Các task

Each task is one branch and one review. / Mỗi task là một nhánh và một lần duyệt.

| Task | Content / Nội dung | Endpoints | Count | Needs / Cần | Open questions / Câu hỏi mở |
|---|---|---|---:|---|---|
| T1 | Frame: `app.ts` with all 17 routers mounted but empty, errors, database, checks of zones A–C / Khung: gắn sẵn 17 router còn trống, lỗi, database, bước kiểm tra các vùng | — | 0 | Section 4 done / Xong mục 4 | Input-validation library / Thư viện kiểm tra dữ liệu |
| T2 | Sign in, sign out, me / Đăng nhập, đăng xuất, thông tin của tôi | ID-01, ID-02, ID-03 | 3 | T1 | Session lengths / Thời hạn session |
| T3 | Create and view an organization / Tạo và xem tổ chức | OR-01, OR-02, OR-03, OR-04, OR-05, OR-06 | 6 | T2 | — |
| T4 | Members, ownership, invitations (billing access removed by T4-2a, 2026-12-15) / Thành viên, chuyển Owner, lời mời (bỏ quyền billing theo T4-2a) | MB-01, MB-02, MB-04, IV-01, IV-02, IV-03, IV-04, IV-05, IV-06 | 9 | T3 | Q-02 (email), Q-09 |
| T5 | Jobs, pipeline stages / Job, các bước tuyển dụng | JB-01, JB-02, JB-03, JB-04, JB-05, JB-06, JB-07, PL-01, PL-02, PL-03, PL-04, PL-05 | 12 | T4 | — |
| T6 | Candidates, files / Ứng viên, file | CD-01, CD-02, CD-03, CD-04, CD-05, CD-06, CF-01, CF-02, CF-03, CF-04 (CD-06, CF-04 added by T6-3, T6-6) | 10 | T5 | Q-03, Q-04, Q-11 decided 2026-12-23 (T6-1, T6-2, T6-5, T6-7) / đã chốt |
| T7 | Applications, dashboard / Hồ sơ, dashboard | AP-01, AP-02, AP-03, AP-04, AP-05, AP-06, AP-07, AP-08, AP-09, DB-01 (AP-09 added by T7-2) | 10 | T6 | — |
| T8 | Interviews, feedback / Phỏng vấn, đánh giá | IN-01, IN-02, IN-03, IN-04, IN-05, IN-06, IN-07, IN-08, FB-01, FB-02, FB-03 | 11 | T7 | Q-05 |
| T9 | Plans, trial, read invoices / Gói, dùng thử, xem hóa đơn | PN-01, SB-01, SB-06, NV-01, NV-02 | 5 | T4 | Q-06 |
| T10 | Buy, renew, change, cancel, pay / Mua, gia hạn, đổi, hủy, thanh toán | SB-02, SB-03, SB-04, SB-05, PY-01, PY-02 | 6 | T9 | Q-07, payment accounts / tài khoản cổng thanh toán |
| T11 | Provider notifications, timed job / Thông báo từ cổng, tác vụ định kỳ | WH-01, WH-02 | 2 | T10 | Provider documents / Tài liệu cổng |
| Later / Sau | Password reset, email verification / Đặt lại mật khẩu, xác minh email | ID-04, ID-05, ID-06, ID-07 | 4 | Email service / Dịch vụ email | Q-02, Q-14 |

If T5 starts before T9, a local script provides a plan and a trial, because zone C3 requires one. / Nếu T5 làm trước T9, cần script local tạo gói và dùng thử, vì vùng C3 yêu cầu.

**P-2 (Project Owner, 2026-12-10):** T3 already needs it (`GET /o`, `PATCH /o` are in zone C3). A development-only script in `database/dev-seeds/` creates a sample plan and a trial for test organizations; it is planned and built inside T3. Real plans, prices and entitlements (Q-06) come with T9. / T3 đã cần script này (`GET /o`, `PATCH /o` nằm ở vùng C3). Một script chỉ dùng cho môi trường phát triển, đặt trong `database/dev-seeds/`, tạo gói mẫu và dùng thử cho tổ chức thử nghiệm; được lập kế hoạch và làm trong T3. Gói, giá, quyền lợi thật (Q-06) làm ở T9.

## 3. Steps of one task / Các bước của một task

| # | Step EN | Bước VI | Who / Ai |
|---:|---|---|---|
| 1 | Assign the task; answer its open questions | Giao task; trả lời câu hỏi mở | Project Owner |
| 2 | Plan: files, rules, how it will be checked. No code yet | Kế hoạch: file, quy tắc, cách kiểm tra. Chưa viết code | Claude Code |
| 3 | Approve the plan | Duyệt kế hoạch | Project Owner |
| 4 | Write the code on the task's branch | Viết code trên nhánh của task | Claude Code |
| 5 | Check: types, then real requests against a local database. Automated tests for sign-in, separation between organizations, permissions and payments (WF-04). Update the READMEs the task affects: catalog, status log, and the description and status text at the top, also of parent folders and the root `README.md` when needed (R2, 2026-12-25) | Kiểm tra: kiểu dữ liệu, rồi gọi API thật với database local. Test tự động cho đăng nhập, cách ly tổ chức, phân quyền, thanh toán (WF-04). Cập nhật các README bị task ảnh hưởng: danh mục, nhật ký, đoạn mô tả và trạng thái ở đầu file, cả thư mục cấp trên và `README.md` gốc khi cần (R2, 2026-12-25) | Claude Code |
| 6 | Review | Review | Codex |
| 7 | Fix findings | Sửa theo phát hiện | Claude Code |
| 8 | Accept; merge; then start the next task from the new `main` | Nghiệm thu; merge; rồi bắt đầu task sau từ `main` mới | Project Owner |
| 8a | After acceptance, set the accepted state in the same READMEs (R2) | Sau khi nghiệm thu, ghi trạng thái đã nghiệm thu vào các README đó (R2) | Claude Code, recording the Project Owner's acceptance / ghi nghiệm thu của Project Owner |

Git commands run only when the Owner asks for them. / Lệnh git chỉ chạy khi Owner yêu cầu.

## 4. Before the first worktree / Trước khi tạo worktree đầu tiên

A worktree contains only committed files. / Worktree chỉ chứa file đã commit.

| # | EN | VI | Why / Lý do |
|---|---|---|---|
| P1 | Commit `contracts/`, migrations `006` and `007`, the new scripts and tests | Commit `contracts/`, migration `006`, `007`, script và test mới | They were not committed when this session began; a new worktree would miss them / Khi phiên này bắt đầu chúng chưa được commit; worktree mới sẽ thiếu |
| P2 | Push `main`, or set `worktree.baseRef` to `head` | Push `main`, hoặc đặt `worktree.baseRef` là `head` | Claude Code starts from the remote default branch by default / Mặc định Claude Code lấy nhánh chính trên remote |
| P3 | Run `006`, `007` and the seed on the local database | Chạy `006`, `007` và seed trên database local | The API needs 33 tables / API cần 33 bảng |
| P4 | Keep a copy of `v1-permission-pipeline-requirements.md` in the main folder | Giữ một bản `v1-permission-pipeline-requirements.md` ở thư mục chính | By our records it exists only in the old worktree `bold-williams-7ddb03`; `docs/` is ignored by git, so removing that worktree loses it / Theo ghi nhận, file chỉ có trong worktree cũ; `docs/` bị git bỏ qua nên xóa worktree là mất |
| P5 | Run `pnpm install` in each new worktree | Chạy `pnpm install` trong mỗi worktree mới | Each worktree has its own `node_modules`; pnpm 11.25.0 is installed on this machine / Mỗi worktree có `node_modules` riêng; máy đã có pnpm 11.25.0 |
| P6 | Add `.worktreeinclude` with the lines below | Thêm `.worktreeinclude` với các dòng bên dưới | These files are ignored by git, so agents would miss their instructions / Các file này bị git bỏ qua nên agent sẽ thiếu hướng dẫn |

```
CLAUDE.md
AGENTS.md
.agents/
```

Do not list `.env`: a copy would make both lanes use one database. Claude Code reads this file only for worktrees it creates. / Không thêm `.env`: sao chép sẽ khiến hai luồng dùng chung một database. Claude Code chỉ dùng file này cho worktree do nó tạo.

Sources / Nguồn: [Claude Code worktrees](https://code.claude.com/docs/en/worktrees), [git worktree](https://git-scm.com/docs/git-worktree), [pnpm](https://pnpm.io/git-worktrees).

## 5. Worktree layout / Bố trí worktree

Names and ports are examples. / Tên và cổng là ví dụ.

| Folder / Thư mục | Branch / Nhánh | Used for / Dùng cho | `API_PORT` | Database |
|---|---|---|---:|---|
| `recruitment-talent-saas/` | `main` | Reading, review, contracts, merging / Đọc, review, contract, merge | 4000 | `recruitment_saas` |
| `.claude/worktrees/api-a/` | `api/t1-frame`, then T2–T8 / rồi T2–T8 | Stage 1, then lane A / Giai đoạn 1, rồi luồng A | 4001 | `recruitment_saas_a` |
| `.claude/worktrees/api-b/` | `api/t9-trial`, then T10, T11 / rồi T10, T11 | Lane B, from stage 2 / Luồng B, từ giai đoạn 2 | 4002 | `recruitment_saas_b` |

- The folder stays; each task starts a new branch in it. Each folder has its own `.env`, written by the Owner. / Thư mục giữ nguyên; mỗi task tạo nhánh mới trong đó. Mỗi thư mục có `.env` riêng do Owner tạo.
- One branch can be open in only one worktree. / Một nhánh chỉ mở được ở một worktree.
- Before removing a worktree, save its ignored files (`.env`, `docs/`). / Trước khi xóa worktree, lưu lại các file bị git bỏ qua.

## 6. Who may change what / Ai được sửa gì

| Path | Lane A | Lane B | Rule EN | Quy tắc VI |
|---|:-:|:-:|---|---|
| `src/modules/recruitment/`, `interviews/` | ✓ | – | | |
| `src/modules/billing/` | – | ✓ | | |
| `src/modules/auth/`, `audit/`, `organizations/` | – | – | Finished in stage 1; a change is its own small task | Xong ở giai đoạn 1; muốn sửa thì tách task nhỏ |
| `src/app.ts`, `src/shared/` | – | – | Same. T1 mounts all routers so that later tasks do not edit `app.ts`. Exceptions: T3 passes the default-stage function and T4 the member-capacity function to `organizations` ([ARCHITECTURE.md](ARCHITECTURE.md) §2; Project Owner, 2026-12-09 and 2026-12-20) | Như trên. T1 gắn sẵn mọi router để task sau không phải sửa `app.ts`. Ngoại lệ: T3 truyền hàm tạo stage mặc định, T4 truyền hàm sức chứa thành viên cho `organizations` (§2; Project Owner, 2026-12-09 và 2026-12-20) |
| `database/migrations/` | – | – | One migration at a time, merged to `main` first; `migrate.js` refuses duplicate numbers | Mỗi lần một migration, merge vào `main` trước; `migrate.js` từ chối số trùng |
| `package.json`, `pnpm-lock.yaml` | – | – | Same | Như trên |
| `contracts/` | – | – | Changed on `main` with the Owner's approval | Sửa trên `main` khi Owner duyệt |
| `dev-inspect/` | ✓ | ✓ | Zone D (Project Owner, 2026-12-12): every task that adds tables adds their read-only queries and Postman requests in the same task (DI-5) | Vùng D: task nào thêm bảng thì thêm truy vấn chỉ đọc và request Postman trong cùng task (DI-5) |

When `main` changes, each lane takes the change before it continues. / Khi `main` thay đổi, mỗi luồng cập nhật trước khi làm tiếp.

## 7. Alternatives / Phương án khác

| Option / Phương án | For / Lợi | Against / Hại |
|---|---|---|
| No worktree, one task after another / Không dùng worktree, làm tuần tự | Simplest; one database, one `.env` / Đơn giản nhất | Billing waits for recruitment, or the reverse / Billing phải chờ tuyển dụng, hoặc ngược lại |
| **One lane, then two** / **Một luồng, rồi hai** | Parallel only where modules are independent / Chỉ song song ở chỗ độc lập | Two databases and two `.env` files / Hai database, hai `.env` |
| Five worktrees, one per module / Năm worktree, mỗi module một cái | Looks fastest / Trông nhanh nhất | Modules depend on each other; five reviews at once; most conflicts / Các module phụ thuộc nhau; duyệt năm nơi cùng lúc; nhiều xung đột nhất |

If billing questions (Q-06, Q-07) stay open, lane B has little to do, and the first option is enough. / Nếu Q-06, Q-07 chưa được trả lời thì luồng B gần như không có việc, và phương án đầu là đủ.

## 8. Decisions / Quyết định

| ID | Question / Câu hỏi | Recommendation / Khuyến nghị | Status |
|---|---|---|---|
| WF-01 | Steps and roles of section 3? / Các bước và vai trò ở mục 3? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-04 |
| WF-02 | Task order T1–T11 (section 2)? / Thứ tự task? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-04 |
| WF-03 | One lane for stage 1, at most two later? / Một luồng ở giai đoạn 1, sau đó tối đa hai? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-04 |
| WF-04 | Automated API tests only for sign-in, separation between organizations, permissions and payments? / Chỉ test tự động API cho bốn phần này? | Yes / Có | `ACCEPTED`, Project Owner, 2026-12-04; deferred by WF-05 / hoãn theo WF-05 |
| WF-05 | Defer the automated tests of WF-04, including the architecture tests? / Hoãn test tự động của WF-04, kể cả test kiến trúc? | Decided by the Owner; Claude Code had recommended adding them by T2 / Owner quyết định; Claude Code từng khuyến nghị bổ sung chậm nhất ở T2 | `ACCEPTED`, Project Owner, 2026-12-09. Deferred, not dropped: tasks are checked by type check, manual requests and review until the Owner restarts testing. T1 accepted without tests / Hoãn, không bỏ: task được kiểm tra bằng kiểm tra kiểu, gọi API thủ công và review cho tới khi Owner cho làm lại test. T1 được nghiệm thu không có test |
| WF-06 | Restart the automated tests deferred by WF-05? / Bật lại test tự động đã hoãn theo WF-05? | Yes, in the order: sessions and sign-in → zone C checks and permission matrix → organizations and tenant isolation → concurrent `PATCH /o` → architecture tests / Có, theo thứ tự: session, đăng nhập → kiểm tra vùng C, ma trận quyền → tổ chức, cách ly tổ chức → `PATCH /o` đồng thời → test kiến trúc | `ACCEPTED`, Project Owner, 2026-12-14 (Q-T1). Replaces WF-05 / Thay WF-05 |
| WF-07 | Which database do API tests use? / Test API dùng database nào? | A disposable database created and dropped by each run, local host, name ending `_test`, never `recruitment_saas` or `recruitment_saas_test`. Created by a local admin given in `TEST_ADMIN_DATABASE_URL` / Database tạm, mỗi lần chạy tạo rồi xóa, chỉ local, tên kết thúc `_test`, không bao giờ là hai database của Owner. Tạo bằng tài khoản admin local trong `TEST_ADMIN_DATABASE_URL` | `ACCEPTED`, Project Owner, 2026-12-14 (Q-T2) |
| WF-08 | May tests write directly to the test database to build states the API cannot create (expired sessions, held row locks)? / Test được ghi thẳng vào database test để tạo trạng thái API không tạo được? | Yes, only on the disposable database of WF-07, as `recruitflow_migrator` / Có, chỉ trên database tạm của WF-07, bằng `recruitflow_migrator` | `ACCEPTED`, Project Owner, 2026-12-14 (Q-T3) |
| WF-09 | Who writes and who verifies the tests? / Ai viết, ai xác minh test? | Claude Code writes them from the Codex S05 strategy; Codex runs them independently (S05 phase B); the Project Owner accepts / Claude Code viết theo chiến lược S05 của Codex; Codex chạy độc lập; Project Owner nghiệm thu | `ACCEPTED`, Project Owner, 2026-12-14 (Q-T4) |
