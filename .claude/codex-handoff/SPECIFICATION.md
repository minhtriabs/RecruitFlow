# Handoff and report specification / Đặc tả bàn giao và báo cáo

> `artifact_status: DRAFT` — written by Claude Code on 2026-12-25 within [CONTRACT.md](CONTRACT.md); awaits Project Owner review. Built from what happened in the runs of T1–T7 (sandbox blocks, truncated reads, missing bookkeeping). / Soạn trong khuôn khổ CONTRACT.md; chờ Project Owner review. Dựa trên các sự cố thực tế ở T1–T7.

## 1. Folder and names / Thư mục và tên file

| Item / Mục | Rule EN | Quy tắc VI |
|---|---|---|
| Handoff | `handoffs/HANDOFF_<task>_<NN>.md`, for example `HANDOFF_T8_01.md`; `NN` counts handoffs of the same task (a new scope or a resend after fixes) | `NN` đếm số handoff của cùng task (phạm vi mới hoặc gửi lại sau khi sửa) |
| Report | `reports/REPORT_<task>_<NN>_R<k>.md`, for example `REPORT_T8_01_R1.md`; `k` counts runs of that handoff (a resume that writes a new report is run 2) | `k` đếm số lần chạy của handoff đó |
| Older files | Names before 2026-12-25 are kept (`HANDOFF_CODEX_S05_T7.md`, `VERIFICATION_REPORT_T7.md` …) | Giữ tên cũ trước 2026-12-25 |
| Templates | [templates/handoff.md](templates/handoff.md), [templates/report.md](templates/report.md) | Mẫu |

## 2. Lifecycle / Vòng đời

| State / Trạng thái | Set by / Người ghi | Meaning EN | Nghĩa VI |
|---|---|---|---|
| `DRAFT` | Claude Code | Written, not sent | Đã soạn, chưa gửi |
| `SENT` | Claude Code | Sent to Codex (`codex exec`) or pasted by the Project Owner | Đã gửi cho Codex |
| `BLOCKED` | Claude Code, from Codex's answer | A run stopped before a complete report (sandbox, unreadable input, missing prerequisite) | Lần chạy dừng trước khi có báo cáo đủ |
| `REPORTED` | Claude Code, after checking the report against §5 | A complete report exists | Đã có báo cáo đủ |
| `ACCEPTED` / `NOT_ACCEPTED` | Claude Code, recording the Project Owner | The Project Owner's decision on the task | Quyết định của Project Owner |

Every state change is a row in the handoff's own status log and in [README.md](README.md). / Mỗi lần đổi trạng thái là một dòng nhật ký trong handoff và trong README.

## 3. Handoff format / Định dạng handoff

1. Header block: task ID, date, author, `handoff_status`, expected report file, sandbox chosen by the Project Owner. / Khối đầu: mã task, ngày, người soạn, trạng thái, file báo cáo mong đợi, sandbox.
2. Vietnamese summary for the Project Owner. / Tóm tắt tiếng Việt cho Project Owner.
3. **Prompt block** (```text … ```): the exact text sent; English is enough for Codex. It contains CONTRACT H2–H10 and points to this specification instead of repeating §6–§8. / Khối prompt: đúng văn bản gửi đi; chứa H2–H10 và trỏ tới đặc tả này thay vì chép lại §6–§8.
4. "Before sending" table (H8). / Bảng "Trước khi gửi".
5. Status log. / Nhật ký.

The prompt starts with `$test-strategist`, then the run rules RUN-1..RUN-4 of §10, then the single-run note: *"Do the whole task in this single run; end only when the report file is written or a real blocker is reached."*

## 4. Report format / Định dạng báo cáo

Use [templates/report.md](templates/report.md). Required sections, in order (CONTRACT R1–R10):

| # | Section EN | Mục VI |
|---|---|---|
| 1 | Header (R1) | Phần đầu |
| 2 | Sources read and not read (R2) | Nguồn đã đọc và không đọc được |
| 3 | Execution record (R3): command, executor, result, passed, failed, skipped, evidence | Bảng chạy: lệnh, người chạy, kết quả, đạt, lỗi, bỏ qua, bằng chứng |
| 4 | Cleanup check (R4) | Kiểm tra dọn database |
| 5 | Decision coverage (R5) | Đối chiếu quyết định |
| 6 | Findings (R6) | Phát hiện |
| 7 | Verification status and limitations (R7) | Trạng thái xác minh và giới hạn |
| 8 | Recommendation (R8) | Đề xuất |
| 9 | Bookkeeping done (R10) | Việc ghi sổ đã làm |

Each section has English and Vietnamese text (R9). / Mỗi mục có tiếng Anh và tiếng Việt.

## 5. Completeness check / Kiểm tra độ đầy đủ

Claude Code checks every report before setting `REPORTED`. If any line fails, the handoff stays `BLOCKED` (or `SENT`) and the missing parts are asked for in a resume. / Claude Code kiểm mỗi báo cáo trước khi ghi `REPORTED`; thiếu thì yêu cầu chạy tiếp.

- [ ] Every command of the handoff appears in the execution record, with an executor, or is marked blocked with its error.
- [ ] Only Codex-run lines are counted as independent evidence.
- [ ] Cleanup check present, or the reason it could not run.
- [ ] Every decision ID of the handoff has PASS / FAIL / UNVERIFIED.
- [ ] Every blocker and should-fix finding has a file and line.
- [ ] Status is one of S05's values and its scope is stated.
- [ ] Recommendation present.
- [ ] Bilingual.
- [ ] Catalog and status log rows added (R10).
- [ ] No secret, password or full database URL in the report or the run log.

## 6. Runtime environment / Môi trường chạy

| Item / Mục | Rule EN | Quy tắc VI |
|---|---|---|
| Commands | Through `tools/run-check.ps1` (§10), which runs them from `apps/api`: `pnpm typecheck`, `pnpm test`, `pnpm test:api`, `RUN_SLOW_TESTS=1 pnpm test:api` (PowerShell: `$env:RUN_SLOW_TESTS='1'; pnpm test:api`), `pnpm db:test`, `pnpm db:test:plan` | Chạy trong `apps/api` |
| Credentials | `apps/api/.env.test` only (allowed by the Project Owner, 2026-12-22); never `apps/api/.env` | Chỉ `.env.test`; không bao giờ `.env` |
| Disposable databases | Named `rf_api_<random>_test`, dropped after each run. Cleanup check: a read-only query `SELECT count(*) FROM pg_database WHERE datname LIKE 'rf\_api\_%\_test'` with `TEST_ADMIN_DATABASE_URL`; expected 0 | Tên `rf_api_<ngẫu nhiên>_test`, tự xóa; kiểm bằng truy vấn chỉ đọc, mong đợi 0 |
| Expected counts | From the handoff (H7) and the "Task status" table of `apps/api/README.md`; never hard-coded here | Lấy từ handoff và bảng "Task status" |
| Codex CLI | `codex exec -C <repo> -s workspace-write --color never -o <file> -`; resume: `codex exec resume --last -c sandbox_mode=<mode> -o <file> -`. `danger-full-access` only with the Project Owner's explicit approval for that run | Chế độ không sandbox chỉ khi Project Owner duyệt cho lần chạy đó |

## 7. When the sandbox blocks commands / Khi sandbox chặn lệnh

**EN:** In the `workspace-write` sandbox on Windows, Node cannot start child processes (`spawn EPERM`), so `pnpm test` and `pnpm test:api` do not run; `typecheck`, `db:test` and `db:test:plan` usually do.
1. Codex records each blocked command once with its error and does not retry it.
2. Codex continues with the review and the commands that work.
3. The Project Owner chooses: (a) run the blocked commands himself and pass the output, which Codex records with executor "Project Owner"; (b) approve one run without the sandbox; (c) accept without independent evidence.

**VI:** Trong sandbox `workspace-write` trên Windows, Node không tạo được tiến trình con (`spawn EPERM`), nên `pnpm test`, `pnpm test:api` không chạy; `typecheck`, `db:test`, `db:test:plan` thường chạy được.
1. Codex ghi mỗi lệnh bị chặn một lần kèm lỗi, không thử lại.
2. Codex tiếp tục review và các lệnh chạy được.
3. Project Owner chọn: (a) tự chạy lệnh bị chặn và gửi kết quả, Codex ghi người chạy là "Project Owner"; (b) duyệt một lần chạy không sandbox; (c) nghiệm thu không có bằng chứng độc lập.

## 8. Reading files / Đọc file

**EN:** Windows PowerShell 5.1 shows UTF-8 text as garbled characters and long output is cut off, which stopped the first T7 run.
- Always read with `Get-Content -Encoding UTF8`.
- Read long files in ranges: `(Get-Content -Encoding UTF8 <path>)[0..119]`, then `[120..239]`, and so on.
- Wide Markdown tables: search the rows you need, for example `Select-String -Encoding UTF8 -Pattern '^\| (AP-0|T7-)' contracts/04-recruitment.md`.
- Read the README of a folder first, then only the files the handoff lists.
- A cut-off output is a display limit, not a missing file: read again in smaller parts before reporting a blocker.

**VI:** PowerShell 5.1 hiển thị sai chữ UTF-8 và cắt output dài (lý do T7 lần 1 dừng).
- Luôn đọc bằng `Get-Content -Encoding UTF8`.
- File dài đọc theo đoạn 120 dòng.
- Bảng Markdown rộng: tìm đúng dòng cần.
- Đọc README thư mục trước, rồi chỉ các file handoff liệt kê.
- Output bị cắt là giới hạn hiển thị, không phải thiếu file: đọc lại theo đoạn nhỏ trước khi báo bị chặn.

## 9. Relation to other documents / Liên quan tới tài liệu khác

| Document / Tài liệu | Relation EN | Liên quan VI |
|---|---|---|
| S04 (`.claude/skills/feature-implementation-assistant/`) | The handoff carries the S04 output fields Codex needs (changed files, commands, results, open items) | Handoff mang các trường đầu ra S04 mà Codex cần |
| S05 (`.agents/skills/test-strategist/`) | The report is an S05 verification report; this specification adds the project's runtime and bookkeeping rules | Báo cáo là báo cáo xác minh S05; đặc tả này thêm quy tắc môi trường và ghi sổ của dự án |
| `apps/api/WORKFLOW.md` §3 | Steps 5–8a: the handoff is written after step 5, the report is step 6, fixes step 7, acceptance step 8 | Handoff viết sau bước 5, báo cáo là bước 6 |
| `CLAUDE.md`, `AGENTS.md` | Point to this folder for handoffs and reports | Trỏ tới thư mục này |

## 10. Run rules at the top of every prompt / Quy tắc chạy đặt ở đầu mọi prompt

Added 2026-12-25 after three stopped attempts of `HANDOFF_T7_02` (Project Owner approved "cách 1"). Every handoff prompt starts with these four rules, right after `$test-strategist`. / Thêm sau ba lần dừng của `HANDOFF_T7_02`. Mọi prompt handoff mở đầu bằng bốn quy tắc này.

| # | Rule EN | Quy tắc VI | Why / Vì sao |
|---|---|---|---|
| RUN-1 | Every command is a new PowerShell process that starts at the repository root; `Set-Location` does not carry over. Never rely on the current folder: use the tools below, or absolute paths | Mỗi lệnh là một tiến trình PowerShell mới bắt đầu ở gốc repo; `Set-Location` không giữ lại. Dùng công cụ bên dưới hoặc đường dẫn tuyệt đối | Scripts run at the root were "not found"; files read with `apps/api`-relative paths from the root were "not found" |
| RUN-2 | Run each check alone with `tools/run-check.ps1 -Check <name> [-Slow]`; it runs in `apps/api`, writes the full output to a log in `%TEMP%` and prints only the summary | Mỗi kiểm tra chạy riêng bằng `run-check.ps1`; công cụ chạy trong `apps/api`, ghi output vào log, chỉ in dòng tổng kết | Six suites in one command produced about 1,700 lines and the summaries were cut off |
| RUN-3 | Read files with `tools/read-range.ps1 -Path <path from the repository root> -Start <n> -Count 120`, or `-Pattern <regex>` for table rows; never `Get-Content -Raw` on a long file | Đọc file bằng `read-range.ps1` theo đoạn hoặc theo mẫu; không đọc nguyên file dài bằng `-Raw` | Whole-file reads were cut off |
| RUN-4 | If one step fails, record it and continue with the others; stop only when the report cannot be written at all | Một bước lỗi thì ghi lại và làm tiếp các bước khác; chỉ dừng khi không thể viết báo cáo | Runs stopped on the first error |

**Tools / Công cụ** (ASCII scripts for Windows PowerShell 5.1, tried by Claude Code on 2026-12-25):

| Tool | Use / Dùng |
|---|---|
| [tools/run-check.ps1](tools/run-check.ps1) | `-Check typecheck`, `test`, `test:api`, `db:test`, `db:test:plan`, `cleanup`; `-Slow` sets `RUN_SLOW_TESTS=1`. `cleanup` runs `apps/api/tests/support/check-disposable-databases.ts` (read only, prints a number) |
| [tools/read-range.ps1](tools/read-range.ps1) | `-Path` from the repository root, `-Start`, `-Count`, or `-Pattern` |

Full commands: `powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check test:api -Slow`, and the same folder for `read-range.ps1`.
