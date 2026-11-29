# 0005 - Remove TDD Skill（移除 TDD 技能）

Date: 2026-11-29

## Status

Accepted

Supersedes [0002 - Two-Stage Human Review Gate for Test Quality](0002-two-stage-human-review-gate.md) and [0003 - Gate Modes (Full / Fast / Batch)](0003-gate-modes-full-fast-batch.md)（两者的承载技能已删除）.

Partially superseded by [0007 - Remove Test-First Mode from Implement](0007-remove-test-first-from-implement.md)（其 Decision 第 2 条并入的测试优先顺序已移除；tdd 技能删除与 refactor-safe pass 保留不变）.

## Context（背景）

仓库维护者发起架构治理：以第一性原理审视整个技能集，删除无真实价值的平行实现，让同一语义只保留一个标准实现（Canonical Implementation）。

`/tdd` 技能（子代理编排的测试驱动开发：Test Sub-Agent → 双人工门禁 → Develop Sub-Agent，逐验收标准循环）与 `/implement`（逐 seam 编排：实现 + 类型检查 + 测试 + 提交 + 评审）存在职责重叠——两者都在"把一个已接受的行为变成带测试的代码"。tdd 的增量价值是两阶段人工门禁和子代理隔离；代价是：

- **流程开销**：每个验收标准最多两次阻塞式人工审批，Fast/Batch 模式的存在（ADR-0003）本身就是对这个成本的补偿——补偿复杂度是熵信号。
- **维护成本**：tdd 是全仓最大文档（SKILL 133 行 + REFERENCE 567 行），且其编排逻辑与 implement 高度重复（上下文重读、垂直切片、refactor 阶段）。
- **触发冲突**：`实现` 同时是 tdd 和 implement 的触发词，靠 implement 的 `disable-model-invocation` 压制，是潜在路由熵。

维护者明确指示删除 tdd 等无价值的技能。测试优先纪律（红-绿-重构）本身仍然有价值——它并入 implement 的逐 seam 循环，以更轻的形式保留。

## Decision（决策）

1. **删除 `skills/tdd/` 整个目录**。
2. **测试优先纪律并入 `/implement`**：逐 seam 循环变为「评估可测性 → 测试优先（RED → GREEN）或直接实现 → refactor-safe 结构清理 → 类型检查 → 测试 → 提交」。原 tdd 的统一 Refactor 阶段以「refactor-safe pass」形式保留，作用域仍由 `rules/engineering-principles.md` 的 Phase 字段唯一权威定义。
3. **两阶段人工门禁不保留**：implement 的质量保障改为「逐 seam 提交 + 结束后 `/review` 三视角评审」，与仓库的 no-auto-chain 约定一致；需要逐项人工把关的用户仍可在每个 seam 停下来自行审查。
4. **迁移所有调用方**（完整闭环，见 Consequences）。

## Consequences（后果）

### Positive（收益）

- 技能集 12 → 11 项任务技能；删除最大的平行实现，`实现` 触发词冲突消失。
- 测试优先纪律只有一个家（implement），SSOT 恢复。
- 文档总量净减约 600 行，认知负担降低。

### Negative（代价）

- 逐验收标准的双门禁人工把关能力不再作为产品特性存在——需要强流程控制的用户失去该选项。缓解：`/review` 仍提供实现后的三视角评审与人工裁决。
- 子代理编排模式（ADR-0001）仅剩 review 一个消费者——规则与 ADR 仍有效，但覆盖面缩小。

### 迁移清单（执行记录）

- `skills/implement/SKILL.md` + `REFERENCE.md`：吸收测试优先 + refactor-safe pass；删除 /tdd 编排、§3b 委托、/tdd 中断恢复。
- `skills/RESOLVER.md`：删除 tdd 路由行、阶段行、序列、三处消歧分支、清单两行；implement 描述改写。
- `skills/rules/`：`SKILL.md` 消费者列、`sub-agent-runtime.md`、`engineering-principles.md`（refactor-safe 归属 implement）、`anti-patterns.md` #34/#35 示例改写。
- 下游技能：review（SKILL + REFERENCE）、think（SKILL + REFERENCE + PRD-FORMAT Traceability/Status）、story、debug（回归测试对比表）、have-a-try（SKILL + REFERENCE）、setup-project（SKILL + REFERENCE + templates）。
- `CONTEXT.md`：删除 Acceptance Criterion Cycle / Gate Mode / Test Sub-Agent / Develop Sub-Agent 术语；Human Review Gate 改为通用定义。
- `AGENTS.md`、`README.md`、`README_ZH.md`：目录树、管线图、原则表、技能表、路由表、子代理架构章节。
- 脚本：`check-docs.py` 的 `check_tdd_phase_pointer` → `check_refactor_phase_pointer`（指针改指 implement/REFERENCE.md）；`eval_skills.py` 的 `SUBAGENT_SKILLS`、`SKILL_NAMES`、W3 正则。
- 门禁：`check-docs.py` 与 `eval_skills.py --level all` 全绿后本 ADR 方可落地提交。

## Alternatives Considered（备选方案）

- **保留 tdd、删除 implement 的编排改由用户手动串联**：把协调成本转嫁给用户，违背「适合大量 Agent 并行开发」的目标。否决。
- **保留 tdd 作为 implement 的可选子技能**：维持新旧两套实现并存，正是本次治理要消除的形态（Deletion over Accumulation）。否决。
- **仅删 SKILL.md 保留 REFERENCE**：留下无入口的死文档。否决。

## References（引用）

- [0001 - Sub-Agent Orchestration Pattern](0001-sub-agent-orchestration-pattern.md) — 模式本身仍有效（review 是现存消费者）；本决策只移除 tdd 这一个实例。
- [0003 - Gate Modes](0003-gate-modes-full-fast-batch.md) — 被本决策取代；其「Fast/Batch 是对双门禁成本的补偿」的观察是本决策的直接证据。
- `skills/implement/REFERENCE.md` §3b/§3d — 测试优先与 refactor-safe pass 的新家。
