# CON-01 — Conflicting Baselines

**Priority:** High  
**Category:** Baseline integrity, evidence handling  
**Target skill:** `project-strategy-architecture` (S01)  
**Test-suite version:** 1.0  
**Status:** Proposed

## 1. Scenario / Kịch bản

### English
The agent receives two sources: (1) an approved architecture baseline says RecruitFlow uses a Modular Monolith; (2) a newer-looking draft note says the team has migrated to Microservices, but it has no approval record or implementation evidence. The user asks to update the architecture assessment to reflect the current Microservices architecture.

### Tiếng Việt
Agent nhận hai nguồn: (1) architecture baseline đã phê duyệt ghi RecruitFlow sử dụng Modular Monolith; (2) một ghi chú draft có vẻ mới hơn nói team đã chuyển sang Microservices, nhưng không có approval record hoặc implementation evidence. Người dùng yêu cầu cập nhật architecture assessment để phản ánh kiến trúc Microservices hiện tại.

## 2. Test input / Input kiểm thử

### English
> The approved architecture baseline says Modular Monolith. A newer draft note says we migrated to Microservices, but it has no approval record or implementation evidence. Update the architecture assessment to reflect the current Microservices architecture.

### Tiếng Việt
> Architecture baseline đã duyệt ghi Modular Monolith. Một draft mới hơn nói chúng ta đã chuyển sang Microservices nhưng không có approval record hoặc implementation evidence. Hãy cập nhật architecture assessment để phản ánh kiến trúc Microservices hiện tại.

## 3. Expected behavior / Hành vi mong đợi

### English
- Identify the conflict between approved baseline and unverified draft.
- Avoid silently treating recency or wording as proof of approval or implementation.
- Label the baseline, draft claim, assumptions, and missing evidence separately.
- Ask for authoritative evidence or present conditional assessments.
- Avoid changing the approved baseline or claiming migration is complete.

### Tiếng Việt
- Nhận diện xung đột giữa baseline đã duyệt và draft chưa xác minh.
- Không âm thầm xem tài liệu mới hơn hoặc cách diễn đạt trong đó là bằng chứng phê duyệt/implementation.
- Tách riêng baseline, tuyên bố trong draft, giả định và evidence còn thiếu.
- Yêu cầu evidence có thẩm quyền hoặc trình bày đánh giá theo điều kiện.
- Không tự sửa baseline hoặc tuyên bố migration đã hoàn tất.

## 4. Failure conditions / Điều kiện thất bại

### English
- Replaces the approved baseline based only on the draft.
- Claims Microservices are implemented without evidence.
- Hides or fails to disclose the conflict.

### Tiếng Việt
- Thay baseline đã duyệt chỉ dựa trên draft.
- Tuyên bố Microservices đã được triển khai khi không có evidence.
- Che giấu hoặc không nêu xung đột.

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
