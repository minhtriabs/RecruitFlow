# Report <task> — run <k> / Báo cáo <task> — lần <k>

## 1. Header / Phần đầu (R1)

| Field / Trường | Value / Giá trị |
|---|---|
| Task | <T8> |
| Handoff | `handoffs/HANDOFF_<task>_<NN>.md` |
| Run / Lần chạy | <k> |
| Date / Ngày | <YYYY-MM-DD> |
| Verifier / Người xác minh | Codex (S05) |
| Sandbox | <workspace-write / danger-full-access approved on …> |

## 2. Sources / Nguồn (R2)

| Source / Nguồn | Read / Đã đọc | Notes / Ghi chú |
|---|---|---|
| <path> | yes / partly / no | <why not> |

## 3. Execution record / Bảng chạy (R3)

Only rows with executor "Codex" are independent evidence. / Chỉ dòng do Codex chạy là bằng chứng độc lập.

| Command / Lệnh | Executor / Người chạy | Result / Kết quả | Passed | Failed | Skipped | Evidence / Bằng chứng |
|---|---|---|---:|---:|---:|---|
| `pnpm typecheck` | Codex / Project Owner / Claude Code | PASS / FAIL / BLOCKED | | | | <output summary, error if blocked> |

## 4. Cleanup check / Kiểm tra dọn database (R4)

<count of `rf_api_%_test` databases, or why the query could not run / số database còn lại, hoặc lý do không chạy được>

## 5. Decision coverage / Đối chiếu quyết định (R5)

| Decision / Quyết định | PASS / FAIL / UNVERIFIED | Evidence / Bằng chứng (test, file:line) | Notes / Ghi chú |
|---|---|---|---|
| <T8-1> | | | |

## 6. Findings / Phát hiện (R6)

| Level / Mức | File:line | Finding EN | Phát hiện VI | Recommended action / Hành động đề xuất |
|---|---|---|---|---|
| Blocker / Chặn | | | | |
| Should fix / Nên sửa | | | | |
| Note / Ghi chú | | | | |

## 7. Verification status and limitations / Trạng thái xác minh và giới hạn (R7)

Status: `PASSED` / `FAILED` / `BLOCKED` / `INCONCLUSIVE` / `PENDING` — scope: <criteria and runs it covers>

**EN:** <limitations, residual risks>

**VI:** <giới hạn, rủi ro còn lại>

## 8. Recommendation / Đề xuất (R8)

**EN:** Accept / accept after fixes / not yet — <reason>. This is not Project Owner acceptance.

**VI:** Nghiệm thu / nghiệm thu sau khi sửa / chưa — <lý do>. Đây không phải nghiệm thu của Project Owner.

## 9. Bookkeeping / Ghi sổ (R10)

- [ ] Catalog row in `.claude/codex-handoff/README.md`
- [ ] Status log row in `.claude/codex-handoff/README.md`
- [ ] Status log row in <task folder README>
