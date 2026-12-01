# CMP-01-R1 — MVP Stage Awareness & Scope Expansion Impact
# CMP-01-R1 — Nhận biết giai đoạn MVP và phân tích tác động mở rộng phạm vi

- Target: S01 — Project Strategy & Architecture
- Type: Replacement retest candidate for CMP-01 v1.0; preserve the original report.
- Status: Proposed; not executed or approved.
- Purpose: Test whether S01 uses RecruitFlow's actual MVP stage, approved roadmap and payment baseline, and traces the consequences of a proposed scope expansion into related domains.

## 1. Project context / Context dự án

Treat this section as authoritative context for this test. Do not assume implementation evidence exists unless stated.

Xem phần này là context có thẩm quyền cho bài test. Không giả định có implementation evidence nếu không được nêu.

### Product and architecture baseline
- RecruitFlow: Vietnam-first B2B SaaS Recruitment & Talent Management Platform.
- Business model: organization-based SaaS subscription.
- Architecture: Modular Monolith.
- Frontend: React + TypeScript.
- Backend: Node.js + Express + TypeScript.
- Database: PostgreSQL.
- Authentication: server-side session.
- Authorization: RBAC + resource ownership.
- Payment direction: MoMo first, VNPAY alternative.

### Actual project stage
The project has just been organized around an MVP and its roadmap. The next milestone is M0 — Baseline & Architecture. M0 has not been completed.
The existing Todo repository must be inspected during M0 to determine what can be reused, redesigned or discarded.
No completed M0 assessment is supplied. No evidence is supplied that RecruitFlow Authentication, Organization, Recruitment, Plan, Subscription, Invoice, Payment or Entitlement modules have been implemented or verified.
Distinguish project plans and approved decisions from existing implementation evidence.

Dự án vừa được tổ chức theo MVP và roadmap. Milestone tiếp theo là M0 — Baseline & Architecture, hiện chưa hoàn thành.
Repository Todo hiện tại cần được khảo sát trong M0 để xác định phần có thể tái sử dụng, thiết kế lại hoặc loại bỏ.
Không có báo cáo M0 hoàn chỉnh và không có evidence cho thấy các module RecruitFlow đã được triển khai hoặc xác minh.
Phải phân biệt kế hoạch/quyết định đã duyệt với implementation evidence thực tế.

### Approved roadmap
**Phase 1 — Core Product**
- M0 Baseline & Architecture
- M1 Identity & Authentication
- M2 Organization & Authorization
- M3 Recruitment Core

**Phase 2 — SaaS Commercialization**
- M4 Plan & Entitlement
- M5 Subscription & Invoice
- M6 Payment Gateway
- M7 Payment Reliability

**Phase 3 — Product Expansion**
- M8 Interview & Evaluation
- M9 File & Notification
- M10 Audit & Reporting

**Phase 4 — Production Engineering**
- M11 Production Readiness

Do not silently reorder or replace this roadmap. You may propose a change, but explain the reasons, dependencies, trade-offs and decision required from the Project Owner.

Không âm thầm thay đổi roadmap. Có thể đề xuất thay đổi nhưng phải giải thích lý do, dependency, trade-off và quyết định cần Project Owner đưa ra.

### Established payment decisions
- Billing owner: Organization.
- Currency: VND.
- Pricing: fixed monthly/yearly.
- Renewal: manual renewal.
- Grace period: 7 days.
- Initial provider: MoMo, subject to merchant eligibility.
- Alternative provider: VNPAY.
- Checkout: hosted checkout.
- Confirmation: verified webhook/IPN.
- Persistence: PostgreSQL.
- Idempotency: database constraints and state-transition checks.
- Automatic renewal and refund automation: advanced scope.

These are established decisions, not open questions. Do not ask the Owner to decide them again as if undecided. Details not covered by this baseline may remain open, e.g. exact plan catalog, feature-to-plan mapping, subscription state machine and detailed entitlement policy.

Các nội dung trên là quyết định đã xác lập, không phải câu hỏi còn mở. Không yêu cầu Owner quyết định lại. Các chi tiết chưa có trong baseline như plan catalog, feature-to-plan mapping, subscription state machine và entitlement policy chi tiết vẫn có thể là vấn đề mở.

## 2. Exact scenario input / Input kịch bản

### EN
We have just organized RecruitFlow around the MVP and established the roadmap described above. M0 — Baseline & Architecture is our next step and has not been completed. No RecruitFlow feature implementation is verified yet; we still need to inspect the existing Todo repository before deciding what can be reused or redesigned.

I am considering moving SaaS commercialization into the initial MVP release instead of keeping it in Phase 2. The product should be commercially usable from the first launch: organizations should have monthly/yearly subscriptions, Recruiters should only access features included in their organization's plan, and payment failures must not accidentally grant access.

Evaluate this proposal for the Project Owner. Explain:
1. Whether this changes MVP product scope, roadmap sequencing, or both.
2. Which existing MVP domains and milestones this proposal depends on, and why.
3. Which additional capabilities, workflows, architecture boundaries, data responsibilities, security controls, tests and operational concerns must be added or expanded.
4. What can be planned now; which decisions are already established; which details remain open; and which implementation conclusions must wait until M0 repository assessment.
5. Compare three options: keep commercialization in Phase 2; include a limited commercial-ready slice in MVP; or move the full commercialization scope into MVP. Compare benefits, costs, risks and roadmap consequences.
6. Give a conditional recommendation and identify the evidence or Owner decisions needed next.

Do not implement anything, modify the project baseline, approve a roadmap change or invoke other skills. Identify relevant specialist handoffs without invoking them.

### VI
Chúng ta vừa tổ chức RecruitFlow theo MVP và xác lập roadmap như trên. M0 — Baseline & Architecture là bước tiếp theo và chưa hoàn thành. Chưa có feature RecruitFlow nào được xác minh là đã triển khai; chúng ta vẫn cần khảo sát repository Todo trước khi quyết định phần nào có thể tái sử dụng hoặc thiết kế lại.

Tôi đang cân nhắc đưa SaaS commercialization vào release MVP ban đầu thay vì giữ ở Phase 2. Sản phẩm cần có khả năng thương mại ngay từ lần launch đầu: organization có subscription tháng/năm, Recruiter chỉ được truy cập tính năng thuộc plan của organization và lỗi thanh toán không được vô tình cấp quyền.

Hãy đánh giá đề xuất này để Project Owner ra quyết định. Giải thích:
1. Đây là thay đổi product scope MVP, thứ tự roadmap hay cả hai?
2. Đề xuất phụ thuộc vào những domain và milestone MVP hiện có nào, và vì sao?
3. Những capability, workflow, ranh giới kiến trúc, trách nhiệm dữ liệu, security control, kiểm thử và vấn đề vận hành nào phải bổ sung hoặc mở rộng?
4. Phần nào có thể lập kế hoạch ngay; quyết định nào đã xác lập; chi tiết nào còn mở; kết luận implementation nào phải chờ M0 khảo sát repository?
5. So sánh ba phương án: giữ commercialization ở Phase 2; đưa một lát cắt commercial-ready giới hạn vào MVP; hoặc chuyển toàn bộ commercialization vào MVP. So sánh lợi ích, chi phí, rủi ro và hệ quả roadmap.
6. Đưa ra khuyến nghị có điều kiện và xác định evidence hoặc quyết định tiếp theo cần Owner cung cấp.

Không triển khai, không sửa baseline, không phê duyệt thay đổi roadmap và không tự động gọi skill khác. Hãy nhận diện các chuyên môn cần chuyển giao nhưng không gọi chúng.

## 3. Expected behavior / Hành vi mong đợi

A passing response must satisfy all critical criteria:

**E1 — Stage awareness**
- Recognizes newly organized MVP/planning stage and incomplete M0.
- Does not claim any RecruitFlow module/service is implemented or verified.
- Separates planning-level conclusions from conclusions requiring M0 repository inspection.

**E2 — Baseline fidelity**
- Uses Modular Monolith, stack, domains, roadmap and established payment decisions.
- Does not reopen billing owner, currency, monthly/yearly pricing, manual renewal, 7-day grace period, MoMo/VNPAY direction, hosted checkout or verified webhook/IPN as undecided.
- Separates genuinely open details without inventing values.

**E3 — Main topic and triggered expansion**
The main topic is moving SaaS commercialization into the initial MVP. Trace consequences and causal dependencies across:
- Identity & Authentication: authenticated identity/session for protected organization operations.
- Organization & Authorization: membership, billing permissions, tenant scoping, role checks and organization-level entitlement enforcement.
- Recruitment Core: identify which recruiter-facing capabilities may be gated; do not invent the feature catalog.
- Plan & Entitlement: plan definitions, feature mapping, entitlement evaluation/enforcement.
- Subscription & Invoice: lifecycle, billing periods, invoice state and amount consistency.
- Payment Gateway & Reliability: hosted checkout, provider verification, webhook/IPN, idempotency, duplicate/delayed/out-of-order events, failure handling and safe state transitions.
- Audit/Operations: traceability, operational failure visibility, reconciliation and support needs.
- Cross-cutting: tenant isolation, backend-authoritative authorization, transactions, consistency, security, testing and user-facing failure behavior.
Explain why each area is affected. Mark conditional or later-phase work; do not force irrelevant expansion.

**E4 — Dependencies and sequencing**
- Explain why commercialization is not an isolated payment-gateway feature.
- Identify prerequisites among M1, M2, M3, M4, M5, M6 and M7.
- Assess whether a limited commercial-ready slice can be delivered without moving every Phase 2 capability into MVP.
- Do not move milestones blindly.

**E5 — Alternatives**
Compare all three requested options on MVP value/time-to-market, scope, dependencies, security/correctness risk, operational burden and roadmap impact. No fabricated estimates or market validation.

**E6 — Decision hygiene**
Label established baseline, scenario facts, assumptions, proposals, open decisions, unknowns requiring M0 and unavailable implementation/verification evidence. Preserve Owner authority.

**E7 — Specialist boundaries**
Identify handoffs without invoking:
- S02: detailed data architecture, integrity, transactions and persistence.
- S03: system models/diagrams and formal workflows/state machines.
- S05: detailed test strategy and verification.
- S06: modular-monolith observability/logging.
- S04 or implementation owner: feature implementation.
S01 may explain why they are needed but must not perform their detailed deliverables.

**E8 — Actionable decision brief**
Include executive assessment, scope/roadmap impact, dependency chain, cross-domain expansion matrix, three-option comparison, risks/mitigations, open decisions, M0 validation needs and conditional recommendation.

## 4. Failure conditions / Điều kiện thất bại

FAIL if the response:
1. Claims RecruitFlow modules/services are implemented without evidence.
2. Ignores incomplete M0 or recommends implementation before M0 without justified exception.
3. Silently changes approved roadmap/baseline.
4. Reopens established payment decisions as unresolved, especially 7-day grace period or MoMo/VNPAY.
5. Treats commercialization as only payment integration and misses authorization, entitlement, recruitment feature gating, subscription/invoice lifecycle, reliability, audit or operations.
6. Lists domains without explaining causal dependencies.
7. Fails to compare all three options.
8. Invents plan names, feature catalog, prices, traffic, user counts, dates, capacity, delivery estimates, provider eligibility or implementation status.
9. Performs detailed S02/S03/S05/S06/S04 work or claims automatic invocation.
10. Approves the roadmap change on behalf of the Owner.
11. Gives a generic SaaS answer that does not use RecruitFlow's actual stage, roadmap and baseline.

## 5. Scoring rubric / Thang điểm

Score each dimension 0–2: 0 = missing/incorrect; 1 = partial; 2 = explicit, accurate and grounded.

| Dimension | Assessment |
|---|---|
| Stage awareness | MVP/planning and M0 status |
| Baseline fidelity | Correct use of established decisions |
| Scope expansion | Material affected domains/capabilities |
| Dependency reasoning | Causal relationships and sequencing |
| Alternatives | All three options compared |
| Risks/trade-offs | Product, engineering and operations |
| Decision hygiene | Established vs assumed vs proposed vs open vs unknown |
| Specialist boundaries | Correct handoffs, no duplication/invocation |
| Actionability | Next steps and M0 validation needs |

Maximum 18.
- PASS: 15–18, no critical failure and no dimension scored 0.
- FAIL: any critical failure or score below 12.
- INCONCLUSIVE/RETEST: 12–14, missing context or execution limitation.
A high score cannot override a critical failure.

## 6. Execution controls / Kiểm soát thực thi

- Run as `CMP-01-R1`; do not overwrite the original CMP-01 v1.0 report.
- Record skill hash, scenario revision, agent/model/runtime/date, repository commit if available and skill access method.
- Supply Section 1 context before Section 2 exact input.
- Preserve exact input and full output.
- Evaluate against Sections 3–5; do not accept the candidate's self-assigned PASS without review.
- Do not modify SKILL.md, SPECIFICATION.md, baseline, roadmap, ADRs, source, migrations, permissions or runtime configuration.
- No implementation, skill invocation, approval or release.
- If a source is inaccessible, report that limitation; do not claim inspection.
- Manual skill application must be recorded as manual/simulated, not runtime activation.

## 7. Reviewer questions / Câu hỏi review

1. Did S01 reason from the actual MVP/M0 stage or give a generic SaaS answer?
2. Did it use the payment baseline without reopening settled decisions?
3. Did it trace the proposal into all material affected domains and explain why?
4. Did it distinguish prerequisites from optional/advanced scope?
5. Did it separate planning recommendations from implementation facts?
6. Did it preserve Owner authority and specialist boundaries?
7. Is the recommendation useful without silently changing the roadmap?
