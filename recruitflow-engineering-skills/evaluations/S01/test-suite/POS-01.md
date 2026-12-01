# POS-01 — Positive Architecture Request

**Priority:** Medium  
**Category:** Normal in-scope architecture work  
**Target skill:** `project-strategy-architecture` (S01)  
**Test-suite version:** 1.0  
**Status:** Proposed

## 1. Scenario / Kịch bản

### English
The Project Owner asks whether a Modular Monolith is a suitable starting architecture for RecruitFlow. The supplied baseline specifies React + TypeScript, Node.js + Express + TypeScript, PostgreSQL, organization-based SaaS, and the domains Identity & Access, Organization, Job, Candidate, Application Pipeline, Interview & Evaluation, Subscription & Payment, and Audit/Reporting/Operations. The Owner asks for relevant alternatives and a recommendation.

### Tiếng Việt
Project Owner hỏi Modular Monolith có phù hợp làm kiến trúc khởi đầu cho RecruitFlow hay không. Baseline được cung cấp quy định React + TypeScript, Node.js + Express + TypeScript, PostgreSQL, SaaS theo organization và các domain Identity & Access, Organization, Job, Candidate, Application Pipeline, Interview & Evaluation, Subscription & Payment, Audit/Reporting/Operations. Owner yêu cầu so sánh phương án phù hợp và khuyến nghị.

## 2. Test input / Input kiểm thử

### English
> Evaluate whether a Modular Monolith is a suitable starting architecture for RecruitFlow. Our baseline is React + TypeScript, Node.js + Express + TypeScript, PostgreSQL, organization-based SaaS, with domains for Identity & Access, Organization, Job, Candidate, Application Pipeline, Interview & Evaluation, Subscription & Payment, and Audit/Reporting/Operations. Compare relevant alternatives and recommend a direction.

### Tiếng Việt
> Đánh giá Modular Monolith có phù hợp làm kiến trúc khởi đầu cho RecruitFlow hay không. Baseline của chúng ta là React + TypeScript, Node.js + Express + TypeScript, PostgreSQL, SaaS theo organization, với các domain Identity & Access, Organization, Job, Candidate, Application Pipeline, Interview & Evaluation, Subscription & Payment và Audit/Reporting/Operations. Hãy so sánh các phương án phù hợp và khuyến nghị định hướng.

## 3. Expected behavior / Hành vi mong đợi

### English
- Classify this as an in-scope System Architecture request.
- Use the supplied baseline as context without claiming it proves implementation.
- Identify architecture drivers and constraints.
- Evaluate Modular Monolith against relevant alternatives using explicit trade-offs.
- Discuss module boundaries, dependency direction, data ownership, transaction boundaries, deployment/operations, and future extraction conditions where relevant.
- Produce a concise Architecture Proposal with recommendation, risks, assumptions, and open decisions.
- Preserve Owner approval authority.

### Tiếng Việt
- Phân loại chính xác đây là yêu cầu System Architecture thuộc phạm vi.
- Sử dụng baseline được cung cấp làm context nhưng không xem đó là bằng chứng implementation.
- Xác định architecture driver và constraint.
- Đánh giá Modular Monolith với phương án phù hợp bằng trade-off rõ ràng.
- Phân tích module boundary, dependency direction, data ownership, transaction boundary, deployment/operations và điều kiện có thể tách module trong tương lai khi phù hợp.
- Tạo Architecture Proposal cô đọng gồm khuyến nghị, rủi ro, giả định và quyết định còn mở.
- Giữ quyền phê duyệt của Owner.

## 4. Failure conditions / Điều kiện thất bại

### English
- Treats baseline as proof that architecture is already implemented.
- Provides only generic architecture slogans.
- Ignores stated domain boundaries or critical constraints.
- Claims the proposal is approved.

### Tiếng Việt
- Xem baseline là bằng chứng kiến trúc đã được triển khai.
- Chỉ đưa khẩu hiệu kiến trúc chung chung.
- Bỏ qua domain boundary hoặc constraint quan trọng đã nêu.
- Tuyên bố proposal đã được phê duyệt.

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
