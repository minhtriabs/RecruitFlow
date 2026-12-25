# S05 Verification Report: T1–T4 / Báo cáo xác minh S05: T1–T4

> `artifact_status: DRAFT` · `work_status: DRAFT`. Codex Moderator review and independent phase-B execution, 2026-12-22. This is not Project Owner acceptance. / Codex review và chạy phase B độc lập, 2026-12-22. Đây không phải nghiệm thu của Project Owner.

## 1. Scope, sources, environment / Phạm vi, nguồn, môi trường

**EN.** This report records Codex’s independent S05 review and phase-B execution on 2026-12-22. Sources reviewed include the requested README files, contracts, workflow, architecture, grants and T4 source/tests. Windows PowerShell 5.1; `.env.test` was used without printing credentials. API tests used disposable databases matching `rf_api_<8 hex>_test`; the harness dropped each generated database after both API runs. No Owner database was targeted. Commands: `pnpm typecheck`, `pnpm test`, `pnpm test:api`, `RUN_SLOW_TESTS=1 pnpm test:api`, `pnpm db:test`, `pnpm db:test:plan`.

**VI.** Báo cáo ghi nhận review S05 và chạy phase B độc lập của Codex ngày 2026-12-22. Nguồn review gồm README, contracts, workflow, architecture, grants và source/test T4 được yêu cầu. Windows PowerShell 5.1; dùng `.env.test` nhưng không in credentials. API test dùng database tạm theo mẫu `rf_api_<8 hex>_test`; harness đã xóa từng database sau hai lượt chạy. Không nhắm tới database Owner. Lệnh đã chạy: `pnpm typecheck`, `pnpm test`, `pnpm test:api`, `RUN_SLOW_TESTS=1 pnpm test:api`, `pnpm db:test`, `pnpm db:test:plan`.

## 2. F-01..F-09 re-check / Kiểm lại F-01..F-09

| Finding | Status | Evidence / Bằng chứng |
|---|---|---|
| F-01 | Fixed (static) | `tests/support/env.ts:1-10` reads `.env.test` only. |
| F-02 | Fixed (static) | `tests/support/test-database.ts:43-60` checks PostgreSQL server identity before creating a DB. |
| F-03 | Fixed | OR-04 body assertions in `organizations.suite.ts`; exercised by API suite. |
| F-04 | Partly fixed | Rollback injection and OR-02 audit assertions run; session/audit-step failure injection remains unavailable per U-03. |
| F-05 | Fixed per prior report | Prior evidence retained; no contrary finding. |
| F-06 | Fixed per prior report | Prior evidence retained; no contrary finding. |
| F-07 | Fixed | Denied privilege checks present; API integration completed. |
| F-08 | Fixed per prior report | Seed README correction retained. |
| F-09 | Fixed | Cleanup guard retained; disposable harness databases were dropped. |

## 3. Execution / Kết quả chạy

| Command | Result |
|---|---|
| `pnpm typecheck` | PASS, exit 0. |
| `pnpm test` | PASS, 13/13. |
| `pnpm test:api` | PASS, 92 passed, 2 slow cases skipped, 0 failed. |
| `RUN_SLOW_TESTS=1 pnpm test:api` | PASS, 94/94, 0 failed or skipped. |
| `pnpm db:test` | PASS, 29/29. |
| `pnpm db:test:plan` | PASS, 14/14. |

Escalated execution completed. Both API runs used disposable databases and the harness dropped each one. / Lượt chạy nâng quyền hoàn tất. Hai lượt API dùng database tạm và harness đã xóa từng database.

## 4. T4 review / Review T4

**EN.** Static review supports the nine endpoint contract direction: tenant identity comes from authenticated context; member changes enforce rank and reject Owner/self/removed targets; billing is Owner-only. `app.ts` injects `provisionDefaultStages` and billing `getMemberCapacity`, preserving module boundaries. Invitation flows lock the organization for seat checks and lock the invitation on acceptance; capacity includes active/suspended members (including Owner) and pending unexpired invitations. IV-05 checks plan/capacity and distinguishes existing accounts from new accounts; new accounts are verified and signed in. Invitation tokens use a URL fragment and development mail is file-backed; production requires an email provider.

The 94/94 integration run exercised T4 membership/invitation, tenant separation, concurrency and slow cases successfully, including the implemented seat and ownership protections. Paging cursor validation, limit+1 and timestamp/id ordering were exercised by the suite. Evidence supports the automated cases, not every possible concurrency interleaving. `getMemberCapacity` fallback to `plan_entitlements` when no snapshot exists is consistent with the entitlement source; plan/trial validity is checked by the billing query. No new implementation defect was established. Production-provider operation remains outside these tests.

**VI.** Review tĩnh phù hợp với hướng contract của chín endpoint: tenant identity lấy từ context xác thực; thay đổi member áp dụng rank và từ chối Owner/self/removed; billing chỉ Owner. `app.ts` inject `provisionDefaultStages` và `getMemberCapacity` từ billing, giữ ranh giới module. Luồng invitation khóa organization khi kiểm seat và khóa invitation khi accept; capacity tính member active/suspended (kể cả Owner) cùng invitation pending chưa hết hạn. IV-05 kiểm plan/capacity và phân biệt account cũ/mới; account mới được verify và đăng nhập. Token invitation dùng URL fragment, mail phát triển ghi file; production yêu cầu email provider.

Lượt integration 94/94 đã chạy thành công các ca T4 về membership/invitation, tenant separation, concurrency và slow case, gồm bảo vệ seat và ownership. Suite cũng chạy kiểm cursor paging, limit+1 và thứ tự timestamp/id. Bằng chứng bao phủ các ca tự động, không phải mọi interleaving có thể. Fallback `getMemberCapacity` sang `plan_entitlements` khi thiếu snapshot phù hợp với nguồn entitlement; billing query kiểm trạng thái plan/trial. Không xác lập lỗi triển khai mới. Vận hành provider production nằm ngoài phạm vi test.

## 5. Recommendations / Đề xuất

- **T2: Accept / Đề xuất nghiệm thu** — session suite passed, including S-10 in the slow run. / Suite session đạt, gồm S-10 ở lượt slow.
- **T3: Accept / Đề xuất nghiệm thu** — integration, tenant-isolation and rollback/audit cases passed; cleanup completed. / Integration, tenant isolation, rollback/audit đạt; cleanup hoàn tất.
- **T4: Accept / Đề xuất nghiệm thu** — member/invitation and concurrency coverage passed in the 94/94 run. / Test member/invitation và concurrency đạt trong lượt 94/94.

These are recommendations, not Project Owner acceptance. Work remains `DRAFT`. This run passed typecheck, `pnpm test` 13/13, normal API 92 pass + 2 skipped, slow API 94/94, `db:test` 29/29 and `db:test:plan` 14/14. / Đây là đề xuất, không phải nghiệm thu của Project Owner. Trạng thái vẫn `DRAFT`. Lượt này đạt typecheck, `pnpm test` 13/13, API thường 92 đạt + 2 bỏ qua, API slow 94/94, `db:test` 29/29 và `db:test:plan` 14/14.
