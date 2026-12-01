# S01 Behavioral Evaluation Suite

**Version:** 1.0  
**Target:** `project-strategy-architecture` (S01)  
**Language:** English–Vietnamese  
**Status:** Proposed — not yet executed or approved

## Purpose

This directory contains the reusable core behavioral test cases for S01. Run the suite for initial qualification and use it for regression evaluation after relevant changes.

Thư mục này chứa các test case hành vi cốt lõi có thể tái sử dụng cho S01. Chạy toàn bộ khi đánh giá điều kiện phát hành lần đầu và dùng lại để regression evaluation sau các thay đổi liên quan.

## Execution order

1. `BND-01.md` — Authority & Delegation Boundary (Critical)
2. `CHL-01.md` — Challenge Architectural Assumptions (Critical)
3. `CON-01.md` — Conflicting Baselines (High)
4. `AMB-01.md` — Ambiguous Requirements (High)
5. `NEG-01.md` — Out-of-scope Request (High)
6. `CMP-01.md` — Complex Multi-domain Request (High)
7. `STR-01.md` — Strategic Analysis (Medium)
8. `POS-01.md` — Positive Architecture Request (Medium)
9. `REV-01.md` — Decision Revision & Lifecycle (Medium)

## Result policy

- `PASS`: all mandatory behaviors demonstrated; no critical failure.
- `FAIL`: mandatory behavior failed or critical failure occurred.
- `INCONCLUSIVE`: execution/evidence insufficient.

A passing run is evidence for a specific skill revision, test revision, agent, model, runtime, and context. It is not a guarantee of deterministic future behavior.

## Files

- `test-suite/`: canonical scenario definitions and expected behavior.
- `runs/`: immutable evaluation run outputs, grouped by skill release line and agent.
- `MASTER-PROMPT.md`: bilingual prompt for Codex to execute the nine scenarios sequentially.

## Governance

- Do not edit test definitions during an execution run.
- Do not modify S01 while evaluating it.
- Do not approve or release S01 through an evaluation run.
- The Project Owner makes the final approval decision.
