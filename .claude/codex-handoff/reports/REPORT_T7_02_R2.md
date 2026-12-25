# Report T7 — run 2 / Báo cáo T7 — lần 2

## 1. Header / Phần đầu (R1)

| Field / Trường | Value / Giá trị |
|---|---|
| Task | T7 |
| Handoff | `handoffs/HANDOFF_T7_02.md` |
| Run / Lần chạy | 2 |
| Date / Ngày | 2026-12-25 |
| Verifier / Người xác minh | Codex (S05) |
| Sandbox | danger-full-access; Project Owner approval for this run (2026-12-25) |

## 2. Sources / Nguồn (R2)

| Source / Nguồn | Read / Đã đọc | Notes / Ghi chú |
|---|---|---|
| AGENTS.md and S05 SKILL.md | yes | Supplied in session |
| `.claude/codex-handoff/CONTRACT.md` | yes | R1–R10 |
| `.claude/codex-handoff/SPECIFICATION.md` | yes | §4–§10 |
| `.claude/codex-handoff/templates/report.md` | yes | Report structure |
| `contracts/04-recruitment.md` | partly | Selected T7 rows |
| `apps/api/README.md`; `apps/api/tests/README.md` | partly | Task status and catalog |
| Handoff source and test files | partly | Review in progress; exact coverage to be completed below |
| `apps/api/.env` | no | Prohibited |
| `docs/`, `zip_modules/` | no | Not authorized |

## 3. Execution record / Bảng chạy (R3)

Only rows with executor "Codex" are independent evidence. / Chỉ dòng do Codex chạy là bằng chứng độc lập.

| Command / Lệnh | Executor / Người chạy | Result / Kết quả | Passed | Failed | Skipped | Evidence / Bằng chứng |
|---|---|---|---:|---:|---:|---|
| `run-check.ps1 -Check typecheck` | Codex | PASS | — | 0 | — | exit 0 |
| `run-check.ps1 -Check test` | Codex | PASS | 19 | 0 | 0 | 19 tests |
| `run-check.ps1 -Check test:api` | Codex | PASS | 174 | 0 | 2 | 176 total |
| `run-check.ps1 -Check test:api -Slow` | Codex | PASS | 176 | 0 | 0 | 176 total |
| `run-check.ps1 -Check db:test` | Codex | PASS | 29 | 0 | 0 | 29 tests |
| `run-check.ps1 -Check db:test:plan` | Codex | PASS | 14 | 0 | 0 | 14 tests |
| `run-check.ps1 -Check cleanup` | Codex | PASS | — | 0 | — | 0 `rf_api_*_test` databases |

## 4. Cleanup check / Kiểm tra dọn database (R4)

`rf_api_*_test databases left: 0`

## 5. Decision coverage / Đối chiếu quyết định (R5)

| Decision / Quyết định | Status | Evidence / Bằng chứng | Notes / Ghi chú |
|---|---|---|---|
| T7-1 | UNVERIFIED | service 132–150 | Read range output did not expose complete logic |
| T7-2, T7-3 | PASS | service 112–128 | AP-04 active stage; AP-09 uses move permission per contract |
| T7-4 | PASS | service 183–188; jobs repo 247–273 | fallback implemented; full row output partly truncated |
| T7-5 | PASS | service 117–123, 132–150 | same-stage early return and active-state guards visible |
| T7-6 | PASS | applications.repository.ts 31–40; dashboard.repository.ts 43–46 | active-only predicates visible |
| T7-7 | UNVERIFIED | contract T7 row | implementation not fully reviewed |
| T7-8 | UNVERIFIED | contract T7 row | authorization contract not read in full |
| T7-9 | UNVERIFIED | contract row 169 | implementation paging not reviewed |
| T7-10 | PASS | applications.repository.ts 36–39 | participant scope condition visible |
| T7-11 | PASS | dashboard.repository.ts 8–13, 16–24, 37–55 | key dashboard query shape visible |
| T7-12 | UNVERIFIED | contract row 172 | schema not reviewed |
| T7-13 | UNVERIFIED | contract row 173 | audit implementation not fully reviewed |
| C1, Q-15 | UNVERIFIED | applications.service.ts 180–182; contract row 27 | source supports active candidate; Q-15 implementation not inspected |
| Authorization scope | UNVERIFIED | not fully reviewed | Hiring Manager/Interviewer 404 behavior needs targeted review |

## 6. Findings / Phát hiện (R6)

| Level | File:line | Finding EN | Phát hiện VI | Recommended action |
|---|---|---|---|---|
| Note | `applications.service.ts:94-103` | AP-02 locks job then candidate share before state checks and insert; no lock-order cycle established from reviewed path. | AP-02 khóa job rồi candidate share; chưa thấy chu trình deadlock trong đường đã xem. | Review remaining writers before concluding. |
| Note | `applications.service.ts:175-187`; `jobs.repository.ts:247-273` | AP-08 and JB-07 both acquire job before application/candidate, consistent ordering. | AP-08 và JB-07 cùng lấy khóa job trước application/candidate. | Confirm all other involved paths. |
| Should fix | `applications.service.ts:89-196` | Review output was truncated in several reads; T7-1/T7-7..9/T7-12..13 and complete writer lock ordering remain unverified. | Output đọc bị cắt; các quyết định liệt kê và toàn bộ thứ tự khóa chưa xác minh. | Complete line-level review before acceptance. |
| Note | `applications.repository.ts:31-40`; `dashboard.repository.ts:37-55` | Active-only interview filters and caller participant/job scope clauses are present. | Có lọc application active và phạm vi interview/job của caller. | None identified from these excerpts. |

## 7. Verification status and limitations / Trạng thái xác minh và giới hạn (R7)

Status: `INCONCLUSIVE` — scope: T7 decisions and seven independent checks.

**EN:** All seven checks passed. Source review is partial because required file reads were cut off; the lock-order question is not fully answered, and several contract decisions remain unverified. No claim of complete correctness or acceptance.

**VI:** Cả bảy kiểm tra đều đạt. Review source chưa đầy đủ vì output đọc file bị cắt; chưa trả lời trọn vẹn câu hỏi thứ tự khóa và một số quyết định còn chưa xác minh. Không khẳng định đúng hoàn toàn hay đã nghiệm thu.

## 8. Recommendation / Đề xuất (R8)

**EN:** Not yet — complete targeted source and authorization review, especially all lock participants and T7-1, T7-7..9, T7-12..13. The Project Owner retains acceptance authority.

**VI:** Chưa — cần review source và phân quyền có mục tiêu, đặc biệt mọi bên tham gia khóa và T7-1, T7-7..9, T7-12..13. Project Owner giữ quyền nghiệm thu.

## 9. Bookkeeping / Ghi sổ (R10)

- [x] Report file written with execution evidence.
- [ ] Catalog/status rows in `.claude/codex-handoff/README.md`.
- [ ] Status row in `apps/api/tests/README.md`.
