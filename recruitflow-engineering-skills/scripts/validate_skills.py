#!/usr/bin/env python3
"""Lightweight, dependency-free validator for this repository's skill layout.

This validates repository conventions and a small frontmatter subset.
It is not a complete YAML parser or behavioral skill evaluator.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILLS_DIR = ROOT / "skills"

REQUIRED_HEADINGS = [
    "Mission",
    "Scope",
    "Trigger",
    "Authority",
    "Workflow",
    "Output",
]

ALLOWED_DIRS = {
    "references",
    "templates",
    "examples",
    "scripts",
    "assets",
}

NAME_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def parse_frontmatter(text: str):
    if not text.startswith("---\n"):
        return None, "SKILL.md must start with a YAML frontmatter delimiter '---'."

    end = text.find("\n---", 4)
    if end == -1:
        return None, "YAML frontmatter closing delimiter '---' was not found."

    raw = text[4:end]
    values = {}
    current_key = None

    for line_number, line in enumerate(raw.splitlines(), start=2):
        if not line.strip() or line.lstrip().startswith("#"):
            continue

        if line.startswith((" ", "\t")):
            if current_key:
                values[current_key] = values.get(current_key, "") + " " + line.strip().strip('"').strip("'")
            continue

        if ":" not in line:
            return None, f"Unsupported frontmatter syntax at line {line_number}: {line}"

        key, value = line.split(":", 1)
        key = key.strip()
        value = value.strip()

        if not re.match(r"^[A-Za-z][A-Za-z0-9_-]*$", key):
            return None, f"Invalid frontmatter key at line {line_number}: {key}"

        current_key = key
        values[key] = value.strip('"').strip("'") if value not in (">", "|", ">-", "|-") else ""

    # A folded or literal block is considered populated if indented lines followed it.
    for key in ("name", "description"):
        if not values.get(key, "").strip():
            return None, f"Required frontmatter field '{key}' is missing or empty."

    return values, None


def validate_skill(skill_dir: Path):
    errors = []
    skill_file = skill_dir / "SKILL.md"

    if not skill_file.is_file():
        return [f"{skill_dir.relative_to(ROOT)}: missing SKILL.md"]

    text = skill_file.read_text(encoding="utf-8")
    metadata, error = parse_frontmatter(text)

    if error:
        errors.append(f"{skill_file.relative_to(ROOT)}: {error}")
        return errors

    expected_name = skill_dir.name
    actual_name = metadata.get("name", "").strip()

    if not NAME_RE.fullmatch(actual_name):
        errors.append(f"{skill_file.relative_to(ROOT)}: name must be lowercase kebab-case.")
    if actual_name != expected_name:
        errors.append(
            f"{skill_file.relative_to(ROOT)}: frontmatter name '{actual_name}' "
            f"does not match directory '{expected_name}'."
        )

    description = metadata.get("description", "").strip()
    if len(description) < 20:
        errors.append(f"{skill_file.relative_to(ROOT)}: description is too short (<20 characters).")

    body = text.split("\n---", 2)[-1]
    for heading in REQUIRED_HEADINGS:
        if not re.search(
            rf"^#+\s+.*{re.escape(heading)}",
            body,
            flags=re.IGNORECASE | re.MULTILINE,
        ):
            errors.append(
                f"{skill_file.relative_to(ROOT)}: missing a heading containing '{heading}'."
            )

    for child in skill_dir.iterdir():
        if child.is_dir() and child.name not in ALLOWED_DIRS:
            errors.append(
                f"{child.relative_to(ROOT)}: directory is not allowed by policy."
            )

    # Validate relative Markdown links. External URLs and anchors are ignored.
    for match in re.finditer(r"!?\[[^\]]*\]\(([^)]+)\)", text):
        target = match.group(1).strip()
        if target.startswith(("https://", "http://", "mailto:", "#")):
            continue
        target_path = (skill_dir / target.split("#", 1)[0]).resolve()
        try:
            target_path.relative_to(skill_dir.resolve())
        except ValueError:
            errors.append(
                f"{skill_file.relative_to(ROOT)}: link escapes the skill directory: {target}"
            )
            continue
        if target.split("#", 1)[0] and not target_path.exists():
            errors.append(
                f"{skill_file.relative_to(ROOT)}: broken local link: {target}"
            )

    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--skill",
        help="Validate one skill directory name instead of all skills.",
    )
    args = parser.parse_args()

    if not SKILLS_DIR.exists():
        print("ERROR: skills/ directory does not exist.")
        return 1

    if args.skill:
        targets = [SKILLS_DIR / args.skill]
        if not targets[0].is_dir():
            print(f"ERROR: skill directory not found: {targets[0]}")
            return 1
    else:
        targets = sorted(
            p for p in SKILLS_DIR.iterdir()
            if p.is_dir() and not p.name.startswith(".")
        )

    if not targets:
        print("INFO: No skills found. Foundation layout is valid; no skill was evaluated.")
        return 0

    all_errors = []
    for target in targets:
        errors = validate_skill(target)
        if errors:
            all_errors.extend(errors)
        else:
            print(f"PASS: {target.relative_to(ROOT)}")

    if all_errors:
        print("\nVALIDATION FAILED")
        for error in all_errors:
            print(f"- {error}")
        return 1

    print(f"\nPASS: {len(targets)} skill(s) passed structural validation.")
    print("NOTE: This does not evaluate agent behavior or grant approval.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
