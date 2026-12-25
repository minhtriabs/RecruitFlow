# T5 Verification Report / Báo cáo xác minh T5

Date: 2026-12-23. Moderator / Independent verifier: Codex (S05).
Ngày: 2026-12-23. Moderator / Người xác minh độc lập: Codex (S05).

## 1. Scope, sources, environment / Phạm vi, nguồn, môi trường

**EN.** Reviewed the T5 scope JB-01..JB-07 and PL-01..PL-05 against the Project Owner decisions dated 2026-12-22 in `contracts/04-recruitment.md`, the endpoint/input-output and authorization/data ownership contracts, API workflow and architecture, test fixtures and integration suites, and the seed/database test documentation. Inspected the requested jobs, pipeline stage, membership summary, participant, and billing entitlement code. This is a review of implementation fit, not Project Owner acceptance.

**VI.** Đã review phạm vi T5 JB-01..JB-07 và PL-01..PL-05 theo quyết định Project Owner ngày 2026-12-22 trong `contracts/04-recruitment.md`, contract endpoint/input-output và phân quyền/sở hữu dữ liệu, workflow và kiến trúc API, fixture và integration suite, tài liệu seed/database test. Đã xem code jobs, pipeline stage, truy vấn tóm tắt thành viên, participant và entitlement billing. Đây là review mức độ phù hợp của triển khai, không phải nghiệm thu của Project Owner.

Environment: Windows PowerShell 5.1, local test setup via `apps/api/.env.test`; `.env` was not read. No database URL or secret is included here.
Môi trường: Windows PowerShell 5.1, cấu hình test local qua `apps/api/.env.test`; không đọc `.env`. Không ghi URL database hay bí mật ở đây.

Commands run (in `apps/api`): `pnpm typecheck` PASS; `pnpm test` PASS 13/13; `pnpm test:api` PASS 121 passed, 2 skipped; `$env:RUN_SLOW_TESTS='1'; pnpm test:api` PASS 123/123; `pnpm db:test` PASS 29/29; `pnpm db:test:plan` PASS 14/14. A separate attempted cleanup query did not execute because PowerShell quoting broke the Node `-e` source. Therefore the claim that every `rf_api_*_test` database was dropped is not independently confirmed in this run; the API test runner completed successfully and its documented cleanup behavior is the available evidence.

Lệnh đã chạy (trong `apps/api`): `pnpm typecheck` PASS; `pnpm test` PASS 13/13; `pnpm test:api` PASS 121 đạt, 2 bỏ qua; `$env:RUN_SLOW_TESTS='1'; pnpm test:api` PASS 123/123; `pnpm db:test` PASS 29/29; `pnpm db:test:plan` PASS 14/14. Truy vấn cleanup riêng không chạy được do quoting PowerShell làm hỏng source Node `-e`. Vì vậy chưa xác nhận độc lập trong lượt này rằng mọi database `rf_api_*_test` đã bị xóa; runner API đã hoàn tất thành công và hành vi cleanup được tài liệu hóa là bằng chứng hiện có.

## 2. Results per suite / Kết quả từng nhóm

| Command | Result | EN / VI |
|---|---:|---|
| `pnpm typecheck` | PASS | TypeScript check succeeded / Kiểm tra TypeScript đạt |
| `pnpm test` | 13/13 | Architecture and unit suites pass / Architecture và unit đạt |
| `pnpm test:api` | 121 pass, 0 fail, 2 skipped | Slow cases skipped as expected / Bỏ qua ca chậm như dự kiến |
| Slow API command | 123 pass, 0 fail, 0 skipped | All integration cases pass / Tất cả integration case đạt |
| `pnpm db:test` | 29/29 | Database integration tests pass / Database integration đạt |
| `pnpm db:test:plan` | 14/14 | Migration plan tests pass / Test kế hoạch migration đạt |

## 3. Review findings / Phát hiện review

**Blocker / Chặn:** None found in the inspected code and test evidence. No verified test failure.

**Should fix / Nên sửa:** None established from this review. Cleanup database inventory remains unconfirmed because the read-only query did not execute; rerun the query successfully before recording cleanup as independently verified. This is an evidence gap, not evidence of a leaked database.

**Notes / Ghi chú:**

- Contract `04-recruitment.md` is marked `artifact_status: DRAFT`; the task identifies the 2026-12-22 decisions as approved. This report checks against those stated decisions and does not elevate the entire contract to approved baseline. / Contract `04-recruitment.md` mang `artifact_status: DRAFT`; task xác định các quyết định 2026-12-22 là đã duyệt. Báo cáo đối chiếu theo quyết định được nêu, không nâng toàn bộ contract thành baseline đã duyệt.
- Automated evidence covers integration execution and architecture rules (MOD-01..MOD-04); passing tests are bounded evidence, not proof of exhaustive tenant isolation or concurrency correctness. / Bằng chứng tự động bao gồm integration và quy tắc kiến trúc MOD-01..MOD-04; test đạt không chứng minh đầy đủ mọi trường hợp tenant isolation hay concurrency.
- T5 decision checks reviewed: entitlement enforcement at create/open under organization lock; draft-save warning vs 403 no-write; assignment/interviewer scope; version and same-status ordering; close/cancel application rejection histories and audit; reopen state and restoration; active assignee filtering; stage permission/key/count/reordering rules. The inspected module direction is consistent with recruitment importing billing's `getOpenJobLimit`; MOD checks passed. / Đã đối chiếu quyết định T5 về giới hạn entitlement khi tạo/mở dưới khóa organization; lưu draft kèm cảnh báo so với 403 không ghi; phạm vi assignment/interviewer; thứ tự version và same-status; lịch sử reject và audit khi đóng/hủy; trạng thái reopen và restore; lọc assignee active; quyền/key/count/reorder stage. Hướng module phù hợp với recruitment gọi `getOpenJobLimit` từ billing; MOD đạt.
- `db:test` passed its 29 cases, including the seed permission matrix assertion. This run does not independently establish the live `recruitment_saas_test` database's seed count; the previously documented 37/131 case is environment-dependent until reseeded. / `db:test` đạt 29 ca, gồm assertion ma trận quyền seed. Lượt này không xác nhận độc lập số seed trong database `recruitment_saas_test` hiện có; tình huống 37/131 đã ghi trước đó phụ thuộc môi trường cho tới khi seed lại.

## 4. Recommendation / Đề xuất

**Recommendation to Project Owner: accept after fixes / Đề xuất Project Owner: nghiệm thu sau khi xử lý.** The test suites passed and no implementation blocker was established. Before recording cleanup as verified, obtain successful read-only evidence that no matching disposable API databases remain. Acceptance remains the Project Owner's decision. / Các suite đạt và chưa xác lập blocker triển khai. Trước khi ghi cleanup là đã xác minh, cần lấy bằng chứng truy vấn chỉ đọc thành công rằng không còn database API dùng một lần phù hợp. Quyết định nghiệm thu thuộc Project Owner.

Verification status for this report: **DRAFT** because cleanup evidence and fine-grained line-by-line source traceability are incomplete. This does not mark T5 `VERIFIED` or accepted. / Trạng thái báo cáo: **DRAFT** vì bằng chứng cleanup và truy vết source theo từng dòng chưa hoàn chỉnh. Không ghi T5 là `VERIFIED` hay đã nghiệm thu.
