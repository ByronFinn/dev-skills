---
name: implement
description: "Use for implementing a piece of work based on a PRD or set of issues — implements each seam with tests alongside (implement + test → refactor-safe pass → typecheck → test → commit per seam), dispatches /review at the end, and commits the completed work to the current branch. Explicit /implement invocation only. Trigger words: 实现, 编码实现, 开发这个需求, 开始写代码, implement these issues, orchestrate the build."
disable-model-invocation: true
---

# Implement: Workflow Orchestration

🥷 Implement from PRD or issues — code + tests per seam, refactor-safe pass, typecheck, commit, then review.

Sequences the full implementation pipeline for a set of pre-agreed vertical slices: implement each seam with its tests written alongside the code and run to GREEN, apply a refactor-safe pass, run typechecking and tests after each seam, dispatch `/review` at the end, and commit per completed item.

## Outcome Contract

- **Outcome**: All items from the PRD's acceptance criteria or child issues are implemented, tested, reviewed, and committed.
- **Done when**: Each seam is GREEN (typecheck + tests pass), `/review` has been dispatched, and each item is committed.
- **Evidence**: Typechecker passes per item, test suite passes per item and in full, `/review` report produced, commits visible on current branch.
- **Output**: Summary of implemented items, commits made, test results, next step.

## Process Summary

**Step 0 — Quick assessment.** If the work is trivial (single file, one obvious change), recommend implementing it directly and stop — this skill is unnecessary overhead.

**Step 1 — Entry Protocol.** Apply the [Skill Entry Protocol](../rules/entry-protocol.md). Read project config (`docs/agents/`), domain docs (CONTEXT.md, ADRs, research INDEX), and the input work items (PRD or Issues from `/story`). Check upstream quality per [Entry Protocol Step 4](../rules/entry-protocol.md) and note the gaps in the output.

**Step 2 — Work Inventory.** List all items to implement:
- If Issues from `/story` exist — each issue is a seam
- If only a PRD — extract Acceptance Criteria as work items
- Sort by dependency order (blocked-by relationships from `/story`)
- Update PRD Status from `Sliced` to `In Progress` in the PRD's status line

**Step 3 — Implement each seam.** For each work item in dependency order:

1. **Implement** — write the code, applying the engineering principles design-time ([../rules/engineering-principles.md](../rules/engineering-principles.md)) (REFERENCE §3a).
2. **Test** — derive tests from the acceptance criteria, write them alongside the code, run to GREEN (REFERENCE §3b).
3. **Refactor-safe pass** — structure-only cleanup while GREEN: apply the `refactor-safe` Phase entries of [../rules/engineering-principles.md](../rules/engineering-principles.md) (REFERENCE §3c).
4. **Typecheck** — run the project's typechecker. If it fails, fix before proceeding.
5. **Test** — run the test suite for this item / changed files. All must pass.
6. **Commit** — commit with a descriptive message referencing the issue (format: `[PRD-NNNN] <seam title> — <summary>`).

Update the issue's status in the PRD's `Sliced into` list to `— Done`.

**Step 4 — Full test suite.** After all items are implemented, run the full test suite. If anything fails, return to the affected item and fix.

**Step 5 — Recommend /review.** Present the completed changes and instruct: "Next: Run `/review` to review all changes before merge."

**Step 6 — Output.** Produce summary of implemented items, commits made, test results.

See [REFERENCE.md](REFERENCE.md) for detailed step instructions, the per-seam implementation and testing steps, the refactor-safe pass, and recovery procedures.

## Gotchas

| What happened | Rule |
|---|---|
| Item has no testable behavior (pure config, data migration, UI layout) | REFERENCE §3b: state the gap explicitly in the output — the stated gap is the evidence, not silence |
| Tests failed after implementation | REFERENCE §3e: run tests per item immediately — don't batch all changes before testing |
| Typechecker not configured for the project | REFERENCE §3d: detect typechecker from project config (tsconfig, pyproject.toml, etc.); if none, skip and note the gap |
| Work items had hidden dependency on incomplete items | Step 2: read blocked-by relationships from `/story` issues; implement in dependency order |
| Item interrupted mid-implementation by the user | REFERENCE Recovery: re-read the working tree from disk; keep GREEN items, ask one question with a recommendation for incomplete ones |
| Commit conflicts with uncommitted work not from this session | REFERENCE §3f: warn user about existing dirty state; ask how to handle before committing |
| PRD Traceability shows ungrilled or unsliced state | Step 1: flag the gap in output but proceed — implement is not blocked by missing upstream steps |
| User expected /review to run automatically | Step 5: dispatch /review as a recommendation (per no-auto-chain convention); do not auto-run it |

## Output

```
Implement complete.

**Work items:**
* <issue-#N / PRD acceptance criterion> — commit <hash>
* <issue-#M / PRD acceptance criterion> — commit <hash>

**PRD**: PRD-NNNN — Status: In Progress

**Full test suite**: <pass / N failures>

**Next**: Run /review to review all changes before merge.
```
