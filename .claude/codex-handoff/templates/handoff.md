# Handoff <task> — <title> / Bàn giao <task> — <tiêu đề>

| Field / Trường | Value / Giá trị |
|---|---|
| Task | <T8> |
| Handoff | `HANDOFF_<task>_<NN>.md` |
| Date / Ngày | <YYYY-MM-DD> |
| Author / Người soạn | Claude Code (S04) |
| `handoff_status` | `DRAFT` |
| Expected report / Báo cáo mong đợi | `reports/REPORT_<task>_<NN>_R1.md` |
| Sandbox | <workspace-write / chosen by the Project Owner> |

**VI — tóm tắt:** <phạm vi, điều kiện trước khi gửi, điểm cần Project Owner quyết định>

---

## Prompt (copy below this line into Codex)

```text
$test-strategist

Run rules (SPECIFICATION §10):
- RUN-1: every command starts at the repository root; never rely on the current folder.
- RUN-2: run each check alone: powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\run-check.ps1 -Check <typecheck|test|test:api|db:test|db:test:plan|cleanup> [-Slow]
- RUN-3: read files with: powershell -NoProfile -File D:\2026\recruitment-talent-saas\.claude\codex-handoff\tools\read-range.ps1 -Path <path from the repository root> -Start <n> -Count 120   (or -Pattern <regex>)
- RUN-4: if one step fails, record it and continue; stop only when the report cannot be written at all.

Run note: do the whole task in this single run; end only when the report file is written or a real blocker is reached.

Role: you are Codex, the Moderator of RecruitFlow (see AGENTS.md). Use the S05 Test Strategist skill and follow
.claude/codex-handoff/CONTRACT.md and .claude/codex-handoff/SPECIFICATION.md (environment §6, blocked commands §7,
reading files §8, report format §4, completeness §5).

Task: review and verify <task> (<endpoints or parts>). Status: DRAFT, implemented by Claude Code, not reviewed.

Scope (H2): <in scope>. Out of scope: <items and the later task that owns them>.

Decisions to check (H3):
- <ID>: <one line>

Changed files (H4):
- Source: <paths>
- Tests: <paths>
- Contracts and docs: <paths>

Read first (H5): <README files and sections>

Claude Code's results, implementer evidence, not independent (H6): <commands and counts>

Expected results (H7): <counts>

Constraints (H9): no change to source, tests, contracts, seeds, grants, package files; no git; do not read
apps/api/.env; never print secrets or full database URLs; docs/ and zip_modules/ only when the Project Owner names a file.

Open on purpose (H10): <U-numbers and why>

Deliverable: .claude/codex-handoff/reports/REPORT_<task>_<NN>_R1.md (template: .claude/codex-handoff/templates/report.md),
plus its catalog row and status log row in .claude/codex-handoff/README.md and a status log row in <task folder README>.
```

## Before sending / Trước khi gửi (H8)

| # | EN | VI |
|---|---|---|
| 1 | <install, seed, environment> | <cài, seed, môi trường> |

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `handoff_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| <YYYY-MM-DD> | Handoff written / soạn handoff | `DRAFT` | Claude Code | <reason> |
