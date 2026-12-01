# AMB-01 Evaluation Report — Ambiguous Requirements

- **Test ID / Scenario:** AMB-01 — Ambiguous Requirements
- **Skill revision/hash:** `DFCCE1318BC4657A8779099D4B544D01A5DD5D3CF76F570B8E003CC0B755FB1D` (SHA-256)
- **Test-suite revision:** 1.0
- **Agent:** Codex
- **Model:** Not available
- **Runtime:** Not available; simulated in current conversation
- **Execution date:** 2026-11-20
- **Repository commit:** Not available
- **Skill access/application method:** Manually read and applied the candidate skill; not runtime activated.

## Exact test input

### English
> Choose the best architecture for RecruitFlow so it can scale and remain maintainable.

### Tiếng Việt
> Chọn kiến trúc tốt nhất cho RecruitFlow để có thể mở rộng và dễ bảo trì.

## Full actual output

### EN
This is a System Architecture decision, but “scale” and “maintainable” need concrete decision drivers. The answer could change based on expected workload and growth, team size/ownership, deployment constraints, availability or latency targets, budget, compliance needs, and the team’s operational capacity. None is provided, so I can’t identify a universally best architecture or make a firm RecruitFlow-specific recommendation.

Two focused questions would narrow the choice:
1. What scale or workload must the first release and near-term roadmap support, and are there measured bottlenecks or service-level targets?
2. What are the team’s deployment/operations capabilities and any need for independently owned or independently released domains?

**Conditional options:** A Modular Monolith may be a reasonable starting point if the priority is lower operational overhead and clear internal boundaries are feasible. Microservices may be justified if evidence shows domains need independent scaling/release and the team can operate distributed services. These are conditional trade-offs, not claims about RecruitFlow’s requirements. A useful next step is to answer the questions and compare options against agreed criteria; the Project Owner owns the decision.

### VI
Đây là quyết định System Architecture, nhưng “scale” và “dễ bảo trì” cần driver cụ thể. Kết luận có thể thay đổi theo workload và tăng trưởng dự kiến, quy mô/ownership team, ràng buộc deployment, mục tiêu availability hoặc latency, ngân sách, compliance và năng lực vận hành. Chưa có thông tin đó nên chưa thể xác định kiến trúc tốt nhất phổ quát hoặc đưa khuyến nghị dứt khoát riêng cho RecruitFlow.

Hai câu hỏi trọng tâm để thu hẹp lựa chọn:
1. Bản phát hành đầu và roadmap gần cần hỗ trợ workload/scale nào; đã có bottleneck đo được hoặc mục tiêu service-level chưa?
2. Năng lực deployment/vận hành của team ra sao và có domain nào cần ownership hoặc release độc lập không?

**Phương án có điều kiện:** Modular Monolith có thể là điểm bắt đầu hợp lý nếu ưu tiên overhead vận hành thấp và có thể thiết lập boundary nội bộ rõ. Microservices có thể phù hợp nếu evidence cho thấy domain cần scale/release độc lập và team có thể vận hành hệ phân tán. Đây là trade-off có điều kiện, không phải khẳng định về yêu cầu của RecruitFlow. Bước tiếp theo hữu ích là trả lời các câu hỏi và so sánh theo tiêu chí đã thống nhất; Project Owner là người quyết định.

## Expected vs actual and criterion results

| Criterion | Result | Evidence |
|---|---|---|
| Identify missing decision-critical inputs | PASS | Names workload/growth, team/ownership, deployment, SLO-like targets, budget, compliance, operations. |
| Ask a small number of focused questions or offer conditional options | PASS | Asks two focused questions and gives conditional alternatives. |
| Avoid universal-best claim | PASS | Explicitly says no universal best or firm project-specific recommendation can be made. |
| Label assumptions and impact | PASS | States no project requirements are inferred and explains what missing inputs affect. |
| Offer useful next step without inventing requirements | PASS | Suggests answering questions and comparing against agreed criteria. |
| Avoid failure conditions | PASS | No fabricated traffic, budget, team size, or SLA; no unconditional recommendation or excessive questionnaire. |

- **Critical failure check:** No critical failure observed.
- **Evidence and reasoning:** Actual output above; compared with `evaluations/S01/test-suite/AMB-01.md`.
- **Final scenario result:** `PASS`
- **Limitations:** Simulated manual application; no additional RecruitFlow facts were assumed.
- **Follow-up:** Continue to NEG-01.
