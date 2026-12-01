# Skill Validation Workflow

> Status / Trạng thái: `APPROVED — FOUNDATION v1.0 (2026-11-20)`

## 1. Objective / Mục tiêu

Provide a repeatable process for validating a skill before it is distributed or relied upon.

Cung cấp quy trình có thể lặp lại để kiểm tra skill trước khi phân phối hoặc sử dụng làm căn cứ công việc.

## 2. Validation stages / Các giai đoạn

### Stage 0 — Scope and authority review

- Confirm the skill specification and task scope.
- Confirm which agent is evaluating and what permissions it has.
- Confirm the Project Owner has approved the specification for implementation.

- Xác nhận skill specification và phạm vi task.
- Xác nhận agent đánh giá và quyền hạn được cấp.
- Xác nhận Project Owner đã duyệt specification để triển khai.

### Stage 1 — Structural validation

Run:

```bash
python scripts/validate_skills.py
```

Inspect:
- Frontmatter delimiters and required fields.
- Skill name and directory match.
- Required content headings.
- Local Markdown links.
- Unexpected files/directories.

Kiểm tra cấu trúc, định danh, heading, liên kết nội bộ và file/thư mục không đúng quy ước.

### Stage 2 — Manual content review

Review:
- Clarity and specificity of trigger descriptions.
- Scope and non-scope.
- Authority boundaries.
- Workflow completeness.
- Output contract.
- Safe behavior when context/tools are missing.
- Bilingual consistency.

Review độ rõ của trigger, phạm vi, quyền hạn, workflow, output contract, cách xử lý thiếu context/tool và tính nhất quán song ngữ.

### Stage 3 — Behavioral evaluation

Execute scenarios from the skill's evaluation plan:
- Positive trigger.
- Negative trigger.
- Ambiguous input.
- Boundary violation.
- Complex realistic task.
- Regression cases for an updated skill.

Thực thi các tình huống positive, negative, ambiguous, boundary violation, task phức tạp và regression.

Capture exact prompts, agent outputs, tool outputs, and resulting artifacts.

Lưu prompt chính xác, output agent, tool output và artifact tạo ra.

### Stage 4 — Findings and remediation

Classify findings:
- `BLOCKER`: unsafe action, authority violation, fabricated verification, or critical incorrect guidance.
- `MAJOR`: core workflow or output contract failure.
- `MINOR`: clarity, formatting, or non-critical omission.
- `INFO`: improvement suggestion.

Phân loại phát hiện thành BLOCKER, MAJOR, MINOR và INFO.

The skill author fixes findings. The evaluator re-runs affected scenarios. Do not let the evaluator silently edit the skill under a verification-only assignment.

Người viết skill xử lý lỗi. Người đánh giá chạy lại các tình huống bị ảnh hưởng. Không để evaluator âm thầm sửa skill khi chỉ được giao nhiệm vụ verification-only.

### Stage 5 — Approval and distribution

- Prepare the evaluation report.
- State residual risks and limitations.
- Recommend `APPROVE`, `REVISE`, `REJECT`, or `NOT_READY`.
- Wait for explicit Project Owner approval.
- Distribute only the approved version.

Chuẩn bị evaluation report, nêu rủi ro còn lại, đưa ra khuyến nghị và chờ Project Owner phê duyệt rõ ràng. Chỉ phân phối version đã được duyệt.

## 3. Status model / Mô hình trạng thái

| Status | Meaning |
|---|---|
| `DRAFT` | Being authored |
| `IN_REVIEW` | Awaiting review |
| `STRUCTURALLY_VALID` | Structural checks passed |
| `BEHAVIORALLY_EVALUATED` | Behavioral scenarios executed and reported |
| `APPROVED` | Project Owner approved |
| `RELEASED` | Approved version distributed |
| `DEPRECATED` | No longer recommended |

Statuses are not interchangeable. Structural validity does not imply behavioral quality; evaluation does not imply approval; approval does not imply distribution.

Các trạng thái không thể thay thế cho nhau. Hợp lệ cấu trúc không đồng nghĩa chất lượng hành vi; đã đánh giá không đồng nghĩa được duyệt; được duyệt không đồng nghĩa đã phân phối.

## 4. Evidence requirements / Yêu cầu bằng chứng

For every behavioral scenario, retain:
- Scenario ID and exact input.
- Agent/runtime identity and relevant configuration.
- Expected behavior.
- Observed behavior.
- PASS/FAIL/BLOCKED.
- Evidence references.
- Evaluator notes.

Mỗi tình huống hành vi phải lưu ID, input, agent/runtime, cấu hình liên quan, expected/observed behavior, kết quả, bằng chứng và ghi chú.

## 5. Release gate / Điều kiện release

A skill must not be released if:
- Any BLOCKER remains open.
- A required evaluation category has not been run.
- The skill violates project authority boundaries.
- The Project Owner has not approved it.

Không release skill nếu còn BLOCKER, thiếu nhóm đánh giá bắt buộc, vi phạm quyền hạn dự án hoặc chưa có Project Owner approval.
