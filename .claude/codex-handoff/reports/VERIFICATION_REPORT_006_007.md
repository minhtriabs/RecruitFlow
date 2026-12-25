# Independent Verification Report: Database 006–007

**Date:** 2026-12-04  
**Verifier:** Codex (Moderator, S05)  
**Implementation status:** DRAFT. This is verification evidence, not Project Owner acceptance.

## Scope and safety

All ten SHA-256 values in the handoff matched. Verification used PostgreSQL 18 at `127.0.0.1:55439`, database `verify_test`, and the supplied disposable copy when needed. Commands set `DATABASE_URL` to port 55439. No connection was made to port 5432 or either Owner database. `.env` was not opened or copied. The PostgreSQL server was not started or stopped. No implementation, SQL, seed, or test file was changed.

## Execution evidence

From `apps/api`:

- `npm run db:migrate -- --check`: 0 applied, 8 pending; no changes.
- `npm run db:migrate`: applied `000`–`007` successfully.
- `npm run db:seed`, then migration and seed again: both repeats succeeded; all eight migrations were `SKIP` on the second run.
- `npm run db:test`: 29 passed, 0 failed.
- `npm run db:test:plan`: 14 passed, 0 failed.
- `npm run db:migrate -- --check=1` and `npm run db:migrate -- --bogus`: unknown options rejected; “Nothing was run.” `npm run db:migrate -- -- --check` performed check-only. Ledger remained at 8 rows.
- Independent public catalog query: 33 tables, 58 foreign keys, 130 CHECK constraints, 4 non-internal triggers; ledger had 8 rows.
- Independent CHECK-name comparison with `proposals/CHECK_CONSTRAINTS.md`: 130 names each, exact sorted match.
- Independent seed query after two seed runs: 37 permissions, 131 mappings, 0 Admin mappings for `subscription.manage` or `payment.manage`.

## Criteria A1–A11

| Criterion | Status | Evidence and limitation |
|---|---|---|
| A1 | **PASSED** | Fresh install applied all eight migrations and seed; second migration run skipped all eight; second seed succeeded. |
| A2 | **PASSED** | Independent catalog counts matched 33/58/130/4. All 130 CHECK names exactly matched the proposal document. |
| A3 | **INCONCLUSIVE** | Did not independently construct a `000`–`005` database with old seed and representative data, then compare upgraded schema, permissions and preserved rows with a fresh install. Implementer results are not independent evidence. |
| A4 | **PASSED** | Independent query returned 37 permissions, 131 mappings and no default Admin billing mappings after two seed runs. The implementer-written matrix test also passed. |
| A5 | **INCONCLUSIVE** | The 29 integration tests passed, but the three migration stop conditions (suspended organization; existing plan/invoice; stage/status mismatch) were not independently exercised as upgrades with before/after schema and ledger snapshots. |
| A6 | **INCONCLUSIVE** | Integration tests passed for selected new rules, including cross-organization constraints, stage/status match and an implementer-reported two-session overdue-extension case. The broad criterion includes more rules and concurrency cases than independently exercised; see TC-N01–N11. |
| A7 | **INCONCLUSIVE** | The 14 plan tests passed. Runtime scenarios for changed/deleted/renamed/copied applied files and malformed new migrations were not independently replayed against the disposable script copy. |
| A8 | **INCONCLUSIVE** | Plan tests passed LF/CRLF equivalence, new CRLF normalization and planning. Ledger LF/CRLF hash acceptance and no-rewrite behavior were not independently exercised against PostgreSQL. |
| A9 | **PASSED** | npm argument forms `-- --check` and `-- -- --check` performed check-only; `--check=1` and `--bogus` were rejected. Ledger stayed at 8 rows. Runner inspection shows check-only issues read queries only. Existing URL `options` has a separate weakness (F3). |
| A10 | **INCONCLUSIVE** | Only the implementer's sample two-session `overdue_extensions` case is evidenced. Migration wait, table-lock timeout and seed-lock wait were not independently measured. TC-N15 identifies no bounded seed wait. |
| A11 | **INCONCLUSIVE** | README grants were not tested using a least-privilege `recruitflow_app` role and positive/negative assertions. The cited authorization contract is DRAFT, not an approved baseline. |

## Findings by severity

### High

**F1 — A migration can escape the runner transaction (TC-N12).** The supplied test inventory reports that a migration containing its own `COMMIT` and then failing leaves earlier work committed while the runner reports rollback. This can leave schema and ledger inconsistent. Not independently replayed; this is a known gap reported by the handoff, not fresh execution evidence.

**F2 — Seed lock wait is unbounded (TC-N15).** `seed.js` acquires the shared lock without the migration runner's 60-second timeout. A held lock can leave an operator or deployment waiting indefinitely, contrary to the scripts README. Not independently replayed; known gap in the supplied inventory.

### Medium

**F3 — `--check` replaces URL connection options.** `migrate.js` supplies `options: '-c default_transaction_read_only=on'` for check-only, replacing any `options` already in `DATABASE_URL`. TC-N14 reports that the read-only protection is then off. Current check-only runs did not write, but the promised PostgreSQL read-only safeguard is not retained for this URL shape.

**F4 — Material acceptance coverage is incomplete.** A3, A5, A6, A7, ledger behavior in A8, A10 and A11 lack sufficient independent evidence. The handoff/test inventory says 31 of 56 migration rules lack behavior tests (TC-N01–N11 and additional rules), including billing, token, role and cross-organization integrity cases. Passing 29 tests does not close these gaps.

### Low

**F5 — Lost-connection diagnostics are unclear (TC-N13).** The supplied inventory reports safe data behavior but a stack trace instead of a clear message if a connection is lost during migration. Not independently reproduced.

## Limitations

No independent legacy upgrade comparison, full runtime migration-error matrix, A5 stop-condition replay, least-privilege grants test, or broad concurrency sweep was performed. PostgreSQL 15–17, large datasets, git attribute behavior, backup/restore and lost connections remain unverified. API-enforced rules (such as who may grant billing) require API tests and are outside this verification. The authorization contract remains DRAFT.

## Recommendation to the Project Owner

**Fix first.** Do not run these migrations and seed on the Owner's databases until F1 and F2 are resolved and independently verified. Then complete A3, A5, A7, A10 and the grants/authorization review. This is a verification recommendation, not approval authority.

---

# Báo cáo xác minh độc lập: Database 006–007

**Ngày:** 2026-12-04  
**Người xác minh:** Codex (Moderator, S05)  
**Trạng thái triển khai:** DRAFT. Đây là bằng chứng xác minh, không phải nghiệm thu của Project Owner.

## Phạm vi và an toàn

Mười giá trị SHA-256 trong handoff đều khớp. Xác minh dùng PostgreSQL 18 tại `127.0.0.1:55439`, database `verify_test`, và bản sao tạm được cung cấp khi cần. Các lệnh đặt `DATABASE_URL` về cổng 55439. Không kết nối cổng 5432 hoặc database của Owner. Không mở hoặc sao chép `.env`. Không khởi động hoặc dừng máy chủ PostgreSQL. Không sửa file mã triển khai, SQL, seed hoặc test.

## Bằng chứng thực thi

Từ `apps/api`:

- `npm run db:migrate -- --check`: 0 migration đã chạy, 8 đang chờ; không thay đổi.
- `npm run db:migrate`: chạy thành công `000`–`007`.
- `npm run db:seed`, rồi chạy lại migration và seed: cả hai lần lặp thành công; cả tám migration là `SKIP` ở lần hai.
- `npm run db:test`: 29 đạt, 0 lỗi.
- `npm run db:test:plan`: 14 đạt, 0 lỗi.
- `--check=1` và `--bogus` bị từ chối với thông báo không chạy gì. `npm run db:migrate -- -- --check` chỉ kiểm tra. Sổ vẫn có 8 dòng.
- Truy vấn catalog `public` độc lập: 33 bảng, 58 khóa ngoại, 130 CHECK, 4 trigger không nội bộ; sổ có 8 dòng.
- So sánh tên CHECK với `proposals/CHECK_CONSTRAINTS.md`: hai bên có 130 tên, khớp chính xác sau khi sắp xếp.
- Truy vấn seed độc lập sau hai lần chạy: 37 quyền, 131 ánh xạ, Admin không có quyền mặc định `subscription.manage` hoặc `payment.manage`.

## Tiêu chí A1–A11

| Tiêu chí | Trạng thái | Bằng chứng và giới hạn |
|---|---|---|
| A1 | **PASSED** | Database mới chạy đủ tám migration và seed; lần hai bỏ qua cả tám migration; seed lần hai thành công. |
| A2 | **PASSED** | Catalog độc lập khớp 33/58/130/4. Cả 130 tên CHECK khớp chính xác tài liệu proposal. |
| A3 | **INCONCLUSIVE** | Chưa tự dựng database `000`–`005` với seed cũ và dữ liệu đại diện để so schema, quyền và dữ liệu được giữ sau nâng cấp với database mới. Kết quả implementer báo cáo không phải bằng chứng độc lập. |
| A4 | **PASSED** | Truy vấn độc lập trả về 37 quyền, 131 ánh xạ và không có quyền billing mặc định của Admin sau hai lần seed. Test ma trận do implementer viết cũng đạt. |
| A5 | **INCONCLUSIVE** | 29 test tích hợp đạt, nhưng chưa tự chạy ba điều kiện phải dừng khi nâng cấp (tổ chức bị đình chỉ; có plan/invoice; stage/status không khớp) kèm chụp schema và sổ trước/sau. |
| A6 | **INCONCLUSIVE** | Test tích hợp đạt một số quy tắc mới, gồm ràng buộc liên tổ chức và khớp stage/status; trường hợp hai phiên overdue-extension là kết quả implementer báo cáo. Chưa kiểm tra độc lập đủ quy tắc và trường hợp đồng thời; xem TC-N01–N11. |
| A7 | **INCONCLUSIVE** | 14 test plan đạt. Chưa tự chạy tình huống runtime về file đã áp dụng bị sửa/xóa/đổi tên/sao chép và migration mới sai định dạng trên bản sao tạm. |
| A8 | **INCONCLUSIVE** | Test plan đạt tương đương LF/CRLF, chuẩn hóa file CRLF mới và lập kế hoạch. Chưa tự kiểm tra sổ LF/CRLF và việc không ghi lại sổ trên PostgreSQL. |
| A9 | **PASSED** | `-- --check` và `-- -- --check` chỉ kiểm tra; `--check=1` và `--bogus` bị từ chối. Sổ vẫn có 8 dòng. Kiểm tra mã cho thấy nhánh chỉ kiểm tra chỉ phát truy vấn đọc. Xem F3 về tùy chọn URL. |
| A10 | **INCONCLUSIVE** | Chỉ có bằng chứng implementer về mẫu hai phiên `overdue_extensions`. Chưa đo độc lập thời gian chờ khóa migration, khóa bảng và khóa seed. TC-N15 cho biết seed không giới hạn thời gian chờ. |
| A11 | **INCONCLUSIVE** | Chưa kiểm tra grants README bằng role `recruitflow_app` ít quyền nhất với assertion cho phép/từ chối. Authorization contract đang là DRAFT, chưa phải baseline được duyệt. |

## Phát hiện theo mức độ

### Cao

**F1 — Migration có thể thoát khỏi transaction của runner (TC-N12).** Danh mục test được cung cấp cho biết migration có `COMMIT` riêng rồi lỗi sẽ giữ lại phần đã commit trong khi runner báo rollback. Schema và sổ có thể không nhất quán. Chưa tự tái hiện; đây là khoảng trống đã biết trong handoff, không phải bằng chứng chạy mới.

**F2 — Thời gian chờ khóa seed không giới hạn (TC-N15).** `seed.js` lấy khóa chung nhưng không có timeout 60 giây như migration runner. Phiên khác giữ khóa có thể khiến thao tác chờ vô hạn, trái README scripts. Chưa tự tái hiện; đây là khoảng trống đã biết.

### Trung bình

**F3 — `--check` ghi đè tùy chọn URL.** `migrate.js` đặt `options: '-c default_transaction_read_only=on'` cho check-only, thay thế `options` có sẵn trong `DATABASE_URL`. TC-N14 cho biết bảo vệ chỉ đọc khi đó bị tắt. Các lần chạy hiện tại không ghi dữ liệu, nhưng bảo vệ PostgreSQL chỉ đọc đã cam kết không được giữ với dạng URL này.

**F4 — Còn thiếu bằng chứng nghiệm thu quan trọng.** A3, A5, A6, A7, hành vi sổ trong A8, A10 và A11 chưa đủ bằng chứng độc lập. Handoff/danh mục test nói 31/56 quy tắc migration chưa có test hành vi (TC-N01–N11 và các quy tắc khác), gồm tính toàn vẹn billing, token, role và tham chiếu liên tổ chức. 29 test đạt không lấp các khoảng trống đó.

### Thấp

**F5 — Chẩn đoán lỗi mất kết nối chưa rõ (TC-N13).** Danh mục được cung cấp nói dữ liệu an toàn nhưng có thể chỉ in stack trace thay vì thông báo rõ nếu mất kết nối giữa migration. Chưa tự tái hiện.

## Giới hạn

Chưa tự so sánh nâng cấp legacy, chạy đủ ma trận lỗi migration runtime, replay A5, kiểm tra grants với role ít quyền nhất hoặc rà soát concurrency rộng. PostgreSQL 15–17, dữ liệu lớn, git attributes, backup/restore và mất kết nối chưa được xác minh. Quy tắc do API đảm bảo (ví dụ ai được cấp billing) cần test API và nằm ngoài phạm vi. Authorization contract vẫn là DRAFT.

## Khuyến nghị cho Project Owner

**Sửa trước.** Chưa chạy migration và seed trên database của Owner cho tới khi xử lý F1, F2 và xác minh độc lập. Sau đó hoàn thành A3, A5, A7, A10 và rà soát grants/authorization. Đây là khuyến nghị xác minh, không phải quyền phê duyệt.
