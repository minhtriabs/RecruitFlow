# RecruitFlow Engineering Skills

**Repository purpose / Mục đích repository**

A standalone, bilingual (English–Vietnamese) repository for designing, validating, evaluating, versioning, and distributing engineering skills used by RecruitFlow's AI-assisted development workflow.

Repository độc lập để thiết kế, kiểm tra, đánh giá, quản lý phiên bản và phân phối các skill kỹ thuật phục vụ quy trình phát triển RecruitFlow có AI hỗ trợ.

## Status / Trạng thái

- Foundation: **Approved baseline v1.0 (2026-11-20)**
- S01–S06: **Not created**
- No skill is approved for production use yet.
- Bước 0: **Bản nháp chờ Project Owner review**
- S01–S06: **Chưa được xây dựng**
- Chưa có skill nào được phê duyệt để sử dụng chính thức.

## Design principles / Nguyên tắc thiết kế

1. **Skills are instructions, not authority grants.** A skill describes how to perform work; agent policies and explicit task approval determine what an agent may do.
   **Skill là hướng dẫn, không phải cơ chế cấp quyền.** Skill mô tả cách thực hiện công việc; policy của agent và phê duyệt task mới quyết định agent được phép làm gì.

2. **Inspect before proposing or changing.** Agents must distinguish observed facts, assumptions, proposals, approved decisions, and verified outcomes.
   **Khảo sát trước khi đề xuất hoặc thay đổi.** Agent phải phân biệt dữ kiện quan sát được, giả định, đề xuất, quyết định đã duyệt và kết quả đã xác minh.

3. **No silent baseline changes.** Project baseline and architectural decisions require Project Owner approval.
   **Không âm thầm thay đổi baseline.** Project baseline và quyết định kiến trúc cần Project Owner phê duyệt.

4. **Evidence over assertion.** Static inspection alone cannot establish runtime verification.
   **Bằng chứng quan trọng hơn khẳng định.** Chỉ đọc source code không đủ để kết luận đã xác minh runtime.

5. **Keep skills independently usable.** A skill may reference project governance, but must state its required context and safe fallback if that context is missing.
   **Skill phải có khả năng sử dụng độc lập.** Skill có thể tham chiếu project governance nhưng phải nêu rõ context bắt buộc và cách xử lý an toàn khi thiếu context.

6. **Prefer small, composable resources.** Keep `SKILL.md` focused; put detailed domain knowledge in `references/`, reusable formats in `templates/`, and deterministic checks in `scripts/`.
   **Ưu tiên tài nguyên nhỏ, có thể kết hợp.** Giữ `SKILL.md` tập trung; đưa kiến thức chuyên sâu vào `references/`, biểu mẫu dùng lại vào `templates/`, và kiểm tra xác định vào `scripts/`.

## Repository layout / Cấu trúc repository

```text
recruitflow-engineering-skills/
├── README.md
├── AGENTS.md
├── .gitignore
├── docs/
│   ├── skill-specification-template.md
│   ├── skill-evaluation-template.md
│   ├── skill-structure-policy.md
│   └── agent-integration-policy.md
├── workflows/
│   └── skill-validation-workflow.md
├── scripts/
│   └── validate_skills.py
└── skills/
    └── .gitkeep
```

## Quick start / Bắt đầu nhanh

1. Read `AGENTS.md`.
2. Review all documents under `docs/` and `workflows/`.
3. Run the validator:

   ```bash
   python scripts/validate_skills.py
   ```

4. When a skill is later created, place it under `skills/<skill-name>/SKILL.md`.
5. Do not create S01 until the Project Owner approves this foundation.

1. Đọc `AGENTS.md`.
2. Review toàn bộ tài liệu trong `docs/` và `workflows/`.
3. Chạy validator:

   ```bash
   python scripts/validate_skills.py
   ```

4. Khi xây dựng skill, đặt tại `skills/<skill-name>/SKILL.md`.
5. Không tạo S01 trước khi Project Owner phê duyệt foundation này.

## Validation scope / Phạm vi validator

The validator checks repository conventions and basic Agent Skills frontmatter structure. It does **not** prove that a skill triggers correctly, that an agent follows its instructions, or that an implementation is correct.

Validator kiểm tra quy ước repository và cấu trúc frontmatter Agent Skills cơ bản. Validator **không** chứng minh skill được kích hoạt đúng, agent tuân thủ hướng dẫn, hay implementation đúng.

## Ownership / Quyền sở hữu

Effective 2026-12-01 / Áp dụng từ 01/12/2026:

- Project Owner — Decision Maker: assigns tasks, gives final approval of skill scope, policies, and release, decides trade-offs, and accepts deliverables.
- ChatGPT / Claude (chat) — Technical Lead / Mentor: architecture direction, technical guidance, decision review, and quality control.
- Claude Code — Implementation Agent: skill authoring/implementation only when explicitly assigned, per Input Contract, Output Contract, and S04.
- Codex — Moderator: supervises, challenges, reviews, and evaluates implementation results within an explicit task contract.

- Project Owner — Decision Maker: phân công, phê duyệt cuối cùng về phạm vi, policy và release của skill, quyết định trade-off và nghiệm thu.
- ChatGPT / Claude (chat) — Technical Lead / Mentor: định hướng kiến trúc, tư vấn kỹ thuật, đánh giá quyết định và kiểm soát chất lượng.
- Claude Code — Implementation Agent: chỉ soạn thảo/triển khai khi được giao rõ ràng, theo Input Contract, Output Contract và S04.
- Codex — Moderator: giám sát, phản biện, review và đánh giá kết quả triển khai trong phạm vi task contract được giao.
