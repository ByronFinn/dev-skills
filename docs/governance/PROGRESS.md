# 架构治理进度（Architecture Governance Progress）

> 本文件是治理战役的**进度账本**：每轮记录目标、证据、结果。配套任务池见 [TASKS.md](TASKS.md)；决策记录见 `docs/adr/`。
> 验证门禁：`python3 scripts/check-docs.py` + `python3 scripts/eval_skills.py --level all --iteration N`（hard 全绿为通过线）。

## 环境假设（待确认）

- **tcmsp-168 部署验证**：目标要求"在 tcmsp-168 部署测试验证通过后再提交"。当前环境无法解析该主机（DNS / `/etc/hosts` / `~/.ssh/config` 均无记录，ssh 连接失败），且本仓库为纯 Markdown 技能集，无部署产物。**替代验证**：隔离 git worktree（`governance/entropy-reduction` 分支）内两道门禁全绿后提交。若 tcmsp-168 在其他环境可达，补跑同步验证即可。
- `gh auth status` 超时：本轮不使用 GitHub Issues 作任务池，改用本目录 TASKS.md（任务池语义相同，后续可迁移）。

## Round 0 — 全量扫描（2026-11-29）

**目标**：建立架构地图与熵清单（治理循环第 1 步）。

**方法**：三路并行调查——① tdd 全仓引用图（39 文件，区分活引用 vs 历史记录）；② 重复/SSOT 审计（跨技能重复指令块、复述、代码事实、矛盾、平行实现）；③ 门禁与工具链分析（check-docs.py 十类检查、eval_skills.py 四级评测、evals 数据集、打包机制）。

**产出**（要点，完整证据在会话记录）：

- **熵热点**：CONTEXT.md 复述多处他处拥有的定义（含一处内部重复）；上游 PRD 质量检查 ×6 份拷贝；一问一答纪律 ×7 份；AGENTS↔RESOLVER 孪生段落；README 双语目录树已腐坏（幽灵 repo-map.md、错误 PRD 路径、错误 #36 引用、失实的 dogfood 语言声明）；`docs/agents/domain.md` 过期快照；improve-architecture 与新治理目标（第一部分目标）之间缺一个"持续闭环执行"的承载。
- **平行实现**：implement vs tdd 职责重叠（本仓最大平行实现）；tdd 与 implement 触发词冲突（`实现`）。
- **矛盾清单**：12 条（详见任务池 D 组）。

## Round 1 — 删除 tdd 技能，测试优先并入 implement（2026-11-29）

**决策**：[ADR-0005](../adr/0005-remove-tdd-skill.md)。

**闭环执行**：skills/tdd/ 删除；implement 改为逐 seam「测试优先（RED→GREEN）| 直接实现 → refactor-safe pass → 类型检查 → 测试 → 提交」；全部活引用迁移（RESOLVER、rules×4、review、think×4 文件、story、debug、have-a-try、setup-project×4 文件、PRD-FORMAT、CONTEXT.md、AGENTS.md、README 双语、check-docs.py 指针检查重挂到 implement、eval_skills.py 三处硬编码）；ADR-0002/0003 标记被取代。

**验证**：`check-docs.py` 全 PASS（含重挂后的 refactor-phase 指针检查）；`eval_skills.py --level all --iteration 52` hard 0 失败，soft 失败 11 条与 iteration 51 基线完全一致（Level T IDF 代理噪声，非本轮回归），tdd 评测记录 29 → 0。独立复审：进行中（见任务池）。

**提交**：本批次独立 commit（见 git log）。

## Round 2 — 治理教义落为技能（2026-11-29）

**决策**：[ADR-0006](../adr/0006-architecture-governance-campaign.md)。

**闭环执行**：`improve-architecture` 从"扫描-报告"升级为"治理战役"——SKILL.md 重写（闭环批次契约、7 步循环、扫描外报告停止点、决策外溢待确认机制、破坏性操作授权边界）；REFERENCE.md 保留 §3.1-3.4 全部扫描机制与锚点，新增 §3.5 治理属性信号表（8 项系统级信号，含"文档记目标不记事实"，消费 rules/writing-skills.md）与 Step 5/6（方案规划 + Deletion Test + 迁移完整性清单 + 防回归固化）、Acceptance Criteria 清单、State Files 约定。RESOLVER 行与序列、AGENTS.md 树/管线、双语 README 同步。`docs/governance/` 状态文件建立。

**验证**：check-docs.py 全 PASS（§3.2 锚点保留使 check_scan_tags 与 engineering-principles 引用零失效）；eval it.53 hard 0 失败（soft 与基线一致）；触发面改写后触发评测随 it.53 执行。

**待确认**：tcmsp-168 部署验证仍不可达（环境无该主机记录），以双门禁替代——见 Round 0 环境假设。
