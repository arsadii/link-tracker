---
name: create-good-pr
description: "Create or update a pull request with a reviewer-ready description. Use when the user asks to create a PR, open a pull request, draft a PR description, write PR body, or prepare changes for review."
---

# Create Good PR

Produce a PR that a reviewer can understand, verify, and approve without chasing context.

## Required sections

Every PR body includes these headings, in this order:

1. **Summary Changes** — what changed and why, scoped to the diff.
2. **Locked Decisions** — decisions already made that the reviewer should treat as settled, each with rationale.
3. **Test Plan/Verification for reviewer** — how the reviewer can verify the change, with concrete steps or commands and expected outcomes.

## Steps

### 1. Gather context

- Confirm the base branch and current branch: `git branch --show-current`, `git remote -v`.
- Inspect the full change set against the base: `git log <base>..HEAD --oneline` and `git diff <base>...HEAD --stat`.
- Read the full diff when it is small enough to hold; for large diffs, read by file or hunk.
- Find the originating issue/spec from commit messages, branch name, or user input. Read it when present.

Done when: you can name the base, the commits, the affected areas, and the problem the PR solves.

### 2. Draft the PR body

Write the body with the three required sections.

**Summary Changes**
- Lead with the problem or intent, then the key changes.
- Group by concern, not by file. Mention files only when they anchor understanding.
- State behavior changes, migrations, or follow-up work explicitly.

**Locked Decisions**
- List decisions that shaped the implementation and should not be reopened during review.
- For each decision: the choice, the rationale, and the tradeoff accepted.
- If there are no locked decisions, write `- None.` and do not omit the section.

**Test Plan/Verification for reviewer**
- Give reproducible verification: commands to run, steps to click through, or data to inspect.
- Include expected results for each check.
- Cover the main path and the highest-risk edge case touched by the diff.
- If something was not verified, state it plainly under a `Not verified` bullet.

Done when: a reviewer can explain the change, respect settled decisions, and run verification from the PR body alone.

### 3. Check the PR against the diff

- Confirm Summary Changes matches the actual diff; remove claims not supported by code.
- Confirm Locked Decisions contains only real decisions, not implementation trivia.
- Confirm Test Plan/Verification includes commands or steps that work in this repo.
- Confirm the title is short, specific, and aligned with the repo's PR/commit voice.

Done when: every section is accurate, complete, and free of placeholders.

### 4. Create or update the PR

- If a PR already exists for the branch, update its title/body: `gh pr edit --title "<title>" --body-file <file>`.
- If no PR exists, create it: `gh pr create --base <base> --title "<title>" --body-file <file>`.
- Use a body file or heredoc to preserve formatting; avoid shell-broken inline bodies.

Done when: the PR exists (or is updated) with the required sections and the URL is reported to the user.

## Guardrails

- Keep the PR body grounded in the diff and linked issue/spec; do not invent rationale.
- Mark unverified areas explicitly instead of implying coverage.
- Preserve locked decisions as decisions, not a second summary.
- When the diff mixes unrelated concerns, call it out and recommend splitting before creating the PR.
