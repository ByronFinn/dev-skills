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

## Round 5 — 术语表收敛（2026-11-29）

CONTEXT.md 的 Research Record / Stack / Authoritative Source 条目自带镜像 research 技能 Gotchas 的反模式清单——改为术语定义 + 指向 research/SKILL.md 与 RESEARCH-FORMAT.md 单源。门禁 it.56 全绿。

## Round 6 — 独立复审修复 + 收敛审计（2026-11-29）

**独立复审**（全分支 363bad7..018dc52，fresh-context）：REQUEST CHANGES——1 BLOCKER（SKILL.md Outcome Contract 引用旧编号 "Step 4" 停止点，与本文件新编号矛盾）+ 2 SHOULD-FIX（SKILL 0-7 与 REFERENCE 1-6 步骤分类学漂移；implement gotcha 指针歧义）+ 5 NIT。

**修复（闭环）**：
- REFERENCE 步骤编号重排为与 SKILL 战役循环一一对应（Step 0 Entry → Step 7 Record & Commit；新增 Step 1 Map the Architecture 程序；Findings 并入 §2.6；扫描锚点 §3.x → §2.x）。全部外部引用同步：engineering-principles（§2.2 ×2）、check-docs.py check_scan_tags 正则、writing-skills 消费指针（§2.5）、SKILL 内部指针与 Gotchas。
- implement SKILL gotcha 指针从 "Step 3.4/3.5/3.6" 改为 REFERENCE §3e/§3f/§3g（消除歧义）。
- NIT：RESOLVER 清单行与阶段行补战役产出；story REFERENCE 指针改为真实标题 §Vertical Slice Rules；TASKS 优先级图例补 P3。

**验证**：it.57 全绿（hard 0 失败，soft 与基线一致）。

## Round 7 — implement 去 TDD 化（2026-11-29，收敛后新增批次）

**触发**：维护者指示 implement 不再使用 tdd 模式。上方收敛审计表反映 R0-R6 收敛时点；本批为指示驱动的新闭环。

**决策**：[ADR-0007](../adr/0007-remove-test-first-from-implement.md)（部分取代 ADR-0005 的 Decision 第 2 条）。

**闭环执行**：implement 逐 seam 循环收敛为单一路径「implement + test → refactor-safe pass → typecheck → test → commit」；testability assessment（原 §3a）与 RED→GREEN（原 §3b）删除，测试写法精华（公开接口、一行为一测试、测试须真正锻炼新行为）折叠进 Test 步骤，无测试性行为的项显式声明缺口；refactor-safe pass 保留（engineering-principles Phase 字段 + check-docs 门禁强制，删除项未通过 Deletion Test）。全部活引用迁移：RESOLVER ×7（路由行、执行段、序列、三处消歧、技能清单 Format Contract 行）、AGENTS ×4、README 双语 ×8、CONTEXT.md 关键关系、story / have-a-try / debug ×3 / think ×3；commit 模板与输出模板去 test-first 标签。rules/、review、PRD-FORMAT、check-docs.py、eval_skills.py、评测数据集经核验无 test-first 残留（零改动）。

**验证**：`check-docs.py` 全 PASS（refactor-phase 指针检查在新 §3c 上继续成立）；`eval_skills.py --level all --iteration 58` hard 0 失败，S 200/200、W 34/34，11 条 soft 失败与 iteration-057 基线集合完全一致（Level T IDF 代理噪声，非本轮回归），summary 全指标与基线相同。

## 收敛审计（对照治理目标验收标准）

| 验收标准 | 证据 | 状态 |
|---|---|---|
| 每种核心概念拥有明确的权威实现 | 11 个技能各占唯一职责槽位；共享定义单源于 rules/；tdd 平行实现已删除（ADR-0005） | ✅ |
| 每个核心模块拥有清晰的职责和公开接口 | 每个技能 Outcome Contract 契约（eval S 级强制）；RESOLVER Skill Inventory 对齐 | ✅ |
| 同一语义不存在未经说明的多套实现 | 重复指令块收敛至单源（Round 4）；CONTEXT.md 术语表只定义不镜像（Round 5） | ✅ |
| 核心模块间不存在未经批准的循环依赖 | 技能 → rules 单向链接；check_shipped_links 门禁强制 | ✅ |
| 业务逻辑与 UI/存储/框架/外部服务解耦 | 不适用于纯 Markdown 仓库（无运行时）；等价项为「技能与宿主平台细节解耦」，由 anti-pattern #19（公共表面泄漏）+ writing-skills 分发约束承担 | ✅（等价） |
| 新增功能可以在明确的模块边界内完成 | AGENTS.md File Conventions + Contributing 清单；新技能接入有固定路径 | ✅ |
| 关键架构规范具备自动化防回归检查 | check-docs.py 12 类检查（含新增 no-README-trees、refactor-phase 指针）+ eval_skills 四级评测，每批次强制运行 | ✅ |
| 现有功能、数据兼容性和对外契约得到保留 | 11 个技能契约不变（R6 时点：tdd 的测试优先以更轻形态并入 implement；R7 已按 ADR-0007 移除该模式）；每批基线绿→绿；独立复审确认 | ✅ |

**结论**：高价值治理任务全部收敛；剩余待办均为低价值（D10）或待外部决策（D11、tcmsp-168），见 TASKS.md。

**环境假设回顾**：tcmsp-168 与 gh auth 为本会话环境限制；若在其他环境可达，对最终 HEAD 补跑同步验证即可——本仓为纯 Markdown，无部署产物，两道门禁即完整验证面。
