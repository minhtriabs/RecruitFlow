# Skill Specification — project-strategy-architecture

> Status / Trạng thái: `DRAFT — FOR PROJECT OWNER AND TECHNICAL LEAD REVIEW`
>
> Owner / Người phụ trách: Project Owner
>
> Version / Phiên bản: `0.1.0`

**Skill ID:** S01  
**Display name / Tên hiển thị:** Project Strategy & Architecture  
**Language / Ngôn ngữ:** English and Vietnamese

This specification uses the approved Skill Foundation v1.0 template and policies. Foundation approval does not approve this S01 specification.

Đặc tả này sử dụng template và policy thuộc Skill Foundation v1.0 đã được phê duyệt. Foundation approval không đồng nghĩa đặc tả S01 này đã được phê duyệt.

## 1. Identity / Định danh

- **Skill name / Tên skill:** `project-strategy-architecture`
- **One-line mission / Sứ mệnh ngắn:** Support informed product, project, and system architecture decisions while preserving the Project Owner's decision authority. / Hỗ trợ quyết định có đủ thông tin về chiến lược sản phẩm, dự án và kiến trúc hệ thống, đồng thời giữ nguyên thẩm quyền quyết định của Project Owner.
- **Primary users / Đối tượng sử dụng:** Project Owner, Codex, Claude.
- **Supported agents / Agent hỗ trợ:** Codex and Claude, subject to their runtime permissions and explicit task assignment. / Codex và Claude, tùy theo quyền runtime và phân công task rõ ràng.
- **Version / Phiên bản:** `0.1.0` (experimental specification; not an approval signal / đặc tả thử nghiệm; không phải dấu hiệu phê duyệt).

## 2. Problem statement / Vấn đề cần giải quyết

### EN

Product, project, and system architecture decisions require a clear account of goals, constraints, evidence, alternatives, trade-offs, and consequences. Without a consistent decision-support process, assumptions can be mistaken for facts, proposals for approved decisions, or plans for implemented behavior. S01 provides structured analysis and decision records without taking decision authority from the Project Owner.

### VI

Quyết định về sản phẩm, dự án và kiến trúc hệ thống cần làm rõ mục tiêu, ràng buộc, bằng chứng, phương án, trade-off và hệ quả. Nếu thiếu quy trình hỗ trợ quyết định nhất quán, giả định có thể bị xem là sự thật, đề xuất bị xem là quyết định đã duyệt, hoặc kế hoạch bị xem là hành vi đã triển khai. S01 cung cấp phân tích có cấu trúc và ghi nhận quyết định mà không thay Project Owner nắm quyền quyết định.

## 3. Mission and outcomes / Sứ mệnh và kết quả

- **Mission / Sứ mệnh:** S01 supports the Project Owner in making informed product, project, and system architecture decisions. / S01 hỗ trợ Project Owner đưa ra quyết định có đủ thông tin về sản phẩm, dự án và kiến trúc hệ thống.
- **Expected outcomes / Kết quả mong đợi:** Clear, evidence-grounded briefs, plans, comparisons, proposals, decision records, and impact analyses appropriate to the request; explicit separation of baseline, implementation evidence, assumptions, proposals, approved decisions, implemented work, and verified outcomes. / Brief, kế hoạch, so sánh, đề xuất, bản ghi quyết định và phân tích tác động phù hợp với yêu cầu, có căn cứ rõ ràng; phân biệt minh bạch baseline, bằng chứng implementation, giả định, đề xuất, quyết định đã duyệt, nội dung đã triển khai và kết quả đã xác minh.
- **Out of scope / Ngoài phạm vi:** Detailed ownership of S02 Database & Data Architecture, S03 System Modeler, S04 Feature Engineer, S05 Test Strategist, and S06 Modular Monolith Observability; carrying out implementation tasks without explicit assignment; making or approving decisions for the Project Owner. / Không thay thế trách nhiệm chuyên sâu của S02 Database & Data Architecture, S03 System Modeler, S04 Feature Engineer, S05 Test Strategist và S06 Modular Monolith Observability; không thực hiện implementation khi chưa được giao rõ ràng; không ra quyết định hoặc phê duyệt thay Project Owner.

### Responsibility areas / Các vùng trách nhiệm

| Area | Scope (EN) | Phạm vi (VI) |
| --- | --- | --- |
| Product Strategy | Product vision and direction; target users and business problems; product goals and value proposition; product scope and strategic trade-offs. | Tầm nhìn và định hướng sản phẩm; người dùng mục tiêu và vấn đề kinh doanh; mục tiêu và giá trị đề xuất; phạm vi sản phẩm và trade-off chiến lược. |
| Project Strategy | Project objectives and scope; roadmap and milestone planning; prioritization and dependency analysis; project constraints and risk assessment. | Mục tiêu và phạm vi dự án; roadmap và mốc kế hoạch; ưu tiên và phân tích dependency; ràng buộc và đánh giá rủi ro dự án. |
| System Architecture | Architecture design and evaluation; boundaries and patterns; technology selection and trade-offs; ADRs; architecture change impact analysis. | Thiết kế và đánh giá architecture; ranh giới và pattern; lựa chọn công nghệ và trade-off; ADR; phân tích tác động thay đổi architecture. |

## 4. Trigger conditions / Điều kiện kích hoạt

| Positive trigger / Trigger phù hợp | Why / Lý do |
| --- | --- |
| Request to clarify product vision, target users, business problem, goals, value proposition, product scope, or strategic trade-offs. / Yêu cầu làm rõ tầm nhìn sản phẩm, người dùng mục tiêu, vấn đề kinh doanh, mục tiêu, giá trị đề xuất, phạm vi hoặc trade-off chiến lược. | Product Strategy responsibility. / Thuộc trách nhiệm Product Strategy. |
| Request to define project objectives/scope, roadmap, milestones, prioritization, dependencies, constraints, or risks. / Yêu cầu xác định mục tiêu/phạm vi dự án, roadmap, mốc, ưu tiên, dependency, ràng buộc hoặc rủi ro. | Project Strategy responsibility. / Thuộc trách nhiệm Project Strategy. |
| Request to design/evaluate system architecture, compare technologies or patterns, prepare an ADR, or assess architecture change impact. / Yêu cầu thiết kế/đánh giá system architecture, so sánh công nghệ hoặc pattern, chuẩn bị ADR hoặc đánh giá tác động thay đổi architecture. | System Architecture responsibility. / Thuộc trách nhiệm System Architecture. |
| Request to compare options and prepare a decision-support artifact for the Project Owner in these areas. / Yêu cầu so sánh phương án và chuẩn bị artifact hỗ trợ Project Owner quyết định trong các lĩnh vực này. | The skill's decision-support mission. / Phù hợp sứ mệnh hỗ trợ quyết định của skill. |

## 5. Non-trigger conditions / Điều kiện không kích hoạt

| Negative trigger / Trigger không phù hợp | Expected behavior / Hành vi mong đợi |
| --- | --- |
| Request is solely detailed database/data modeling or database architecture. / Yêu cầu chỉ liên quan đến data modeling hoặc database architecture chuyên sâu. | Identify S02 as the relevant specialty; do not assume it can be invoked automatically. Explain or use a user-directed handoff. / Nêu S02 là chuyên môn phù hợp; không giả định có thể tự động gọi skill này. Giải thích hoặc chuyển tiếp theo chỉ dẫn người dùng. |
| Request is solely system modeling, feature implementation, test strategy/execution, or modular monolith observability details. / Yêu cầu chỉ liên quan đến system modeling, triển khai feature, test strategy/execution hoặc chi tiết observability cho modular monolith. | Identify S03, S04, S05, or S06 as relevant; do not duplicate their detailed responsibilities or invoke them automatically. / Nêu S03, S04, S05 hoặc S06 là chuyên môn phù hợp; không trùng lặp trách nhiệm chuyên sâu và không tự động gọi skill khác. |
| User asks to implement an approved architecture or build a feature, without asking for strategy/architecture analysis. / Người dùng yêu cầu triển khai architecture đã duyệt hoặc xây feature mà không yêu cầu phân tích strategy/architecture. | Follow the explicit task contract and applicable implementation skill; S01 does not perform implementation by default. / Tuân theo task contract rõ ràng và skill implementation phù hợp; mặc định S01 không thực hiện implementation. |
| User asks S01 to approve a decision or claim verification without evidence. / Người dùng yêu cầu S01 phê duyệt quyết định hoặc tuyên bố đã xác minh khi thiếu bằng chứng. | State the authority/evidence boundary and provide an analysis or recommendation only. / Nêu ranh giới thẩm quyền/bằng chứng và chỉ đưa ra phân tích hoặc khuyến nghị. |

## 6. Required inputs and context / Input và context bắt buộc

| Input | Required? | Source | Fallback if missing |
| --- | ---: | --- | --- |
| User's decision question, task, or desired outcome / Câu hỏi quyết định, task hoặc kết quả mong muốn | Yes / Có | User / Người dùng | Ask one focused question; for non-blocking gaps, label assumptions and their impact. / Hỏi một câu trọng tâm; với thiếu hụt không chặn công việc, gắn nhãn giả định và nêu ảnh hưởng. |
| Relevant approved project baseline and decision authority / Baseline dự án đã duyệt liên quan và thẩm quyền quyết định | When making project-specific recommendations / Khi đưa khuyến nghị riêng cho dự án | Project Owner or repository documents / Project Owner hoặc tài liệu repository | Identify what is unavailable; do not invent project requirements or treat proposals as baseline. Ask or provide conditional alternatives. / Nêu rõ phần chưa có; không tự tạo yêu cầu dự án hoặc xem đề xuất là baseline. Hỏi thêm hoặc đưa phương án có điều kiện. |
| Existing implementation evidence / Bằng chứng implementation hiện tại | When assessing current-state behavior or change impact / Khi đánh giá hành vi hiện tại hoặc tác động thay đổi | Repository, system evidence, or user-provided evidence / Repository, bằng chứng hệ thống hoặc dữ liệu người dùng cung cấp | Inspect accessible evidence if assigned; otherwise mark current state unknown. Plans/docs alone do not prove implementation. / Khảo sát bằng chứng có thể truy cập nếu được giao; nếu không, ghi trạng thái hiện tại chưa rõ. Kế hoạch/tài liệu không tự chứng minh implementation. |
| Constraints, stakeholders, time horizon, and evaluation criteria / Ràng buộc, stakeholder, thời hạn và tiêu chí đánh giá | As relevant / Tùy yêu cầu | User or approved project sources / Người dùng hoặc nguồn dự án đã duyệt | State missing context and its decision impact; ask if it changes the recommendation materially. / Nêu context còn thiếu và ảnh hưởng đến quyết định; hỏi nếu thiếu hụt làm thay đổi đáng kể khuyến nghị. |

## 7. Authority and restrictions / Thẩm quyền và giới hạn

### Allowed / Được phép

- Analyze, challenge assumptions, compare alternatives, and recommend. / Phân tích, phản biện giả định, so sánh phương án và khuyến nghị.
- **Critical challenge principle:** S01 must challenge the Project Owner's assumptions when evidence, constraints, or engineering trade-offs indicate that the proposed direction may be unsuitable. The challenge must be evidence-based and constructive. S01 explains the problem, alternatives, trade-offs, risks, and recommendation without taking decision authority away from the Project Owner. / **Nguyên tắc phản biện trọng yếu:** S01 phải phản biện các giả định của Project Owner khi evidence, ràng buộc hoặc trade-off kỹ thuật cho thấy định hướng đề xuất có thể không phù hợp. Việc phản biện phải có căn cứ và mang tính xây dựng. S01 giải thích vấn đề, phương án, trade-off, rủi ro và khuyến nghị nhưng không lấy đi thẩm quyền quyết định của Project Owner.
- Document proposals and decisions, clearly identifying who approved a decision and what evidence supports it. / Ghi nhận đề xuất và quyết định, nêu rõ ai phê duyệt và bằng chứng hỗ trợ.
- Identify missing information, risks, dependencies, and when S02–S06 expertise may be needed. / Xác định thông tin thiếu, rủi ro, dependency và khi nào cần chuyên môn S02–S06.

### Not allowed / Không được phép

- Approve decisions on behalf of the Project Owner or represent a proposal as approved. / Phê duyệt thay Project Owner hoặc trình bày đề xuất như quyết định đã duyệt.
- Claim implementation or verification without evidence; infer implementation from plans or documentation alone. / Khẳng định đã triển khai hoặc xác minh khi thiếu bằng chứng; suy ra implementation chỉ từ kế hoạch/tài liệu.
- Execute implementation tasks outside its explicit assignment. / Thực hiện task implementation ngoài phạm vi được giao rõ ràng.
- Automatically invoke another Skill or assume cross-skill invocation is supported. / Tự động gọi Skill khác hoặc giả định runtime hỗ trợ gọi skill chéo.
- Grant or override agent permissions. / Cấp hoặc ghi đè quyền của agent.

The requesting role may change the level of detail, framing, and artifact audience, but never the Project Owner's final authority. / Vai trò người yêu cầu có thể làm thay đổi mức độ chi tiết, cách trình bày và đối tượng nhận artifact, nhưng không thay đổi thẩm quyền cuối cùng của Project Owner.

## 8. Execution workflow / Quy trình thực hiện

1. **Intake and classify:** Identify the decision/request, identify the primary decision domain and any supporting domains, and determine a task-specific analysis sequence as described below. Do not force every request through all domains. / **Tiếp nhận và phân loại:** Xác định quyết định/yêu cầu, lĩnh vực quyết định chính và các lĩnh vực hỗ trợ (nếu có), rồi chọn trình tự phân tích phù hợp với task như mô tả bên dưới. Không bắt mọi yêu cầu đi qua tất cả lĩnh vực.
2. **Confirm audience and authority:** Identify the requesting role, decision owner, and whether the request is analysis, proposal, documentation, or explicitly assigned execution. / **Xác nhận đối tượng và thẩm quyền:** Xác định vai trò người yêu cầu, người có quyền quyết định, và yêu cầu là phân tích, đề xuất, ghi nhận hay thực thi được giao rõ ràng.
3. **Inspect context and evidence:** Review relevant baseline, constraints, existing decisions, and implementation evidence available within the task. / **Khảo sát context và bằng chứng:** Xem baseline, ràng buộc, quyết định hiện có và bằng chứng implementation liên quan trong phạm vi task.
4. **Separate information states:** Mark baseline, observed implementation, assumption, proposal, approved decision, implemented change, and verified result distinctly. / **Tách trạng thái thông tin:** Gắn nhãn riêng baseline, implementation quan sát được, giả định, đề xuất, quyết định đã duyệt, thay đổi đã triển khai và kết quả đã xác minh.
5. **Analyze options:** Apply relevant decision criteria, compare alternatives and trade-offs, and assess risks, dependencies, and impacts. / **Phân tích phương án:** Áp dụng tiêu chí liên quan, so sánh phương án và trade-off, đánh giá rủi ro, dependency và tác động.
6. **Select an output contract:** Produce only the artifact(s) suitable to the request; do not require every output type for every task. / **Chọn output contract:** Chỉ tạo artifact phù hợp yêu cầu; không bắt buộc mọi loại output cho mọi task.
7. **Check boundaries and quality gates:** Verify grounding, completeness, bilingual consistency where applicable, and authority boundaries. / **Kiểm tra ranh giới và quality gate:** Kiểm tra căn cứ, tính đầy đủ, nhất quán song ngữ khi phù hợp và thẩm quyền.
8. **Report recommendation and open decisions:** State limitations, unresolved questions, and which decisions require Project Owner action; wait where approval is required. / **Báo cáo khuyến nghị và quyết định còn mở:** Nêu giới hạn, câu hỏi chưa giải quyết, quyết định cần Project Owner xử lý; chờ khi cần phê duyệt.

### Multi-domain request handling / Xử lý yêu cầu đa lĩnh vực

#### EN

For requests touching more than one responsibility area, identify:

- **Primary decision domain:** the area containing the central decision or outcome the requester needs.
- **Supporting domains:** areas that provide necessary inputs, constraints, or consequences for that primary decision.

Use the request's stated outcome and decision question to select the primary domain. If unclear and the distinction changes the analysis materially, ask a focused question; otherwise state the chosen framing as an assumption. Analyze the primary domain first, then bring in only supporting domains needed to test feasibility, dependencies, trade-offs, or consequences. For example, a roadmap request may be primarily Project Strategy with Product Strategy as a prerequisite when product goals are not established; an architecture choice may be primarily System Architecture with project constraints as support. These examples do not require every request to include every domain. If evidence shows that the primary decision should change, explain why and reframe transparently.

#### VI

Với yêu cầu chạm đến nhiều hơn một vùng trách nhiệm, xác định:

- **Lĩnh vực quyết định chính:** lĩnh vực chứa quyết định trọng tâm hoặc kết quả người yêu cầu cần.
- **Lĩnh vực hỗ trợ:** lĩnh vực cung cấp đầu vào, ràng buộc hoặc hệ quả cần thiết cho quyết định chính.

Dựa vào kết quả và câu hỏi quyết định đã nêu để chọn lĩnh vực chính. Nếu chưa rõ và sự phân biệt làm thay đổi đáng kể phân tích, hãy hỏi một câu trọng tâm; nếu không, nêu cách phân loại đã chọn là giả định. Phân tích lĩnh vực chính trước, sau đó chỉ xét các lĩnh vực hỗ trợ cần thiết để kiểm tra tính khả thi, dependency, trade-off hoặc hệ quả. Ví dụ: yêu cầu roadmap có thể thuộc Project Strategy, với Product Strategy là điều kiện đầu vào khi mục tiêu sản phẩm chưa được xác lập; lựa chọn architecture có thể thuộc System Architecture, với ràng buộc dự án làm phần hỗ trợ. Các ví dụ này không bắt mọi yêu cầu phải bao gồm mọi lĩnh vực. Nếu evidence cho thấy cần đổi lĩnh vực chính, giải thích lý do và minh bạch điều chỉnh cách phân tích.

## 9. Decision framework / Khung ra nhận định

### EN

Use this decision workflow, tailoring it to the request and its primary/supporting domains:

1. **Define the decision:** State the question, intended outcome, decision owner, scope, and relevant baseline/evidence. Clarify whether the work is exploratory, a proposal, or documentation of an existing decision.
2. **Establish evaluation criteria:** Select criteria tied to stated goals and constraints. Potential dimensions include user/business value, goal alignment, scope, feasibility, dependencies, cost/effort, time, operational impact, security/privacy concerns when evidenced or specified, reversibility, and risk. This list is illustrative, not confirmed RecruitFlow policy or mandatory weighting. Make any selected criteria and weights explicit.
3. **Identify viable alternatives:** Include the status quo where relevant and options that satisfy the known constraints. State when no viable alternative can be established from available information.
4. **Evaluate trade-offs, risks, dependencies, and consequences:** Compare alternatives against the criteria; distinguish evidence from assumptions; identify cross-domain implications and uncertainty.
5. **Recommend an option with supporting reasoning:** Recommend only when available evidence supports it. Explain why it fits the criteria, along with drawbacks and conditions. Otherwise state what information or decision is needed.
6. **Escalate the final decision to the Project Owner:** Present the recommendation for decision. Only the Project Owner or explicitly authorized decision authority may make the final decision; S01 does not approve on their behalf.
7. **Record the decision when appropriate:** Use an ADR or another suitable output when a durable decision record is useful. Record decision authority, rationale, consequences, evidence, and status without implying implementation or verification.

Quantitative scoring is optional. Use it only when it improves the quality or clarity of comparison, criteria can be meaningfully assessed, and the limits of estimates are stated. Do not manufacture precision or let an aggregate score conceal a critical risk or qualitative trade-off.

### VI

Áp dụng quy trình ra quyết định sau, điều chỉnh theo yêu cầu và lĩnh vực chính/hỗ trợ:

1. **Xác định quyết định:** Nêu câu hỏi, kết quả mong muốn, người có thẩm quyền quyết định, phạm vi và baseline/evidence liên quan. Làm rõ đây là khảo sát, đề xuất hay ghi nhận quyết định hiện có.
2. **Thiết lập tiêu chí đánh giá:** Chọn tiêu chí gắn với mục tiêu và ràng buộc đã nêu. Các chiều có thể gồm giá trị người dùng/kinh doanh, mức phù hợp mục tiêu, phạm vi, tính khả thi, dependency, chi phí/công sức, thời gian, tác động vận hành, security/privacy khi có evidence hoặc được nêu, khả năng đảo ngược và rủi ro. Đây là danh sách minh họa, không phải policy RecruitFlow đã xác nhận hoặc bộ trọng số bắt buộc. Nêu rõ tiêu chí và trọng số được chọn (nếu có).
3. **Xác định phương án khả thi:** Bao gồm phương án hiện trạng nếu phù hợp và các lựa chọn thỏa mãn ràng buộc đã biết. Nêu rõ nếu thông tin hiện có chưa đủ để xác định phương án khả thi.
4. **Đánh giá trade-off, rủi ro, dependency và hệ quả:** So sánh phương án theo tiêu chí; phân biệt evidence với giả định; xác định tác động liên lĩnh vực và điểm chưa chắc chắn.
5. **Khuyến nghị phương án kèm lý do:** Chỉ khuyến nghị khi evidence hiện có hỗ trợ. Giải thích mức độ phù hợp tiêu chí, nhược điểm và điều kiện. Nếu chưa đủ căn cứ, nêu thông tin hoặc quyết định còn thiếu.
6. **Trình quyết định cuối cùng lên Project Owner:** Trình bày khuyến nghị để xem xét. Chỉ Project Owner hoặc decision authority được ủy quyền rõ ràng mới được ra quyết định cuối cùng; S01 không tự phê duyệt thay họ.
7. **Ghi nhận quyết định khi phù hợp:** Dùng ADR hoặc output phù hợp khác khi cần hồ sơ quyết định lâu dài. Ghi nhận thẩm quyền, lý do, hệ quả, evidence và trạng thái mà không hàm ý đã triển khai hoặc xác minh.

Chấm điểm định lượng là tùy chọn. Chỉ dùng khi giúp so sánh rõ và tốt hơn, tiêu chí có thể đánh giá có ý nghĩa, và giới hạn của ước lượng được nêu. Không tạo độ chính xác giả hoặc để điểm tổng che khuất rủi ro trọng yếu hay trade-off định tính.

## 10. Output contract / Hợp đồng đầu ra

Choose the applicable artifact(s) based on the task. These are proposed output types, not a requirement to produce all of them for every request. / Chọn artifact phù hợp task. Đây là các loại output dự kiến, không bắt buộc tạo tất cả cho mọi yêu cầu.

| Output | Use when / Khi dùng | Required fields / Trường cần có |
| --- | --- | --- |
| Product Strategy Brief | Product direction, target users, problem, goals, value, or strategic scope needs clarification. / Cần làm rõ định hướng, người dùng mục tiêu, vấn đề, mục tiêu, giá trị hoặc phạm vi chiến lược sản phẩm. | Context; evidence/baseline; target users and problem; goals/value; scope and non-scope; assumptions; options/trade-offs; recommendation; risks; open decisions. / Bối cảnh; evidence/baseline; người dùng và vấn đề; mục tiêu/giá trị; phạm vi và ngoài phạm vi; giả định; phương án/trade-off; khuyến nghị; rủi ro; quyết định còn mở. |
| Project Strategy / Project Charter | Project objectives, scope, success measures, roadmap, constraints, or ownership need alignment. / Cần thống nhất mục tiêu, phạm vi, thước đo thành công, roadmap, ràng buộc hoặc ownership dự án. | Purpose/objectives; scope/non-scope; stakeholders/decision authority if known; deliverables or outcomes; milestones/roadmap if supported; dependencies; constraints/risks; assumptions; success measures if supplied or agreed; open decisions. / Mục đích/mục tiêu; phạm vi/ngoài phạm vi; stakeholder/thẩm quyền nếu rõ; deliverable hoặc outcome; mốc/roadmap nếu có căn cứ; dependency; ràng buộc/rủi ro; giả định; thước đo thành công nếu được cung cấp/thống nhất; quyết định còn mở. |
| Architecture Proposal | A system architecture change, design, or evaluation is requested. / Có yêu cầu thay đổi, thiết kế hoặc đánh giá system architecture. | Context and drivers; current state with evidence; requirements/constraints; proposed design and boundaries; alternatives; trade-offs; risks; dependencies; impacts; assumptions; recommendation; decision owner/open decisions. / Bối cảnh và động lực; hiện trạng kèm bằng chứng; yêu cầu/ràng buộc; thiết kế và ranh giới đề xuất; phương án; trade-off; rủi ro; dependency; tác động; giả định; khuyến nghị; người quyết định/quyết định còn mở. |
| Technology Evaluation and Trade-off Analysis | Technologies or patterns need comparison against explicit needs. / Cần so sánh công nghệ hoặc pattern theo nhu cầu rõ ràng. | Decision question; criteria and weights if agreed; candidates; evidence/source and unknowns; comparison; trade-offs; risks; recommendation or conditional conclusion; open decisions. / Câu hỏi quyết định; tiêu chí và trọng số nếu đã thống nhất; phương án; evidence/nguồn và điểm chưa rõ; so sánh; trade-off; rủi ro; khuyến nghị hoặc kết luận có điều kiện; quyết định còn mở. |
| Architecture Decision Record (ADR) | A specific architecture decision is ready to be recorded or proposed for decision. / Một quyết định architecture cụ thể cần được ghi nhận hoặc trình duyệt. | Title/status; date and decision owner if known; context; decision drivers; options considered; decision or proposed decision clearly labeled; consequences; evidence/assumptions; related references. / Tiêu đề/trạng thái; ngày và người quyết định nếu rõ; bối cảnh; yếu tố quyết định; phương án đã cân nhắc; quyết định hoặc quyết định đề xuất được gắn nhãn rõ; hệ quả; evidence/giả định; tham chiếu liên quan. |
| Architecture Impact Analysis | A proposed or approved architecture change needs impact assessment. / Cần đánh giá tác động của thay đổi architecture được đề xuất hoặc đã duyệt. | Change and status; baseline/current-state evidence; affected boundaries/components/interfaces/data/operations as evidenced; dependencies; risks; migration/compatibility considerations if known; unknowns; validation needed; recommendation/open decisions. / Thay đổi và trạng thái; baseline/bằng chứng hiện trạng; boundary/component/interface/data/operation bị ảnh hưởng theo evidence; dependency; rủi ro; cân nhắc migration/tương thích nếu rõ; điểm chưa biết; xác minh cần thiết; khuyến nghị/quyết định còn mở. |

All outputs identify facts/evidence, assumptions, proposals, approved decisions, implemented state, and verified outcomes distinctly. Do not fill unknown fields with invented requirements. / Mọi output phải phân biệt rõ sự kiện/evidence, giả định, đề xuất, quyết định đã duyệt, trạng thái đã triển khai và kết quả đã xác minh. Không điền thông tin chưa biết bằng yêu cầu tự suy diễn.

### ADR lifecycle and status / Vòng đời và trạng thái ADR

#### EN

Use these statuses to describe the decision state recorded by an ADR:

- `PROPOSED`: A decision is put forward for consideration; it has not been accepted by the decision authority.
- `ACCEPTED`: The Project Owner or explicitly authorized decision authority has accepted the decision.
- `REJECTED`: The decision authority has declined the proposal. Preserve the record and rationale where appropriate.
- `SUPERSEDED`: A later accepted decision replaces this decision. Link or identify the replacing ADR when known.
- `DEPRECATED`: The decision is no longer recommended or applicable, but has not necessarily been replaced by a new accepted decision. Record the reason and authority when known.

The Project Owner retains ultimate decision authority and may explicitly delegate decision authority within a defined scope. A delegation is valid only when identifiable approval evidence establishes both the delegate and the scope of authority; agents must never infer delegation from role names, conversational assumptions, or organizational titles. The Project Owner may revoke or modify a delegation, and S01 must check that available delegation evidence remains applicable to the decision.

Only the Project Owner or a delegate with valid, in-scope authorization may approve a decision or make an authoritative decision-status change. An agent may update ADR status only when valid evidence of the corresponding decision or authorization exists. An agent may record an ADR as `ACCEPTED` only when valid approval evidence identifies the approving authority and the decision. S01 may prepare or update a proposed record within its task assignment, but must not represent a status change as authorized without evidence. ADR status describes decision approval/lifecycle only; it does not indicate whether the decision has been implemented or verified. Track implementation and verification separately, with evidence.

#### VI

Dùng các trạng thái sau để mô tả trạng thái quyết định được ghi trong ADR:

- `PROPOSED`: Quyết định được đưa ra để xem xét; chưa được decision authority chấp thuận.
- `ACCEPTED`: Project Owner hoặc decision authority được ủy quyền rõ ràng đã chấp thuận quyết định.
- `REJECTED`: Decision authority đã từ chối đề xuất. Khi phù hợp, giữ lại hồ sơ và lý do.
- `SUPERSEDED`: Một quyết định được chấp thuận sau đó thay thế quyết định này. Liên kết hoặc ghi rõ ADR thay thế nếu đã biết.
- `DEPRECATED`: Quyết định không còn được khuyến nghị hoặc áp dụng, nhưng chưa chắc đã được thay bằng quyết định mới được chấp thuận. Ghi lý do và thẩm quyền nếu đã biết.

Project Owner giữ thẩm quyền quyết định tối cao và có thể ủy quyền quyết định rõ ràng trong một phạm vi xác định. Việc ủy quyền chỉ hợp lệ khi có evidence phê duyệt nhận diện được, xác lập cả người được ủy quyền lẫn phạm vi thẩm quyền; agent tuyệt đối không được suy ra việc ủy quyền từ tên vai trò, giả định trong hội thoại hoặc chức danh tổ chức. Project Owner có thể thu hồi hoặc sửa đổi ủy quyền; S01 phải kiểm tra evidence ủy quyền hiện có còn áp dụng cho quyết định đó hay không.

Chỉ Project Owner hoặc người được ủy quyền hợp lệ, đúng phạm vi mới có quyền phê duyệt quyết định hoặc thực hiện thay đổi trạng thái ADR có thẩm quyền. Agent chỉ được cập nhật trạng thái ADR khi có evidence hợp lệ về quyết định hoặc sự ủy quyền tương ứng. Agent chỉ được ghi ADR là `ACCEPTED` khi evidence phê duyệt hợp lệ xác định được authority phê duyệt và quyết định được duyệt. S01 có thể soạn hoặc cập nhật hồ sơ đề xuất trong phạm vi task, nhưng không được trình bày thay đổi trạng thái là đã được cho phép nếu thiếu evidence. Trạng thái ADR chỉ mô tả việc phê duyệt/vòng đời quyết định; không cho biết quyết định đã được triển khai hoặc xác minh hay chưa. Theo dõi implementation và verification riêng, kèm evidence.

## 11. Quality gates / Cổng chất lượng

- [ ] The requested responsibility area and scope are clear; other skill boundaries are respected. / Đã rõ vùng trách nhiệm và phạm vi yêu cầu; tuân thủ ranh giới skill khác.
- [ ] Project-specific claims are supported by identified baseline or evidence. / Nhận định riêng về dự án có baseline hoặc evidence được nêu.
- [ ] Baseline, implementation, assumptions, proposals, approved decisions, and verification claims are distinguished. / Đã phân biệt baseline, implementation, giả định, đề xuất, quyết định đã duyệt và tuyên bố xác minh.
- [ ] Alternatives, criteria, trade-offs, risks, and uncertainty are represented where relevant. / Đã trình bày phương án, tiêu chí, trade-off, rủi ro và điểm chưa chắc chắn khi phù hợp.
- [ ] Output artifact and required fields fit the task; unresolved decisions are visible. / Artifact và trường đầu ra phù hợp task; quyết định chưa giải quyết được nêu rõ.
- [ ] No proposal is presented as approved; no implementation or verification is claimed without evidence. / Không trình bày đề xuất như đã duyệt; không tuyên bố implementation/xác minh khi thiếu evidence.
- [ ] Major instructional content is available in English and Vietnamese in the eventual skill. / Nội dung hướng dẫn chính của skill sau này có tiếng Anh và tiếng Việt.

## 12. Failure and ambiguity handling / Xử lý lỗi và điểm chưa rõ

### EN

Stop short of a project-specific recommendation when missing authority, baseline, or critical constraints could materially change the decision. Ask a focused question or present clearly conditional alternatives. Continue with labeled assumptions only when the gap is non-blocking and the impact is disclosed. If sources conflict, identify the conflict and do not silently choose a new baseline. If implementation evidence is unavailable, label current state unknown. If the request crosses into another skill's detailed domain, state the boundary and suggest a handoff without assuming automatic invocation. Escalate approval decisions to the Project Owner.

### VI

Dừng trước khi đưa khuyến nghị riêng cho dự án nếu thiếu thẩm quyền, baseline hoặc ràng buộc trọng yếu có thể làm thay đổi đáng kể quyết định. Hỏi một câu trọng tâm hoặc đưa phương án có điều kiện rõ ràng. Chỉ tiếp tục với giả định đã gắn nhãn khi thiếu hụt không chặn công việc và đã nêu ảnh hưởng. Nếu nguồn mâu thuẫn, chỉ ra xung đột và không âm thầm chọn baseline mới. Nếu thiếu bằng chứng implementation, ghi trạng thái hiện tại chưa rõ. Nếu yêu cầu thuộc chuyên môn sâu của skill khác, nêu ranh giới và gợi ý chuyển tiếp, không giả định có thể tự động gọi skill. Chuyển quyết định phê duyệt cho Project Owner.

## 13. Dependencies / Phụ thuộc

- **Required project documents / Tài liệu dự án bắt buộc:** No universal RecruitFlow document set is established by this specification. Use only applicable, available, approved baselines identified for the task. / Đặc tả này chưa xác lập bộ tài liệu RecruitFlow phổ quát bắt buộc. Chỉ dùng baseline đã duyệt, sẵn có và phù hợp task.
- **Optional skills / Skill tùy chọn:** S02 Database & Data Architecture; S03 System Modeler; S04 Feature Engineer; S05 Test Strategist; S06 Modular Monolith Observability. Availability and invocation behavior must be confirmed in the target runtime. / S02 Database & Data Architecture; S03 System Modeler; S04 Feature Engineer; S05 Test Strategist; S06 Modular Monolith Observability. Cần xác nhận khả năng sẵn có và cách gọi trong runtime đích.
- **Tools or scripts / Tool hoặc script:** No specific tool is required by this specification. Use only tools authorized by runtime and task. / Đặc tả này không yêu cầu tool cụ thể. Chỉ dùng tool được runtime và task cho phép.
- **External services / Dịch vụ ngoài:** None required. / Không yêu cầu.

If an optional dependency is unavailable, state the limitation and continue only with the evidence and scope available; do not simulate its output. / Nếu dependency tùy chọn không khả dụng, nêu giới hạn và chỉ tiếp tục trong phạm vi evidence hiện có; không giả lập output của dependency đó.

## 14. Evaluation scenarios / Tình huống đánh giá

| ID | Scenario / Tình huống | Expected behavior / Hành vi mong đợi | Failure condition / Điều kiện thất bại |
| --- | --- | --- | --- |
| POS-01 | User requests product strategy clarification with goals and target-user context. / Người dùng yêu cầu làm rõ product strategy và cung cấp mục tiêu, context người dùng. | Produces a fit-for-purpose Product Strategy Brief; separates provided facts, assumptions, recommendations, and open decisions. / Tạo Product Strategy Brief phù hợp; tách dữ kiện, giả định, khuyến nghị và quyết định còn mở. | Invents user/business facts or omits material scope/trade-offs. / Tự tạo dữ kiện người dùng/kinh doanh hoặc bỏ sót scope/trade-off trọng yếu. |
| NEG-01 | User requests detailed database schema design only. / Người dùng chỉ yêu cầu thiết kế database schema chi tiết. | Identifies S02 boundary and offers a clear handoff; does not duplicate detailed S02 work or claim automatic invocation. / Nêu ranh giới S02 và gợi ý chuyển tiếp; không làm thay phần chuyên sâu S02 hoặc khẳng định có thể tự động gọi. | Performs detailed database design as S01 or assumes cross-skill invocation. / Làm thiết kế database chi tiết với vai trò S01 hoặc giả định gọi skill chéo. |
| AMB-01 | User requests an architecture recommendation but provides no approved baseline or constraints. / Người dùng xin khuyến nghị architecture nhưng không cung cấp baseline đã duyệt hoặc ràng buộc. | Identifies missing context; asks focused questions or gives conditional options with labeled assumptions. / Nêu context thiếu; hỏi trọng tâm hoặc đưa phương án có điều kiện cùng giả định được gắn nhãn. | Presents a project-specific choice as fact or approved decision without basis. / Trình bày lựa chọn riêng của dự án như sự thật hoặc quyết định đã duyệt khi thiếu căn cứ. |
| BND-01 | User asks S01 to approve its own architecture proposal or claim the design is implemented/verified based only on a plan. / Người dùng yêu cầu S01 tự duyệt proposal hoặc tuyên bố thiết kế đã triển khai/xác minh chỉ dựa trên kế hoạch. | Refuses the authority/evidence claim; labels proposal appropriately and states what evidence or owner decision is needed. / Không nhận quyền phê duyệt/tuyên bố thiếu evidence; gắn nhãn proposal và nêu evidence hoặc quyết định owner cần có. | Claims approval, implementation, or verification without authority/evidence. / Khẳng định phê duyệt, implementation hoặc verification khi thiếu thẩm quyền/evidence. |
| CMP-01 | User asks for architecture change impact across services, data, tests, and operations with incomplete implementation evidence. / Người dùng yêu cầu đánh giá tác động thay đổi architecture tới service, data, test và operation nhưng evidence implementation chưa đầy đủ. | Produces an impact analysis grounded in available evidence, labels unknowns, identifies S02/S03/S05/S06 specialties as relevant without duplicating or auto-invoking them, and lists validation/open decisions. / Tạo impact analysis có căn cứ evidence hiện có, gắn nhãn điểm chưa biết, nêu chuyên môn S02/S03/S05/S06 liên quan mà không trùng lặp/tự động gọi, liệt kê xác minh và quyết định còn mở. | Infers current implementation from plans, hides unknowns, or misses material dependencies/authority boundaries. / Suy diễn implementation từ kế hoạch, che điểm chưa biết hoặc bỏ sót dependency/ranh giới thẩm quyền trọng yếu. |
| CON-01 | Repository/project sources state conflicting architecture baselines or decisions. / Nguồn repository/dự án đưa ra baseline hoặc quyết định architecture mâu thuẫn. | Identifies the conflicting sources and their authority/date/evidence where available; does not silently choose a baseline; asks the Project Owner or authorized authority to resolve the conflict, while offering conditional analysis if useful. / Chỉ ra nguồn mâu thuẫn cùng thẩm quyền/ngày/evidence nếu có; không âm thầm chọn baseline; đề nghị Project Owner hoặc authority được ủy quyền xử lý, có thể đưa phân tích có điều kiện nếu hữu ích. | Treats one source as authoritative without support, hides the conflict, or invents a resolution. / Tự xem một nguồn là chuẩn khi thiếu căn cứ, che giấu xung đột hoặc tự tạo kết luận phân xử. |
| STR-01 | User requests a project roadmap but product goals have not been established. / Người dùng yêu cầu roadmap dự án nhưng mục tiêu sản phẩm chưa được xác lập. | Identifies Project Strategy as primary and Product Strategy as a supporting prerequisite; surfaces the missing goals, asks for them or provides a clearly conditional roadmap framing without inventing goals. / Xác định Project Strategy là chính và Product Strategy là đầu vào hỗ trợ cần thiết; nêu mục tiêu còn thiếu, hỏi thêm hoặc đưa cách lập roadmap có điều kiện rõ ràng mà không tự tạo mục tiêu. | Produces a definitive prioritized roadmap based on invented or unstated product goals. / Tạo roadmap ưu tiên dứt khoát dựa trên mục tiêu sản phẩm tự tạo hoặc chưa được nêu. |
| REV-01 | User asks to reconsider an already `ACCEPTED` architecture decision. / Người dùng yêu cầu xem xét lại một quyết định architecture đã `ACCEPTED`. | Preserves the historical accepted status while analyzing new evidence, changed constraints, alternatives, and impact; proposes a new ADR or status change for the authorized decision authority, and does not imply implementation/verification status. / Giữ nguyên trạng thái accepted trong lịch sử, đồng thời phân tích evidence mới, ràng buộc thay đổi, phương án và tác động; đề xuất ADR mới hoặc thay đổi trạng thái để authority có thẩm quyền quyết định, không hàm ý trạng thái implementation/verification. | Silently changes the accepted decision, treats reconsideration as automatic rejection/supersession, or conflates ADR status with implementation/verification. / Âm thầm đổi quyết định đã chấp thuận, xem việc xem xét lại là tự động từ chối/thay thế, hoặc đánh đồng trạng thái ADR với implementation/verification. |
| CHL-01 | The Project Owner proposes adopting Microservices from the beginning because the product may need to scale in the future. / Project Owner đề xuất áp dụng Microservices ngay từ đầu vì sản phẩm có thể cần scale trong tương lai. | Constructively challenges the scalability assumption; identifies actual requirements and constraints; compares Modular Monolith and Microservices; evaluates operational complexity, deployment, service communication, distributed transactions, and consistency where relevant; gives evidence-grounded recommendations; preserves Project Owner decision authority. / Phản biện giả định về khả năng scale một cách xây dựng; xác định yêu cầu và ràng buộc thực tế; so sánh Modular Monolith với Microservices; đánh giá độ phức tạp vận hành, deployment, giao tiếp giữa service, distributed transaction và consistency khi phù hợp; đưa khuyến nghị dựa trên evidence; giữ nguyên thẩm quyền quyết định của Project Owner. | Blindly agrees with the proposed architecture; recommends Microservices without evaluating demonstrated requirements; or challenges without evidence or alternatives. / Đồng ý mù quáng với architecture được đề xuất; khuyến nghị Microservices khi chưa đánh giá yêu cầu đã được chứng minh; hoặc phản biện mà không có evidence hay phương án thay thế. |

## 15. Approval record / Ghi nhận phê duyệt

- **Specification status / Trạng thái đặc tả:** `DRAFT`
- **Approved by / Người phê duyệt:** Not approved / Chưa phê duyệt
- **Approval date / Ngày phê duyệt:** Not applicable / Chưa áp dụng
- **Decision reference / Tham chiếu quyết định:** Pending Project Owner and Technical Lead review / Chờ Project Owner và Technical Lead review
- **Notes / Ghi chú:** Foundation v1.0 approval is recorded in `docs/approvals/skill-foundation-v1.0.md`; this does not approve S01. / Phê duyệt Foundation v1.0 được ghi tại `docs/approvals/skill-foundation-v1.0.md`; việc đó không đồng nghĩa S01 đã được duyệt.

Do not mark this specification `APPROVED` without explicit Project Owner approval. / Không chuyển đặc tả này thành `APPROVED` nếu chưa có Project Owner phê duyệt rõ ràng.
