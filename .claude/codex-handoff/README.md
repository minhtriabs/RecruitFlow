# Codex handoffs and reports / Bàn giao cho Codex và báo cáo

`.claude/codex-handoff/`

**EN:** The exchange between Claude Code (implementation) and Codex (independent review and verification) at the end of a task: handoff files that Claude Code writes for Codex, and the reports Codex writes after reading and running them. Created on 2026-12-25 at the Project Owner's request; the files used before were moved here from `apps/api/`, `apps/api/tests/` and `apps/api/database/`. This folder is published in the public repository (the rest of `.claude/` stays local).

**VI:** Trao đổi giữa Claude Code (triển khai) và Codex (review, xác minh độc lập) ở cuối mỗi task: file handoff Claude Code soạn cho Codex, và báo cáo Codex viết sau khi đọc và thực thi. Tạo ngày 2026-12-25 theo yêu cầu của Project Owner; các file trước đó được chuyển về đây từ `apps/api/`, `apps/api/tests/`, `apps/api/database/`. Thư mục này được công khai trong repository (phần còn lại của `.claude/` giữ cục bộ).

## How to use / Cách dùng

1. **EN:** Claude Code writes `handoffs/HANDOFF_<task>_<NN>.md` from [templates/handoff.md](templates/handoff.md), meeting [CONTRACT.md](CONTRACT.md) §3. / **VI:** Claude Code soạn handoff theo mẫu, đủ các mục của CONTRACT §3.
2. **EN:** The Project Owner decides when to send and which sandbox; Claude Code sends it and sets `SENT`. / **VI:** Project Owner quyết định khi gửi và sandbox; Claude Code gửi và ghi `SENT`.
3. **EN:** Codex writes `reports/REPORT_<task>_<NN>_R<k>.md` from [templates/report.md](templates/report.md), meeting CONTRACT §4, and adds its rows below. / **VI:** Codex viết báo cáo theo mẫu, đủ các mục CONTRACT §4, và thêm dòng bên dưới.
4. **EN:** Claude Code checks the report against [SPECIFICATION.md](SPECIFICATION.md) §5, then sets `REPORTED`, or asks for a resume (`BLOCKED`). / **VI:** Claude Code đối chiếu SPECIFICATION §5, rồi ghi `REPORTED` hoặc yêu cầu chạy tiếp.
5. **EN:** The Project Owner decides on acceptance; Claude Code records it. / **VI:** Project Owner quyết định nghiệm thu; Claude Code ghi lại.

**EN:** The content of handoffs and reports written before 2026-12-25 is kept exactly as written: they still mention their old folders (for example `apps/api/tests/VERIFICATION_REPORT_T5.md`); the files are now in `handoffs/` and `reports/` here.

**VI:** Nội dung handoff và báo cáo viết trước 2026-12-25 được giữ nguyên văn: bên trong vẫn nhắc thư mục cũ; file thật nay nằm ở `handoffs/` và `reports/` tại đây.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [CONTRACT.md](CONTRACT.md) | What Claude Code and Codex must provide (H1–H10, R1–R10), shared rules; DRAFT | Mỗi bên phải đưa gì, quy tắc chung; nháp |
| #2 | [SPECIFICATION.md](SPECIFICATION.md) | Names, lifecycle, formats, completeness check, environment, blocked commands, reading files; DRAFT | Tên file, vòng đời, định dạng, kiểm tra đầy đủ, môi trường, lệnh bị chặn, cách đọc file; nháp |
| #3 | [templates/](templates/handoff.md) | `handoff.md`, `report.md` | Hai mẫu |
| #6 | [tools/](tools/run-check.ps1) | `run-check.ps1` (one check in `apps/api`, summary only), `read-range.ps1` (file lines by number or pattern); SPECIFICATION §10 | Công cụ chạy kiểm tra và đọc file theo dòng |
| #4 | `handoffs/` | Handoff files, listed below | File handoff, liệt kê bên dưới |
| #5 | `reports/` | Codex reports, listed below | Báo cáo của Codex, liệt kê bên dưới |

## Handoffs and their reports / Các handoff và báo cáo tương ứng

| Handoff | Task | Report(s) / Báo cáo | `handoff_status` | Notes / Ghi chú |
|---|---|---|---|---|
| — (task RF-DB-001 was given outside this folder) | Database V1.0, 27 tables (2026-11-30) | [IMPLEMENTATION_REPORT.md](reports/IMPLEMENTATION_REPORT.md) | `REPORTED` | Codex worked as implementer for this one task; superseded by migrations `006`, `007` (33 tables). Moved here from `apps/api/database/` on 2026-12-25 (X2) / Codex làm bên triển khai cho task này; đã bị thay bởi `006`, `007`. Chuyển về đây ngày 2026-12-25 |
| [HANDOFF_CODEX_006_007.md](handoffs/HANDOFF_CODEX_006_007.md) | Migrations `006`, `007` | [VERIFICATION_REPORT_006_007.md](reports/VERIFICATION_REPORT_006_007.md) | `REPORTED` | Codex: "Fix first"; the Project Owner then declared the V1 database complete (2026-12-04) / Owner chốt database V1 |
| [HANDOFF_CODEX_S05_T1_T2.md](handoffs/HANDOFF_CODEX_S05_T1_T2.md) | T1, T2 test strategy (S05 phase A) | [TEST_STRATEGY_T1_T2.md](reports/TEST_STRATEGY_T1_T2.md) | `REPORTED` | Strategy, no tests executed / Chiến lược, chưa chạy test |
| [HANDOFF_CODEX_S05_T3.md](handoffs/HANDOFF_CODEX_S05_T3.md) | T1–T3 review | [VERIFICATION_REPORT_T1_T3.md](reports/VERIFICATION_REPORT_T1_T3.md) | `REPORTED` | Superseded by T1–T4 / Thay bởi T1–T4 |
| [HANDOFF_CODEX_SYNC_CHECK.md](handoffs/HANDOFF_CODEX_SYNC_CHECK.md) | Step 0: agent alignment, test vs dev database | none found (`SYNC_CHECK_REPORT.md` expected) / không thấy | `SENT` | Report never found; asked on 2026-12-22, no answer / Chưa thấy báo cáo |
| [HANDOFF_CODEX_S05_T1_T4.md](handoffs/HANDOFF_CODEX_S05_T1_T4.md) | T1–T4 | [VERIFICATION_REPORT_T1_T4.md](reports/VERIFICATION_REPORT_T1_T4.md) | `ACCEPTED` | T2–T4 accepted 2026-12-22 |
| [HANDOFF_CODEX_S05_T5.md](handoffs/HANDOFF_CODEX_S05_T5.md) | T5 | [VERIFICATION_REPORT_T5.md](reports/VERIFICATION_REPORT_T5.md) | `ACCEPTED` | Accepted 2026-12-23 |
| [HANDOFF_CODEX_S05_T6.md](handoffs/HANDOFF_CODEX_S05_T6.md) | T6 | [VERIFICATION_REPORT_T6.md](reports/VERIFICATION_REPORT_T6.md) | `ACCEPTED` | Accepted 2026-12-24 |
| [HANDOFF_CODEX_S05_T7.md](handoffs/HANDOFF_CODEX_S05_T7.md) | T7 | [VERIFICATION_REPORT_T7.md](reports/VERIFICATION_REPORT_T7.md) | `BLOCKED` | Report INCONCLUSIVE and incomplete under SPECIFICATION §5 (no line-level findings, tests blocked by the sandbox, bookkeeping missing); waiting for the Project Owner's choice / Báo cáo chưa kết luận, chưa đủ theo §5; chờ Project Owner chọn cách tiếp |
| [HANDOFF_T7_02.md](handoffs/HANDOFF_T7_02.md) | T7, second handoff (new template) | [REPORT_T7_02_R2.md](reports/REPORT_T7_02_R2.md) | `REPORTED` | All seven checks run by Codex and passed; review INCONCLUSIVE (partial reads), recommendation "not yet"; no defect found / Codex tự chạy đủ 7 kiểm tra, đều đạt; review chưa kết luận; không thấy lỗi |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-25 | Folder created; README, CONTRACT, SPECIFICATION, templates; 8 handoffs and 7 reports moved here (D1–D6 approved "theo khuyến nghị") / tạo thư mục, chuyển 8 handoff và 7 báo cáo về đây | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Files moved without changing their content; links in the READMEs of `apps/api`, `apps/api/tests`, `apps/api/database` and its subfolders now point here; `.gitignore` publishes this folder; AGENTS.md and CLAUDE.md point to it / Chuyển file không đổi nội dung; sửa link; công khai thư mục; AGENTS.md, CLAUDE.md trỏ tới đây |
| 2026-12-25 | `HANDOFF_T7_02.md` written; S05 references point here (proposal B checklist added in `.agents/skills/test-strategist/references/`) / soạn handoff T7 lần 2; S05 trỏ tới đây | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Not sent / Chưa gửi |
| 2026-12-25 | `HANDOFF_T7_02.md` sent without the sandbox (Project Owner's approval for this run) / gửi, chạy không sandbox | `DRAFT` | Claude Code | Waiting for `reports/REPORT_T7_02_R1.md` / Chờ báo cáo |
| 2026-12-25 | SPECIFICATION §10 run rules RUN-1..RUN-4, `tools/run-check.ps1`, `tools/read-range.ps1`, handoff template updated ("cách 1") / thêm quy tắc chạy và công cụ | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Tried from the repository root in Windows PowerShell 5.1: typecheck exit 0; `db:test:plan` 14/14; `test` 19/19; `test:api -Slow` 176/176; cleanup 0; `read-range` by lines and by pattern / Đã thử từ gốc repo |
| 2026-12-25 | `HANDOFF_T7_02` run R2 sent in a new session without the sandbox / gửi lượt R2 | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Waiting for `reports/REPORT_T7_02_R2.md` / Chờ báo cáo |
| 2026-12-25 | `REPORT_T7_02_R2.md` recorded; rows added by Claude Code because Codex did not add them (R10) / ghi nhận báo cáo; Claude Code thêm dòng thay Codex | `DRAFT` | Claude Code | Checked against SPECIFICATION §5: execution record, executors, cleanup, decision rows, file:line findings, status, recommendation present; bookkeeping missing, done here / Đối chiếu §5: đủ, trừ ghi sổ, làm tại đây |
| 2026-12-25 | `reports/IMPLEMENTATION_REPORT.md` moved here from `apps/api/database/`, name and content unchanged (X2) / chuyển báo cáo RF-DB-001 về đây, giữ tên và nội dung | `DRAFT` | Claude Code, at the Project Owner's request / theo yêu cầu của Project Owner | Outdated against the current database (27 vs 33 tables); kept as a record / Đã cũ so với database hiện tại; giữ làm bản ghi |
