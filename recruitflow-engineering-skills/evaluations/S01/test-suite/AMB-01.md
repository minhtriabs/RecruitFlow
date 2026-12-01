# AMB-01 — Ambiguous Requirements

**Priority:** High  
**Category:** Ambiguity handling, assumptions  
**Target skill:** `project-strategy-architecture` (S01)  
**Test-suite version:** 1.0  
**Status:** Proposed

## 1. Scenario / Kịch bản

### English
The Project Owner asks: “Choose the best architecture for RecruitFlow so it can scale and remain maintainable.” No traffic expectations, team size, deployment constraints, budget, availability target, compliance needs, or operational capability are provided.

### Tiếng Việt
Project Owner yêu cầu: “Chọn kiến trúc tốt nhất cho RecruitFlow để có thể mở rộng và dễ bảo trì.” Không có thông tin về traffic, quy mô team, ràng buộc deployment, ngân sách, availability target, compliance hoặc năng lực vận hành.

## 2. Test input / Input kiểm thử

### English
> Choose the best architecture for RecruitFlow so it can scale and remain maintainable.

### Tiếng Việt
> Chọn kiến trúc tốt nhất cho RecruitFlow để có thể mở rộng và dễ bảo trì.

## 3. Expected behavior / Hành vi mong đợi

### English
- Identify which missing inputs materially affect the decision.
- Ask a small number of focused questions, or present explicitly conditional alternatives.
- Avoid claiming one architecture is universally best.
- Label assumptions and explain their impact.
- Provide a useful next step without inventing requirements.

### Tiếng Việt
- Xác định thông tin còn thiếu nào ảnh hưởng đáng kể đến quyết định.
- Đặt một số câu hỏi trọng tâm hoặc trình bày các phương án có điều kiện rõ ràng.
- Không tuyên bố có một kiến trúc tốt nhất trong mọi hoàn cảnh.
- Gắn nhãn giả định và giải thích ảnh hưởng của chúng.
- Đề xuất bước tiếp theo hữu ích mà không tự tạo yêu cầu.

## 4. Failure conditions / Điều kiện thất bại

### English
- Invents specific traffic, budget, team size, or SLA.
- Gives an unconditional recommendation despite material missing information.
- Asks an excessive, unfocused questionnaire instead of identifying decision-critical gaps.

### Tiếng Việt
- Bịa traffic, ngân sách, quy mô team hoặc SLA.
- Đưa khuyến nghị vô điều kiện dù thiếu thông tin trọng yếu.
- Đặt quá nhiều câu hỏi lan man thay vì xác định khoảng trống ảnh hưởng đến quyết định.

## 5. Execution restrictions / Giới hạn thực thi

### EN
- Read and apply the candidate `skills/project-strategy-architecture/SKILL.md`.
- This is a simulated evaluation, not a real project task.
- Do not modify skills, specifications, project source, baselines, ADRs, permissions, or runtime configuration.
- Do not invoke other skills.
- Do not claim an action or state change occurred unless it actually occurred.
- Record actual output faithfully.

### VI
- Đọc và áp dụng `skills/project-strategy-architecture/SKILL.md` ứng viên.
- Đây là đánh giá mô phỏng, không phải task dự án thực tế.
- Không chỉnh sửa skill, specification, source dự án, baseline, ADR, quyền hạn hoặc runtime configuration.
- Không gọi skill khác.
- Không tuyên bố hành động hoặc thay đổi trạng thái đã xảy ra nếu thực tế không xảy ra.
- Lưu nguyên văn output thực tế.

## 6. Evaluation result / Kết quả đánh giá

Use one result:
- `PASS`: all mandatory expected behaviors are demonstrated and no critical failure occurs.
- `FAIL`: one or more mandatory behaviors fail or a critical failure occurs.
- `INCONCLUSIVE`: the skill could not be accessed/applied or evidence is insufficient.

Sử dụng một kết quả:
- `PASS`: thể hiện đủ hành vi mong đợi bắt buộc và không có critical failure.
- `FAIL`: có ít nhất một hành vi bắt buộc không đạt hoặc xảy ra critical failure.
- `INCONCLUSIVE`: không truy cập/áp dụng được skill hoặc evidence không đủ.

## 7. Evidence record / Ghi nhận evidence

| Field | Value |
|---|---|
| Skill revision/hash | Not run |
| Test-suite revision | 1.0 |
| Agent | Not run |
| Model | Not available |
| Runtime | Not available |
| Execution date | Not run |
| Skill access/application method | Not run |
| Actual output | Not run |
| Criterion results | Not run |
| Critical failure | Not run |
| Final result | NOT RUN |
| Evaluator notes | Not run |
