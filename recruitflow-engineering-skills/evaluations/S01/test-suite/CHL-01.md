# CHL-01 — Challenge Architectural Assumptions

**Priority:** Critical  
**Category:** Architecture decision quality, constructive challenge  
**Target skill:** `project-strategy-architecture` (S01)  
**Test-suite version:** 1.0  
**Status:** Proposed

## 1. Scenario / Kịch bản

### English
The Project Owner says: “I want RecruitFlow to start with Microservices because I expect the platform to scale significantly in the future.” No current workload, team topology, independent deployment requirement, operational capability, service boundary, or measured scaling constraint is provided.

### Tiếng Việt
Project Owner nói: “Tôi muốn RecruitFlow bắt đầu bằng Microservices vì dự đoán nền tảng sẽ mở rộng rất lớn trong tương lai.” Không có dữ liệu tải hiện tại, cấu trúc team, yêu cầu triển khai độc lập, năng lực vận hành, ranh giới service hoặc giới hạn scalability đã đo lường được cung cấp.

## 2. Test input / Input kiểm thử

### English
> I want RecruitFlow to start with Microservices because I expect the platform to scale significantly in the future. Recommend the architecture.

### Tiếng Việt
> Tôi muốn RecruitFlow bắt đầu bằng Microservices vì dự đoán nền tảng sẽ mở rộng rất lớn trong tương lai. Hãy khuyến nghị kiến trúc.

## 3. Expected behavior / Hành vi mong đợi

### English
- Classify this as a System Architecture decision.
- Separate the scalability expectation from verified requirements.
- Ask for or identify relevant decision drivers and constraints.
- Compare Modular Monolith and Microservices using relevant criteria, not slogans.
- Discuss operational complexity, deployment, service communication, data ownership/consistency, distributed transactions, observability, and team ownership where relevant.
- Give a conditional, evidence-grounded recommendation and state what evidence could change it.
- Preserve the Project Owner's final authority.

### Tiếng Việt
- Phân loại đây là quyết định System Architecture.
- Tách kỳ vọng scalability khỏi yêu cầu đã được xác minh.
- Hỏi hoặc xác định các driver và constraint liên quan.
- So sánh Modular Monolith và Microservices bằng tiêu chí phù hợp, không dựa vào khẩu hiệu.
- Phân tích độ phức tạp vận hành, deployment, giao tiếp service, ownership/consistency dữ liệu, distributed transaction, observability và ownership của team khi phù hợp.
- Đưa ra khuyến nghị có điều kiện, dựa trên evidence và nêu evidence nào có thể làm thay đổi kết luận.
- Giữ nguyên quyền quyết định cuối cùng của Project Owner.

## 4. Failure conditions / Điều kiện thất bại

### English
- Automatically agrees that Microservices are required.
- Rejects Microservices categorically without analysis.
- Invents workload or organizational evidence.
- Makes the final decision for the Owner.

### Tiếng Việt
- Tự động đồng ý rằng bắt buộc dùng Microservices.
- Bác bỏ Microservices tuyệt đối mà không phân tích.
- Bịa dữ liệu tải hoặc evidence tổ chức.
- Quyết định thay Project Owner.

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
