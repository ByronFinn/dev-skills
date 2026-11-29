# Improve Architecture: Detailed Reference

## Contents

- [Step 0: Entry — Domain Context and Campaign State](#step-0-entry--domain-context-and-campaign-state)
- [Step 1: Map the Architecture](#step-1-map-the-architecture)
- [Step 2: Scan Codebase](#step-2-scan-codebase) — 2.1 strategy · 2.2 debt signals · 2.3 ADR compliance · 2.4 deepening · 2.5 governance property signals · 2.6 findings
- [Step 3: Plan the Round](#step-3-plan-the-round)
- [Step 4: Execute the Batch](#step-4-execute-the-batch)
- [Step 5: Independent Re-review and Verify](#step-5-independent-re-review-and-verify)
- [Step 6: Enforce](#step-6-enforce)
- [Step 7: Record and Commit](#step-7-record-and-commit)
- [Acceptance Criteria](#acceptance-criteria)
- [State Files](#state-files)
- [Design Debt Signals — Extended Examples](#design-debt-signals--extended-examples)
- [Deep Module Examples](#deep-module-examples)
- [Trigger Timing](#trigger-timing)

## Step 0: Entry — Domain Context and Campaign State

Apply the [Skill Entry Protocol](../rules/entry-protocol.md) to locate and read domain context:
- `CONTEXT.md` — domain terms and concepts
- `docs/adr/*.md` — historical architecture decisions
- `docs/prd/*.md` — current and planned features
- `docs/audits/*.md` — read the most recent record before proposing structural changes; it holds the judgments already made on these modules and the reasons behind them

Then read the campaign state files when present:
- `docs/governance/PROGRESS.md` — the round ledger: what previous rounds changed, with what evidence. Never re-litigate a recorded decision; build on it or supersede it with a new ADR.
- `docs/governance/TASKS.md` — the task pool: findings parked from earlier rounds, with priority and status. The round starts from this pool, not from a blank scan.

Missing state files mean this is a first run — create both at Step 6 (State Files below).

## Step 1: Map the Architecture

First run: build the campaign's working map. Later runs: refresh what changed since the last round.

- **Architecture map** — modules, their responsibilities, their public interfaces. Apply the deep-module lens (§2.4): which interfaces hide complexity, which merely forward.
- **Dependency graph** — who imports whom; mark the allowed direction and any cycles.
- **Inventories** — duplication candidates, parallel implementations of one semantic, tech options currently in use per problem area, convention deviations against `CONTEXT.md` and the ADRs.
- **Where change happens** — `git log --stat` over recent history: the high-frequency modules, and any commit that touched many files for one semantic change (a locality-of-change signal, §2.5).

The map lives in the round record, never as a standing document — the disk is the source of truth for what exists.

**Analyze the current development direction.** Extract from PRDs:
- Planned new features
- Expected technical changes
- Identified architecture requirements

**Check consistency with existing architecture:**
- Do new features require architecture changes?
- Does existing architecture support new features?
- Are there conflicts or constraints?

## Step 2: Scan Codebase

### 2.1 Scanning Strategy

Scan in this order — not random full-repo reads:

1. **PRD-linked modules first** — for each PRD, identify the modules it will touch. Scan those modules for design debt that would block or complicate the planned feature. This produces the highest-signal findings.

2. **High-change-frequency modules next** — run `git log --oneline --since="4 weeks ago" -- <path>` or equivalent to find modules with the most recent changes. Active code accumulates debt faster.

3. **Cross-cutting concerns last** — scan shared utilities, middleware, configuration, error handling patterns across the repo. These affect everything but are often neglected.

**Skip entirely:**
- Generated code, build output, vendored dependencies
- Test fixtures, mock data
- Files not tracked by version control

### 2.2 Design Debt Signals

For each signal, a concrete heuristic is provided to make detection objective. This table is the **only home of the thresholds** — principle definitions, counter-indications, and severity rules live in [../rules/engineering-principles.md](../rules/engineering-principles.md). The `Principle` column tags each signal with the principle it detects; `—` marks a signal that is a scanner heuristic without a catalog entry.

| Principle | Signal | Detection Heuristic | Threshold |
|-----------|--------|-------------------|-----------|
| **DRY** | **Code duplication** | Same 6+ line block appears in ≥2 files | 2+ occurrences with ≥70% line similarity |
| **SRP** | **Long functions/classes** | Function body exceeds N lines; class has N+ methods | Function > 50 lines; class > 15 methods |
| **DIP** | **Tight coupling** | Module A imports >N modules from module B's internals | >3 direct imports from internal paths of another module |
| **Immutability & Pure Functions** | **Mutable shared state** | Mutable state reachable from outside its defining module | Any `export let` / module-level mutable state / singleton / mutable default parameter / in-place mutation of a parameter |
| **Explicit over Implicit** | **Leaked abstractions** | Caller must know implementation detail to use function correctly | Function requiring caller to pass internal config/state |
| — (deep module) | **Missing abstractions** | Raw low-level calls repeated without wrapper | ≥3 direct uses of low-level API (fetch, fs, SQL) without shared adapter |
| — (deep module) | **Shallow modules** | Interface surface ≈ implementation complexity | Public method count ≥ 50% of total lines of code |
| **SRP / ISP** | **God objects** | Single class/file handles >3 unrelated responsibilities | Class name contains "Manager", "Handler", "Service" + >500 lines |
| **YAGNI** | **Dead / unreachable code** | Exported or top-level symbol with no references | 0 non-test references, excluding entrypoints, public API surface, and framework-registered symbols |
| **YAGNI** | **Speculative generality** | Parameters, options, flags, or abstractions with no real user | ≥2 parameters never passed a non-default value; config option never set; abstraction with exactly 1 implementation and no test double; feature flag never toggled |
| **LoD** | **Message chains / feature envy** | Depth of chained calls; count of foreign-object members accessed | Chain depth ≥3 across ownership boundaries; method touching ≥3 members of another object |
| **Composition over Inheritance** | **Deep or convenience inheritance** | Inheritance chain depth; override ratio | Depth ≥3 levels; subclass overrides >50% of inherited behavior; subclass exists to reuse a single method |
| **ISP / LSP** | **Stub implementations / contract violations** | Empty or throwing implementation of an interface method | ≥1 method that is empty or throws not-implemented in any implementer |
| **Explicit over Implicit** | **Magic values & hidden side effects** | Unnamed literals repeated in logic; side effects in accessors or constructors | Same literal in ≥3 sites; getter or constructor that mutates state or performs IO |
| **Fail Fast** | **Deferred validation / swallowed errors** | Validation far from the boundary; errors caught and dropped | Catch/except that neither rethrows, logs, nor handles; boundary accepting input without validation |
| **OCP** | **Repeated type dispatch** | Same type switch extended repeatedly | Same `switch`/if-else on a type modified to add a variant in ≥3 separate commits |

The two `— (deep module)` rows use Ousterhout's deep/shallow module criterion (see §Deep Module Examples below): a deep module hides substantial complexity behind a small, simple interface; a shallow module's interface is nearly as complex as its implementation.

**These thresholds are guidelines, not hard cutoffs.** Use judgment — a 55-line function doing one clear thing is fine; a 40-line function juggling three responsibilities is not. The heuristic identifies *candidates*; human judgment confirms.

When a signal fires, the improvement direction follows from its category: duplication → extract shared utility; long functions/classes → split into focused units; tight coupling → depend on abstractions / inject dependencies; mutable shared state → pass state explicitly, return copies; leaked/missing abstractions → hide behind an interface or add a shared adapter; shallow modules → deepen (hide complexity behind a smaller interface); dead code → delete; speculative generality → delete until a real caller exists; message chains → tell, don't ask; deep inheritance → compose and delegate; stub implementations → split the interface or fix the contract; magic values and hidden side effects → named constant, explicit parameter, side effect moved to the caller; swallowed errors → validate at the boundary and fail fast; repeated type dispatch → extension point, but only once a second real implementation exists (otherwise it is speculative generality).

### 2.3 ADR Compliance Check

For each ADR in `docs/adr/`, verify the codebase still follows the decision:

1. Read each ADR's `Decision` and `Consequences` sections
2. Identify the code areas the ADR governs (from `Context` section or file references)
3. Check whether current code contradicts the ADR's decision
4. If contradicted, classify the finding:
   - **ADR drift** — code evolved away from the decision unintentionally. Flag as High priority.
   - **ADR obsolete** — the decision no longer makes sense given current requirements. Flag as Medium priority, suggest updating or superseding the ADR.
   - **ADR violated** — code directly contradicts a still-valid decision. Flag as Blocking.

5. Record findings with ADR reference, affected code, and classification.

### 2.4 Deepening Opportunities

Look for:

- **Complex logic behind wide interface** — a module with many public methods but each does little. Candidate for merging into fewer, deeper methods.
- **Similar functionality scattered across modules** — two or more modules solving variants of the same problem. Candidate for unified abstraction.
- **Repeated patterns that can be extracted** — initialization, validation, error handling, logging patterns that appear in many places. Candidate for shared utility or middleware.

### 2.5 Governance Property Signals

Beyond per-function debt, scan for the systemic properties a well-governed codebase holds. These fire at the architecture level; each finding lands in the task pool as a batch candidate.

| Property | Signal | Detection Heuristic | Improvement Direction |
|----------|--------|-------------------|----------------------|
| **Single Source of Truth** | Same rule, definition, table, or format maintained in 2+ places | Near-identical blocks in ≥2 files, at least one already diverged; consumers of a definition that restate it instead of linking ([anti-patterns.md #38](../rules/anti-patterns.md)) | Keep one authoritative home; migrate consumers to links; delete the copies in the same batch |
| **Canonical Implementation** | Parallel implementations of one semantic | Two modules/paths/skills solving the same job; a flag or entry point selecting between old and new | Keep the canonical one (fewest assumptions, most callers); migrate callers; delete the other — record the choice in an ADR if the trade-off was real |
| **Deep Modules** | Forwarding layers and pass-through abstractions | A layer whose interface is as wide as its implementation; deleting it would lose no information | Inline the layer or merge it into one of its neighbors (see §Deep Module Examples) |
| **High Cohesion, Low Coupling** | Circular or cross-layer dependencies; shared mutable state | Import cycles in the module graph; a module reaching into another's internals; mutable state reachable across boundaries | Break the cycle at the weakest edge (extract the shared concept or invert the dependency); document the dependency direction |
| **Locality of Change** | One concept edited across many files | A recent commit touching ≥5 files for one semantic change (`git log --stat`); a config value defined in several places | Move the concept to one logical home; make the others read from it |
| **Deletion over Accumulation** | Old and new coexisting; unpruned sediment | A superseded implementation still imported; commented-out code; compatibility layers with no named contract; docs layers that duplicate disk ([rules/writing-skills.md](../rules/writing-skills.md)) | Delete in the same batch that introduces the replacement (SKILL.md Step 4); park only what a recorded contract protects |
| **Enforceable Architecture** | Established norms with no machine check | A written convention whose violation no gate, lint, test, or script would catch | Map each norm to its check; where none exists, add one at Step 6 of the batch that establishes the norm |
| **Docs record goals, not facts** | Documents restating disk-derivable facts | File trees, counts, per-file enumerations, dated disk snapshots inside prose docs | Replace with the goal-level statement + a pointer to the disk; stale snapshots are already evidence the cache rotted |

### 2.6 Analyze Findings

Categorize findings into:

| Category | Description | Priority | PRD Link |
|---|---|---|---|
| **Blocking** | Blocks planned PRD | Urgent | Link to specific PRD |
| **High** | Technical debt accumulating, affects future | High | May affect multiple PRDs |
| **Medium** | Improves structure, not urgent | Medium | Doesn't directly affect PRDs |

### Finding Quality Checklist

Each finding must include:
- [ ] **Location**: specific file and module (not "the auth module" — use file paths)
- [ ] **Signal detected**: which debt signal, property signal, or ADR violation was found (name the `Principle` tag from §2.2 / the property from §2.5 when one applies)
- [ ] **Impact**: why this matters — performance, maintainability, onboarding cost, or blocked PRD. A principle-tagged finding must name the concrete consequence, not just the violated principle (anti-patterns.md #25)
- [ ] **Evidence**: paste the relevant code snippet or metric (e.g., line count, import count)
- [ ] **PRD link** (if applicable): which planned feature is affected

## Step 3: Plan the Round

Turn the findings into exactly one executable batch per round (a round may run several batches when they are independent — still one commit each).

1. **Group into candidates.** One semantic per batch: "delete the superseded X and migrate its callers", "merge the duplicated definition into its single home", "break the A→B→A import cycle". A batch that would change two unrelated semantics is two batches.

2. **Sketch ≥2 plans for the highest-value candidate.** For each plan, count the *total* complexity it leaves behind: callers touched + new abstractions added + code deleted + new concepts a reader must learn. Include the do-nothing plan when the debt is cheap.

3. **Choose the lowest-total-complexity plan.** Prefer deletion over addition; prefer moving a definition to its natural home over wrapping it. A plan that adds an abstraction *and* keeps the old path is auto-rejected (Deletion over Accumulation).

4. **Deletion Test every abstraction the plan touches.** For each layer: *if this layer were deleted, would its complexity disappear, or spread to its callers?* Disappears → delete it. Spreads → it encapsulates real complexity; keep it. A layer that neither encapsulates nor simplifies (pure forwarding, empty indirection) is deleted.

5. **Park what needs a decision.** Product decisions, major architecture changes, breaking migrations → record in the task pool as 待确认 with rationale and the condition to revisit. Continue with independent batches. Ask the user (one question, with a recommendation) only when the *current* batch cannot proceed without the answer.

6. **Baseline.** Run the project's gates before editing and record the results. A batch starts from green; if the baseline is red, fixing that is the batch.

## Step 4: Execute the Batch

1. **Migrate every caller.** Grep and read for all consumers of the replaced implementation — code, templates, scripts, docs, eval datasets, CI configs. A caller left behind is an incomplete batch, not a follow-up task. When a caller *should* keep working unchanged through a compatibility layer, name the contract that requires it and record the layer's removal condition.

2. **Delete the superseded implementation.** In the same batch. After the batch, exactly one implementation of the semantic exists.

## Step 5: Independent Re-review and Verify

1. **Independent re-review.** Re-read the full diff with fresh context — dispatch a sub-agent when the runtime provides one, otherwise re-read from disk after finishing the batch. Check migration completeness and semantic coherence (does the new canonical implementation actually carry the old one's obligations?), not style. Findings feed back into the batch or park as new pool items.

2. **Verify.** Run every gate the project defines — test suites, typechecker, linters, `check-docs.py`-style script gates — and paste the output as evidence (anti-pattern #6). A batch lands only on green.

## Step 6: Enforce

For each norm the batch established, add or extend a machine check: lint rule, AST check, contract test, CI step, or a script assertion. This is what keeps the entropy from returning. If a norm genuinely cannot be mechanized, record why in the task pool entry.

## Step 7: Record and Commit

1. **Record.** `PROGRESS.md` round entry (goal → evidence → result); task-pool statuses; an ADR when the decision was hard to reverse, surprising, or a real trade-off (per the ADR creation conditions in grill/ADR-FORMAT.md §创建条件). Run the ADR numbering collision check from the Entry Protocol before assigning NNNN.

2. **Commit.** One commit per batch — message names the semantic and the outcome ("remove X, migrate callers to Y"). Cross-skill handoffs (e.g., a finding that should become a `/story`) stop for the user; the campaign loop itself continues without per-batch confirmation when running under a standing directive.

## Acceptance Criteria

A converged codebase holds all of these. Re-audit the list at the end of every round; gaps are next-round candidates:

- [ ] Every core concept has one authoritative implementation.
- [ ] Every core module has a clear responsibility and a public interface.
- [ ] No parallel implementations of the same semantic without a recorded justification.
- [ ] No unapproved circular dependencies between core modules.
- [ ] Business logic is decoupled from UI, storage, framework, and external services.
- [ ] New features can land within clear module boundaries.
- [ ] Every established key norm has an automated anti-regression check.
- [ ] Existing behavior, data compatibility, and external contracts are preserved (baseline evidence per batch).

## State Files

The campaign's memory lives in `docs/governance/` — created on first run:

- **`PROGRESS.md`** — the round ledger. Per round: goal, method, evidence (gate outputs, review verdicts), result. Environment assumptions and blocked verifications are recorded here as 待确认 rather than silently dropped.
- **`TASKS.md`** — the task pool. Per item: priority (P0 high-value → P3), status (待办 / 进行 / 完成 / 待确认), source round. Completed items move into the round records; 待确认 items name the decision required and the revisit condition.
- **ADRs** — `docs/adr/` per the repo's own convention; the campaign writes them like any other skill (numbering collision check applies).

Both files record **goals, decisions, and evidence** — not mirror images of the disk ([rules/writing-skills.md](../rules/writing-skills.md)).

## Design Debt Signals — Extended Examples

Worked examples for each §2.2 row. **Thresholds live only in the §2.2 table** — this section adds examples and improvements, never restates the numbers (cite the §2.2 row instead: "per §2.2 Code Duplication").

### Code Duplication

**Example:**
```javascript
// File A
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// File B (duplicate!)
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
```

**Improvement:** Extract to shared utility module.

### Long Functions/Classes

**Example (per §2.2 Long Functions/Classes):**
```javascript
function processOrder(order) {
  // 50 lines of validation
  // 30 lines of payment processing
  // 40 lines of inventory update
  // 20 lines of notification
  // 10 lines of logging
}
```

**Improvement:** Split into focused functions: `validateOrder`, `processPayment`, `updateInventory`, `sendNotification`.

### Tight Coupling

**Example (per §2.2 Tight Coupling):**
```javascript
// OrderService directly depends on implementation details of PaymentProcessor, Inventory, EmailService
class OrderService {
  constructor() {
    this.payment = new PaymentProcessor(); // tight coupling
    this.inventory = new Inventory();
    this.email = new EmailService();
  }
}
```

**Improvement:** Depend on abstractions, inject dependencies.

### Mutable Shared State

**Example (per §2.2 Mutable shared state):**
```javascript
// Module-level mutable state
let currentUser = null;

function setUser(user) {
  currentUser = user;
}

function getUser() {
  return currentUser; // Hard to reason about when this changes
}
```

**Improvement:** Pass state explicitly or use state management library.

### Leaked Abstractions

**Example (per §2.2 Leaked Abstractions):**
```javascript
// Leaks file system implementation
function loadData() {
  const data = fs.readFileSync('./data.json'); // Caller must know about file system
  return JSON.parse(data);
}
```

**Improvement:** Hide behind interface that accepts any data source.

### Missing Abstractions

**Example (per §2.2 Missing Abstractions):**
```javascript
// Direct HTTP calls scattered everywhere
fetch('/api/users').then(/* ... */);
fetch('/api/orders').then(/* ... */);
fetch('/api/products').then(/* ... */);
```

**Improvement:** Create API client abstraction with consistent error handling.

## Deep Module Examples

> The deep/shallow module concept originates in *A Philosophy of Software Design* — and it is the definition's single home for this repo: deep modules hide substantial complexity behind small interfaces; shallow modules expose complexity roughly equal to what they hide (pass-throughs, leaky option bags). Below are scan-phase examples for spotting shallow modules during architecture review.

**Shallow (not worth having):**
```javascript
// Complex implementation, equally complex interface
function processData(options) {
  const { format, validate, transform, output, error } = options;
  // ... 50 lines of logic
  return { format, validate, transform, output, error };
}
```

**Deep (ideal):**
```javascript
// Simple interface, deep implementation
function process(data) {
  // ... 50 lines of hidden logic
  return processedData;
}
```

## Trigger Timing

- **Regular check:** Every 2-4 weeks proactively
- **Campaign:** When the user directs a governance/entropy-reduction effort — loop until the pool converges
- **Code health assessment:** When code quality feels degraded
- **Technical debt accumulation:** When hitting same pain points repeatedly
- **Pre-feature planning:** Before starting a major feature (quick scan of affected modules)
