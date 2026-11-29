# 0007 - Remove Test-First Mode from Implement（移除 implement 的测试优先模式）

Date: 2026-11-29

## Status

Accepted

Partially supersedes [0005 - Remove TDD Skill](0005-remove-tdd-skill.md)（其 Decision 第 2 条「测试优先纪律并入 implement」不再成立；tdd 技能删除本身与 refactor-safe pass 的保留不变）.

## Context（背景）

ADR-0005 删除 tdd 技能时，把测试优先纪律（失败测试先行 RED → GREEN）并入 implement 的逐 seam 循环，形成「test-first where suitable | direct」双路径。维护者随后明确指示：implement 不应再使用 TDD 模式。

调研（第一性原理 + 业内实践）支持这一方向：

- Claude Code 官方最佳实践的主线是 explore → plan → code → commit，TDD 只是需显式要求的可选变体——代理的默认失败模式是「声称完成」而非「懒于测试」，验证（tests + typecheck）才是必需品，测试的书写顺序不是。
- 业界对「代理是否该测试先行」的辩论（tests-as-spec 派 vs 同模型盲区派）双方共识：测试作为验证必不可少，分歧只在书写顺序。反对方的关键论据——同一个模型写测试和代码会共享盲区，测试可能镜像实现的误解——并不因测试先行而消除。
- 对本仓技能集而言，implement 的输入是已经 grill / story 切片过的 PRD 验收标准——规格已经存在，测试先行作为「可执行规格」的增量价值有限，而其代价（testability assessment 分流 + 双路径决策开销）落在每一个 seam 上。

## Decision（决策）

1. **删除测试优先路径**：implement 的逐 seam 循环收敛为单一路径「实现（design-time 应用工程原则）→ 测试（随实现书写、跑到 GREEN）→ refactor-safe pass → 类型检查 → 测试 → 提交」。
2. **删除 testability assessment（原 REFERENCE §3a）**：其唯一职能是在双路径间分流，单路径下不再需要。测试写法精华（公开接口、一行为一测试、测试须真正锻炼新行为）折叠进新的 Test 步骤。
3. **保留 refactor-safe pass**：它不是 TDD——它是 GREEN 下的结构-only 清理，作用域由 `rules/engineering-principles.md` 的 Phase 字段唯一权威定义，并有 `check-docs.py` 指针门禁强制。删除它违反 Deletion Test（复杂性会扩散到所有权图与门禁，而行为收益为零）。
4. **测试仍是完成条件（有测试性行为的项）**：outcome contract「implemented, tested, reviewed, committed」不变；无测试性行为的项（纯配置/数据迁移/UI 布局）在输出中显式声明缺口——声明缺口是证据，沉默不是。
5. **迁移所有调用方**（完整闭环）：RESOLVER（路由行、执行段、序列、三处消歧、技能清单 Format Contract 行）、AGENTS.md（树注释、管线、消歧标签、产出表）、README 双语（各 4 处）、CONTEXT.md 关键关系、下游技能（story 交接语、have-a-try 折叠建议、debug 对比表、think 路由建议 ×3）。

## Consequences（后果）

### Positive（收益）

- 每个 seam 少一次路径决策与一份 testability 清单，流程更轻。
- 消除「验收标准含糊时先写的测试固定了错误理解」的失败模式（原 Gotcha 之一）。
- implement 的自我描述与业内代理实现主线一致；路由与触发文案不再携带 TDD 语义。

### Negative（代价）

- 失去 tests-as-spec 的顺序收益：测试不再先于实现固定行为规格。缓解：测试仍必须源自验收标准并经 `/review` 三视角评审；`/debug` 的针对性回归测试纪律（fail-old-pass-new）不受影响。
- 同模型盲区风险仍在（测试可能镜像实现的误解）——该风险并非 test-first 独有；真正的缓解是验收标准溯源与评审门禁，两者均保留。

## Alternatives Considered（备选方案）

- **保留 test-first | direct 双路径**：与维护者指示直接冲突。否决。
- **连 refactor-safe pass 一起删除**：refactor-safe 不是 TDD，是「GREEN 下结构清理」的通用纪律，且是 engineering-principles Phase 字段 + check-docs 门禁强制架构的一部分；删除它需要重写 13 条 Phase 条目与所有权图，收益为零。否决（Deletion Test 不通过）。
- **测试改为可选**：违反 outcome contract 与 Evidence over claims（anti-pattern #6）；无验证的提交不是完成。否决。

## References（引用）

- [0005 - Remove TDD Skill](0005-remove-tdd-skill.md) — 被本决策部分取代；其「tdd 技能删除」与「refactor-safe pass 保留」不变。
- `skills/implement/REFERENCE.md` §3a-§3f — 单一路径逐 seam 循环的新定义。
