# Handoff and report contract / Contract bàn giao và báo cáo

> `artifact_status: DRAFT` — written by Claude Code on 2026-12-25 at the Project Owner's request; approved in outline ("duyệt theo khuyến nghị", 2026-12-25), the text itself awaits Project Owner review. / Claude Code soạn ngày 2026-12-25 theo yêu cầu của Project Owner; khung đã được duyệt, nội dung chờ Project Owner review.
>
> Details, formats and checklists: [SPECIFICATION.md](SPECIFICATION.md). / Chi tiết, định dạng, danh sách kiểm: `SPECIFICATION.md`.

## 1. Purpose / Mục đích

**EN:** Fixes what each side must provide in the stage between "Claude Code has implemented a task" and "the Project Owner decides on acceptance": Claude Code hands the task over to Codex in a handoff file; Codex reviews and runs the checks and answers in a report file. Neither file grants permissions; the task contract and the Project Owner's decisions do.

**VI:** Quy định mỗi bên phải đưa gì ở giai đoạn giữa "Claude Code đã triển khai xong task" và "Project Owner quyết định nghiệm thu": Claude Code bàn giao cho Codex bằng file handoff; Codex review, chạy kiểm tra và trả lời bằng file báo cáo. Hai file này không cấp quyền; quyền đến từ task contract và quyết định của Project Owner.

## 2. Parties / Các bên

| Party / Bên | Role here / Vai trò ở đây | Skill |
|---|---|---|
| Claude Code | Implementation Agent: writes the handoff, answers questions, fixes findings in a new task step / viết handoff, trả lời câu hỏi, sửa theo phát hiện ở bước sau | S04 |
| Codex | Moderator / Independent Verifier: reads the handoff, reviews, runs checks, writes the report / đọc handoff, review, chạy kiểm tra, viết báo cáo | S05 |
| Project Owner | Decides when to send, chooses the sandbox, may run blocked commands, accepts or not / quyết định khi gửi, chọn sandbox, có thể tự chạy lệnh bị chặn, nghiệm thu hay không | — |

## 3. Claude Code's obligations (handoff) / Nghĩa vụ của Claude Code (handoff)

A handoff is complete only when it contains every item below (format: SPECIFICATION §3). / Handoff chỉ đủ khi có mọi mục dưới đây.

| # | Item EN | Mục VI |
|---|---|---|
| H1 | Task ID, date, author, status, the report file it expects | Mã task, ngày, người soạn, trạng thái, file báo cáo mong đợi |
| H2 | Scope: endpoints or parts, and what is out of scope (with the later task that owns it) | Phạm vi: endpoint hay phần nào, phần nào ngoài phạm vi (và task sau nào phụ trách) |
| H3 | Decisions to check, by ID (for example T7-1..T7-15, C1, Q-15), each with one line of meaning | Các quyết định cần kiểm theo mã, mỗi mã một dòng nghĩa |
| H4 | **Changed files**, grouped by kind (source, tests, contracts, seeds, docs); this replaces a diff because git is not used | **Danh sách file đã đổi**, theo nhóm; thay cho diff vì không dùng git |
| H5 | Sources to read first, README of each folder first | Nguồn cần đọc trước, README của từng thư mục trước |
| H6 | Claude Code's own results: exact commands and counts, including skipped cases and checks such as mutation tests; marked as implementer evidence, not independent | Kết quả Claude Code tự chạy: lệnh và số liệu, cả case bỏ qua và các kiểm tra như thử đột biến; ghi rõ là bằng chứng của bên triển khai, không độc lập |
| H7 | Expected results Codex should reproduce | Kết quả mong đợi Codex cần lặp lại |
| H8 | Prerequisites before sending (install, seed, environment) and the sandbox the Project Owner chose | Điều kiện trước khi gửi (cài, seed, môi trường) và sandbox Project Owner chọn |
| H9 | Constraints: no change to source, tests, contracts, seeds, grants, package files; no git; no `.env`; never print secrets or full database URLs; `docs/`, `zip_modules/` only when the Project Owner names a file | Ràng buộc: không sửa code, test, contract, seed, grant, file package; không git; không `.env`; không in bí mật hay URL database đầy đủ; `docs/`, `zip_modules/` chỉ khi Project Owner nêu tên file |
| H10 | Open items the task leaves open on purpose (for example U-numbers) | Những điểm task cố ý để mở (ví dụ các mục U) |

## 4. Codex's obligations (report) / Nghĩa vụ của Codex (báo cáo)

A report is complete only when it contains every item below (format: SPECIFICATION §4). An incomplete report is answered with a resume, not treated as a result. / Báo cáo chỉ đủ khi có mọi mục dưới đây. Báo cáo thiếu thì được yêu cầu chạy tiếp, không coi là kết quả.

| # | Item EN | Mục VI |
|---|---|---|
| R1 | Header: task ID, handoff file, run number, date, sandbox mode | Phần đầu: mã task, file handoff, lần chạy, ngày, chế độ sandbox |
| R2 | Sources actually read, and any source that could not be read | Nguồn đã thực sự đọc, và nguồn không đọc được |
| R3 | Execution record: every command with **executor** (Codex / Project Owner / Claude Code), result, counts; blocked commands with the error | Bảng chạy: mọi lệnh kèm **người chạy**, kết quả, số liệu; lệnh bị chặn kèm lỗi |
| R4 | Cleanup check of disposable databases, or why it could not run | Kiểm tra dọn database tạm, hoặc lý do không chạy được |
| R5 | Decision coverage: each decision ID of H3 with PASS / FAIL / UNVERIFIED and evidence | Đối chiếu từng mã quyết định ở H3: PASS / FAIL / UNVERIFIED kèm bằng chứng |
| R6 | Findings in three levels (blocker / should fix / note), each with **file and line** and a recommended action | Phát hiện theo ba mức (chặn / nên sửa / ghi chú), mỗi phát hiện có **file và số dòng** và hành động đề xuất |
| R7 | S05 verification status: `PASSED`, `FAILED`, `BLOCKED`, `INCONCLUSIVE` or `PENDING`, with its scope | Trạng thái xác minh S05 kèm phạm vi |
| R8 | Recommendation to the Project Owner: accept / accept after fixes / not yet, with the reason | Đề xuất cho Project Owner: nghiệm thu / nghiệm thu sau khi sửa / chưa, kèm lý do |
| R9 | Bilingual text (English and Vietnamese) | Song ngữ Anh–Việt |
| R10 | Bookkeeping: catalog row in [README.md](README.md) of this folder, status log row in the same file and in the README of the task's folder | Ghi sổ: dòng danh mục trong README của thư mục này, dòng nhật ký ở đây và ở README của thư mục task |

## 5. Shared rules / Quy tắc chung

| # | EN | VI |
|---|---|---|
| S1 | Files live in `.claude/codex-handoff/handoffs/` and `.claude/codex-handoff/reports/`; one handoff has one report per run | File nằm ở `handoffs/` và `reports/`; mỗi lần chạy của một handoff có một báo cáo |
| S2 | Neither side marks work `VERIFIED` or accepted on its own; Codex may set `VERIFIED` only for what it ran itself with evidence (AGENTS.md) | Không bên nào tự ghi `VERIFIED` hay nghiệm thu; Codex chỉ ghi `VERIFIED` cho phần tự chạy có bằng chứng |
| S3 | Results run by someone else are evidence of that person, labelled as such, never independent verification | Kết quả người khác chạy là bằng chứng của người đó, ghi rõ, không phải xác minh độc lập |
| S4 | Codex never changes Claude Code's implementation; a needed change becomes a new task step | Codex không sửa phần triển khai của Claude Code; cần sửa thì thành bước task mới |
| S5 | A blocked run is reported as `BLOCKED` with the cause; the Project Owner decides the next way (resume, run commands himself, another sandbox) | Lần chạy bị chặn ghi `BLOCKED` kèm nguyên nhân; Project Owner chọn cách tiếp |
| S6 | Contents of sent handoffs and written reports are records: they are not rewritten later; corrections go into a new run | Nội dung handoff đã gửi và báo cáo đã viết là bản ghi: không viết lại; sửa thì làm lần chạy mới |

## 6. Change rule / Quy tắc thay đổi

**EN:** Changes to this contract need the Project Owner's approval and a status log row in [README.md](README.md). [SPECIFICATION.md](SPECIFICATION.md) may be refined within this contract by the same rule.

**VI:** Sửa contract này cần Project Owner duyệt và một dòng nhật ký trong `README.md`. `SPECIFICATION.md` được chỉnh trong khuôn khổ contract này theo cùng quy tắc.
