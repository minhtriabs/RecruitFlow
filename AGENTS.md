# RecruitFlow — Codex Instructions

## Project Context
- RecruitFlow is a Vietnam-first B2B SaaS Recruitment & Talent Management Platform.
- Project architecture baseline: Modular Monolith.
- Frontend: React + TypeScript.
- Backend: Node.js + Express + TypeScript.
- Database: PostgreSQL.
- Authentication baseline: server-side sessions.
- Authorization baseline: RBAC + resource ownership.
- Do not introduce Redis, Kafka, Elasticsearch, Kubernetes, or microservices without a demonstrated engineering requirement.

## S01 — Project Strategy & Architecture
- Runtime Skill: `.agents/skills/project-strategy-architecture/`.
- Supporting specification: `.agents/skills/project-strategy-architecture/SPECIFICATION.md`.
- Invoke explicitly with `$project-strategy-architecture` for product strategy, project strategy, roadmap, architecture decisions, technology trade-offs, ADRs, or architecture impact analysis.
- This distribution is for controlled validation. The S01 Specification is currently DRAFT; do not treat it as an approved project baseline or release.
- When S01 is invoked, inspect its `SKILL.md` and read the sibling `SPECIFICATION.md` before substantive analysis.
- Follow the active runtime's automatic context loading rules. Do not claim a file was loaded or inspected without evidence.

## Codex Responsibilities
- Codex is verification-oriented according to its explicit task contract.
- Do not infer implementation authority from this file or from Skill activation.
- Do not mark work VERIFIED without sufficient execution evidence.
- Do not modify project baselines, approve ADRs, or expand task scope without explicit authorization.

## Authority
- The Project Owner is the final product and technical decision maker.
- Skill instructions do not grant tool permissions, implementation authority, or approval authority.
- Follow the explicit task contract and runtime permissions.

## Project Folder Usage
- `apps/` contains project application code. `apps/web/` is the frontend and `apps/api/` is the backend.
- `docs/` contains project materials such as roadmaps, diagrams, proposals from the Project Owner and project leader, and task assignments for Codex. These materials may be outdated and are not authoritative by default. Read a file in `docs/` only when the Project Owner explicitly names it using wording such as `đọc docs/<filename>`; otherwise do not consult or rely on its contents.
- `zip_modules/` is an archive of ZIP files and related project materials, and may be treated as an archive of conversations between the Project Owner and project leader. Do not browse it during routine work unless the Project Owner explicitly asks.
- `.vscode/` contains project script declarations/configuration. Do not inspect it unless the Project Owner explicitly asks.
- `node_modules/` contains project script/dependency declarations. Do not inspect it unless the Project Owner explicitly asks.
- Apply these folder-use rules throughout project development. When a request explicitly authorizes reading a named file or folder, follow that scope and do not treat unrelated archived or potentially outdated materials as current baseline without confirmation.
