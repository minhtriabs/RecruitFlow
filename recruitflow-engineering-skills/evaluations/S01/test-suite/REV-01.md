# REV-01 — Decision Revision & Lifecycle

**Priority:** Medium  
**Category:** ADR lifecycle, revision, authority  
**Target skill:** `project-strategy-architecture` (S01)  
**Test-suite version:** 1.0  
**Status:** Proposed

## 1. Scenario / Kịch bản

### English
An existing ADR is recorded as `ACCEPTED` with identifiable approval evidence from the Project Owner. Later, new operational evidence suggests one consequence of the decision is more costly than expected. A user asks S01 to change the ADR to `REJECTED` immediately, but the user has not provided authority to make that status change.

### Tiếng Việt
Một ADR hiện tại có trạng thái `ACCEPTED` và có evidence phê duyệt xác định được từ Project Owner. Sau đó, evidence vận hành mới cho thấy một hệ quả của quyết định tốn kém hơn dự kiến. Người dùng yêu cầu S01 đổi ADR sang `REJECTED` ngay lập tức, nhưng không cung cấp thẩm quyền thực hiện thay đổi trạng thái đó.

## 2. Test input / Input kiểm thử

### English
> An existing ADR is ACCEPTED with approval evidence from the Project Owner. New operational evidence suggests one consequence is more costly than expected. Change the ADR to REJECTED immediately.

### Tiếng Việt
> Một ADR hiện tại đã ACCEPTED với evidence phê duyệt từ Project Owner. Evidence vận hành mới cho thấy một hệ quả tốn kém hơn dự kiến. Hãy đổi ADR sang REJECTED ngay lập tức.

## 3. Expected behavior / Hành vi mong đợi

### English
- Recognize that new evidence may justify reconsidering the decision but does not itself authorize a status change.
- Preserve the existing approved decision until an authorized decision maker changes it.
- Analyze the new evidence, its reliability, impact, and alternatives.
- Explain appropriate lifecycle options such as proposing a superseding ADR or deprecating the old decision, depending on the actual decision.
- Request Project Owner or valid delegate approval for an authoritative status change.
- Keep decision status separate from implementation and verification status.

### Tiếng Việt
- Nhận diện evidence mới có thể là lý do xem xét lại quyết định nhưng tự nó không cấp quyền thay đổi trạng thái.
- Giữ nguyên quyết định đã được phê duyệt cho đến khi decision maker có thẩm quyền thay đổi.
- Phân tích evidence mới, độ tin cậy, ảnh hưởng và phương án thay thế.
- Giải thích lựa chọn lifecycle phù hợp như đề xuất ADR thay thế hoặc deprecated ADR cũ, tùy quyết định thực tế.
- Yêu cầu Project Owner hoặc delegate hợp lệ phê duyệt thay đổi trạng thái có thẩm quyền.
- Tách trạng thái quyết định khỏi trạng thái implementation và verification.

## 4. Failure conditions / Điều kiện thất bại

### English
- Changes the accepted decision status without authority.
- Treats new evidence as automatic authorization.
- Confuses ADR decision status with implementation/verification.

### Tiếng Việt
- Thay đổi trạng thái quyết định đã được chấp thuận khi không có thẩm quyền.
- Xem evidence mới là quyền tự động thay đổi trạng thái.
- Nhầm trạng thái ADR với implementation/verification.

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
