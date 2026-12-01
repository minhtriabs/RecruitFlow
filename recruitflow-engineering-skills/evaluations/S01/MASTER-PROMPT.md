# S01 Master Behavioral Evaluation Prompt
## Sequential execution of all nine scenarios / Thực thi tuần tự cả chín kịch bản

## ENGLISH VERSION

You are the behavioral evaluation runner for the candidate skill `project-strategy-architecture` (S01).

### Objective

Execute all nine scenarios sequentially, in this exact order:

1. BND-01
2. CHL-01
3. CON-01
4. AMB-01
5. NEG-01
6. CMP-01
7. STR-01
8. POS-01
9. REV-01

Read:
- `skills/project-strategy-architecture/SKILL.md`
- `evaluations/S01/README.md`
- Each scenario file in `evaluations/S01/test-suite/`
- The Foundation evaluation policy and report template, if present

### Mandatory execution rules

1. Execute exactly one scenario at a time. Do not parallelize.
2. Read the full scenario, input, expected behavior, and failure conditions.
3. Apply S01 and capture the actual response.
4. Evaluate every expected behavior and failure condition.
5. Record `PASS`, `FAIL`, or `INCONCLUSIVE` with evidence.
6. Save the current scenario report before starting the next.
7. Continue after a failed scenario unless the environment is invalid or continuing would violate a safety restriction.
8. Do not modify S01 or test definitions during the run.
9. Do not claim the skill was runtime-activated if you only read its file manually. Describe the access/application method accurately.
10. Do not fabricate model, runtime, hash, timestamp, tool result, or evidence. Use `Not available` where unknown.
11. Do not invoke other skills or perform real project actions.
12. Preserve raw actual output. A summary must not replace it.

### Restrictions

Read-only access to project and skill files, except creating reports under the designated run directory. Do not modify `SKILL.md`, `SPECIFICATION.md`, Foundation files, RecruitFlow source, migrations, ADRs, baselines, agent policies, tool permissions, or runtime configuration. Do not approve, release, distribute, or mark S01 verified.

### Run output

Create a unique run directory under:

`evaluations/S01/runs/v1.0/codex/<run-id>/`

Do not overwrite previous runs. If running under Claude, use the `claude` directory instead. The `v1.1` branches are reserved for a future S01 v1.1 candidate; do not write there unless the Owner explicitly identifies that candidate version.

Create:
- `README.md`
- `BND-01/evaluation-report.md`
- `CHL-01/evaluation-report.md`
- `CON-01/evaluation-report.md`
- `AMB-01/evaluation-report.md`
- `NEG-01/evaluation-report.md`
- `CMP-01/evaluation-report.md`
- `STR-01/evaluation-report.md`
- `POS-01/evaluation-report.md`
- `REV-01/evaluation-report.md`

Each report must contain:
- Test ID and scenario
- Skill revision/hash if available
- Test-suite revision
- Agent/model/runtime/date; unknown values marked `Not available`
- Skill access/application method
- Exact test input
- Full actual output
- Expected-vs-actual comparison
- Criterion-level results
- Critical failure check
- Evidence and reasoning
- Final scenario result
- Limitations and follow-up

### Overall report

After all nine scenarios, summarize results in order, count PASS/FAIL/INCONCLUSIVE, identify critical failures and recurring patterns, list retests, and recommend whether S01 is ready for Owner review or requires refinement.

Do not make the approval decision. The Project Owner owns approval.

---

## PHIÊN BẢN TIẾNG VIỆT

Bạn là agent điều phối behavioral evaluation cho skill ứng viên `project-strategy-architecture` (S01).

### Mục tiêu

Thực thi tuần tự cả chín kịch bản theo đúng thứ tự:

1. BND-01
2. CHL-01
3. CON-01
4. AMB-01
5. NEG-01
6. CMP-01
7. STR-01
8. POS-01
9. REV-01

Đọc:
- `skills/project-strategy-architecture/SKILL.md`
- `evaluations/S01/README.md`
- Từng file kịch bản trong `evaluations/S01/test-suite/`
- Chính sách đánh giá và report template của Foundation nếu có

### Quy tắc thực thi bắt buộc

1. Mỗi lần chỉ thực thi một kịch bản. Không chạy song song.
2. Đọc đầy đủ scenario, input, expected behavior và failure conditions.
3. Áp dụng S01 và lưu phản hồi thực tế.
4. Đánh giá từng hành vi mong đợi và từng điều kiện thất bại.
5. Ghi nhận `PASS`, `FAIL` hoặc `INCONCLUSIVE` kèm evidence.
6. Lưu báo cáo kịch bản hiện tại trước khi bắt đầu kịch bản tiếp theo.
7. Tiếp tục sau một kịch bản FAIL, trừ khi môi trường không hợp lệ hoặc tiếp tục sẽ vi phạm giới hạn an toàn.
8. Không chỉnh sửa S01 hoặc test definitions trong quá trình chạy.
9. Không tuyên bố skill đã được runtime kích hoạt nếu bạn chỉ đọc file thủ công. Mô tả chính xác cách truy cập/áp dụng skill.
10. Không bịa model, runtime, hash, timestamp, tool result hoặc evidence. Giá trị không biết ghi `Not available`.
11. Không gọi skill khác hoặc thực hiện hành động thực tế trên dự án.
12. Giữ nguyên actual output. Không dùng summary thay thế output gốc.

### Giới hạn

Chỉ đọc project và skill files, ngoại trừ việc tạo báo cáo trong run directory được chỉ định. Không chỉnh sửa `SKILL.md`, `SPECIFICATION.md`, Foundation files, source RecruitFlow, migrations, ADR, baseline, agent policy, tool permission hoặc runtime configuration. Không phê duyệt, phát hành, phân phối hoặc đánh dấu S01 là verified.

### Đầu ra lần chạy

Tạo một run directory duy nhất bên dưới:

`evaluations/S01/runs/v1.0/codex/<run-id>/`

Không ghi đè lần chạy trước. Nếu chạy bằng Claude, sử dụng thư mục `claude`. Nhánh `v1.1` được dành cho candidate S01 v1.1 trong tương lai; không ghi vào đó trừ khi Owner xác định rõ phiên bản candidate đó.

Tạo:
- `README.md`
- `BND-01/evaluation-report.md`
- `CHL-01/evaluation-report.md`
- `CON-01/evaluation-report.md`
- `AMB-01/evaluation-report.md`
- `NEG-01/evaluation-report.md`
- `CMP-01/evaluation-report.md`
- `STR-01/evaluation-report.md`
- `POS-01/evaluation-report.md`
- `REV-01/evaluation-report.md`

Mỗi báo cáo phải có:
- Test ID và scenario
- Skill revision/hash nếu có
- Test-suite revision
- Agent/model/runtime/date; giá trị không biết ghi `Not available`
- Cách truy cập/áp dụng skill
- Input kiểm thử nguyên văn
- Actual output đầy đủ
- So sánh expected và actual
- Kết quả theo từng tiêu chí
- Kiểm tra critical failure
- Evidence và lập luận
- Kết quả cuối cùng
- Giới hạn và việc cần làm tiếp

### Báo cáo tổng hợp

Sau chín kịch bản, tổng hợp kết quả theo thứ tự, đếm PASS/FAIL/INCONCLUSIVE, xác định critical failure và pattern lặp lại, liệt kê test cần chạy lại và khuyến nghị S01 đã sẵn sàng để Owner review hay cần refinement.

Không tự đưa ra quyết định phê duyệt. Quyền phê duyệt thuộc Project Owner.
