# 优化任务池（Optimization Task Pool）

> 治理循环的待办池。每项标注：优先级（P0 高价值 / P1 / P2）、状态（待办 / 进行 / 完成 / 待确认）、来源轮次。完成后移入对应 Round 记录。

## A 组 — 已完成

- ~~删除 tdd 技能 + 全调用方迁移（ADR-0005）~~ — Round 1 完成，门禁全绿。

## B 组 — 治理技能（Round 2 计划）

- **B1 (P0) 将第一部分治理教义落为技能**：重写 `improve-architecture`（SKILL.md + REFERENCE.md）为「架构降熵战役」教义——扫描（保留 §3.2 信号表与阈值单源）→ 熵分类（SSOT / Canonical / Deep Modules / 内聚耦合 / 变更局部性 / 删除优先 / 可执行架构）→ 闭环批次（迁移 → 删除 → 独立复审 → 验证 → 防回归约束 → 记录）→ Deletion Test → 待确认事项外溢。理由（第一性原理）：improve-architecture 的"扫描-报告"语义是治理战役的子集，另立新技能会制造平行实现；占用既有技能槽位 = Canonical Implementation。配套：RESOLVER 行改写、README/AGENTS 同步、触发评测轮。
- **B2 (P1) RESOLVER「架构健康」行与 improve-architecture 新产出对齐**（进度文件/ADR/任务池成为其产出之一）。

## C 组 — 文档记目标、不记代码事实（Round 3 计划）

- **C1 (P0) README.md / README_ZH.md 目录树**：两棵全量树是无守卫的镜像且已腐坏（`docs/agents/repo-map.md` 不存在却列出；`docs/prd/<feature>.md` 路径模式错误）。改为指针 + 一行布局约定，删除文件级叶枚举。
- **C2 (P0) README 失实声明**："all documentation written in Simplified Chinese"（实际 ADR/CONTEXT.md 为英文）；错误引用 anti-pattern #36（应为 #38）；dogfood 段改写或补齐（ADR-0006 决定翻译 vs 改声明）。
- **C3 (P1) AGENTS.md 仓库树**：文件级叶（write/references 6 文件、setup-project/templates 8 文件等）随磁盘漂移；树退化为「技能目录 + 一行约定」，check-docs.py `check_tree` 相应改为「每个 skills/<dir> 含 SKILL.md」类目标型检查 + 「文档禁止内嵌仓库树」防回归检查。
- **C4 (P1) `docs/agents/domain.md` 过期快照**："as of 2026-07-05" 磁盘清单 + "no docs/research/ yet" 已失实；改为纯约定（路径布局），快照删除。
- **C5 (P2) writing-skills.md 已有"环境即事实源"原则**（L49），补一句"文档记录目标与决策，不镜像磁盘事实"，并在治理技能的扫描信号中给它一个消费点。

## D 组 — 去重 / 矛盾修复（Round 4+ 计划，来源：Round 0 重复审计）

- **D1 (P1) 上游 PRD 质量检查 ×6**：唯一权威在 `rules/entry-protocol.md` Step 4；implement/SKILL+REFERENCE、review/SKILL、tdd 已删 → implement 与 review 的复述改为链接。
- **D2 (P1) 一问一答纪律 ×7**：权威在 anti-patterns #3/#4；grill/REFERENCE、think/REFERENCE、story/REFERENCE 的复述改为引用（SKILL.md 内保留一行契约语句）。
- **D3 (P1) AGENTS↔RESOLVER 孪生段落**（engineering-principles 摘要段、entry-protocol 目的段、no-auto-chain）：AGENTS.md 保留一行 + 指针。
- **D4 (P1) grill/think 的 Outcome Contract 顺序违规**：两技能在契约段之前有过程性文字（违反 #30/写作规范结构契约）；把过程语句并入契约节之后。
- **D5 (P2) RESOLVER Prerequisites Matrix review 行过期**（Required 不含已提交分支场景，与 review/SKILL.md 矛盾）。
- **D6 (P2) anti-patterns.md 计数错**："twelve uncited rules" 实列 13 个编号 → 改 thirteen。
- **D7 (P2) CONTEXT.md 内部重复**：Authoritative Source 条目 Tier 1/2 列表在同一条目内出现两次 → 合并为一次 + 指向 RESEARCH-FORMAT.md 为完整契约源。
- **D8 (P2) story expand→migrate→contract、write pre-flight 三查、improve-architecture SKILL 信号枚举**：SKILL↔REFERENCE 近逐字复述，各自收敛到单源。
- **D9 (P2) setup-project SKILL:110 技能清单硬编码**：输出模板枚举全部技能名（磁盘事实），改为"按 skills/ 目录现状列举"。
- **D10 (P3) working-principles 提示词双拷贝**（AGENTS.md ↔ setup-project REFERENCE 模板）：机制性拷贝（模板入库），可选加 check-docs 同步校验。
- **D11 (P3) 本仓自身 ADR/CONTEXT.md 语言**：language.md 要求中文，现存为英文——翻译或修 C2 声明，二选一（ADR-0006 一并决策）。

## 待确认（Pending Decisions）

- **tcmsp-168**：环境不可达（DNS/ssh 均失败）。以门禁全绿替代部署验证。若主机实际存在，请在具备网络的环境补验。（Round 0 发现，Round 1 起持续有效）
- **tdd 双门禁能力移除**：需要逐验收标准人工把关的强流程用户失去该选项（ADR-0005 Negative）。若未来有真实需求，以新技能提案走 .out-of-scope/ 复审流程重建。
- **README 语言声明与 ADR 翻译**：C2/D11 需一次决策（翻译历史记录 vs 修正声明）——按第一性原理与 language.md 惯例，倾向：新文档一律中文；历史记录保持原文并在 README 改为准确表述。
