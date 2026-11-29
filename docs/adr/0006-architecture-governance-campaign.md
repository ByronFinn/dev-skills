# 0006 - Architecture Governance Campaign（improve-architecture 升级为治理战役技能）

Date: 2026-11-29

## Status

Accepted

## Context（背景）

维护者在治理目标中给出一套完整的架构降熵教义（第一性原理 + Ousterhout《A Philosophy of Software Design》）：SSOT、Canonical Implementation、Deep Modules、高内聚低耦合、变更局部性、Deletion over Accumulation、Enforceable Architecture，并要求该教义**作为一个 skill 添加进仓库**（"将第一作为一个 skill 添加进去"），同时以"文档记目标、不记代码事实"为写作纪律。

现状：`improve-architecture` 是"扫描-报告"技能——产出架构改进报告，然后把执行交给 `/story` → `/implement`。它有成熟的扫描机制（§3.2 机械信号表 + §3.3 ADR 合规检查 + §3.4 深化机会），但：

- **只报告，不闭环**：报告之后没有"迁移 → 删除 → 复审 → 验证 → 防回归 → 记录"的执行循环，报告可能永远不落地。
- **缺治理属性视角**：只有函数级债务信号，没有 SSOT / 平行实现 / 变更局部性 / 可执行架构 这类系统级熵信号。
- **无战役状态**：没有进度账本与任务池，多轮治理无法积累。

## Decision（决策）

1. **教义并入 `improve-architecture`，不另立新技能。** 第一性原理：另建一个治理技能会与 improve-architecture 形成平行实现——这正是教义本身禁止的形态（Deletion over Accumulation）。占用既有技能槽位 = Canonical Implementation；技能名保持不变以延续路由与触发面。
2. **SKILL.md 重写为治理战役契约**：闭环批次（扫描 → 最低总复杂度方案 → 迁移全部调用方 → 同批删除被替代实现 → 独立复审 → 门禁验证 → 固化防回归约束 → 记录 → 逐批提交）持续循环至任务池收敛；**仅扫描出报告是合法停止点**（保留原有"健康检查"用途）。
3. **REFERENCE.md 新增 §3.5 治理属性信号表**（8 项系统级信号：SSOT、Canonical、Deep Modules、内聚耦合、变更局部性、删除优先、可执行架构、文档记目标不记事实），与 §3.2 机械信号表互补；保留 §3.1-3.4 原有扫描机制与锚点（工程原则目录与 check-docs.py 的引用不失效）。
4. **战役状态文件**：`docs/governance/PROGRESS.md`（轮次账本）+ `docs/governance/TASKS.md`（任务池），首次运行时创建；两文件只记**目标、决策、证据**，不镜像磁盘（writing-skills.md "The environment is a source of truth"）。
5. **决策外溢**：需要产品决策/重大架构变更/破坏性迁移的事项记为待确认并继续独立批次——战役循环不因单个决策阻塞。
6. **方案选择规则**：每轮对最高价值候选给出 ≥2 个方案，按**遗留总复杂度**（触达调用方 + 新增抽象 + 删除代码 + 新概念）取最低；对每个抽象层做 **Deletion Test**（删除该层，复杂度是消失还是扩散到调用方？）。

## Consequences（后果）

### Positive（收益）

- 教义有了唯一、可触发的承载；扫描机制（§3.2/§3.3）复用而非重建。
- "报告之后没人执行"的断层被闭环批次修复；每批一个 commit，可独立复审与回滚。
- 防回归约束（Step 6 Enforce）把已确立的规范变成机器检查，熵不再回流。
- 战役状态使多轮治理可积累、可审计。

### Negative（代价）

- 技能从"只读报告"变为"可执行变更"——破坏性操作面变大。缓解：批次内默认授权仅限仓库内 git 提交；批量删除/强推/发布等需当轮显式授权（anti-pattern #16）；待确认机制拦截破坏性迁移。
- 治理属性信号（§3.5）偏主观，误报率可能高于 §3.2。缓解：每个发现仍需位置 + 证据 + 具名后果（#25），优先级默认 minor。

## Alternatives Considered（备选方案）

- **新建独立技能（如 `govern` / `reduce-entropy`）**：与 improve-architecture 形成职责重叠与双路由面，违背本次治理的 Canonical Implementation 原则。否决。
- **保持 improve-architecture 不变，把教义写进 AGENTS.md**：教义成为一段无人消费的说明文字，没有触发面、没有循环、没有状态文件。否决。
- **教义拆散并入多个现有技能**：SSOT/Deletion Test 属于架构扫描，Enforce 属于批次执行——拆散会制造跨技能耦合。否决。

## References（引用）

- [0005 - Remove TDD Skill](0005-remove-tdd-skill.md) — 同一治理战役的上一轮；本决策的执行循环直接复用其验证门禁。
- `skills/improve-architecture/SKILL.md` §Process Summary — 闭环批次定义。
- `skills/improve-architecture/REFERENCE.md` §3.5 — 治理属性信号表；§State Files — 状态文件约定。
- `skills/rules/writing-skills.md` §Wording — "The environment is a source of truth"（文档记目标、不记代码事实的规则源头）。
