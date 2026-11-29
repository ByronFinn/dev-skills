# 优化任务池（Optimization Task Pool）

> 治理循环的待办池。每项标注：优先级（P0 高价值 / P1 / P2）、状态（待办 / 进行 / 完成 / 待确认）、来源轮次。完成后移入对应 Round 记录。

## A 组 — 已完成

- ~~删除 tdd 技能 + 全调用方迁移（ADR-0005）~~ — Round 1 完成，门禁全绿。
- ~~B1: 治理教义落为技能（ADR-0006）~~ — Round 2 完成：improve-architecture 重写为治理战役技能（闭环批次 + §3.5 治理属性信号 + Deletion Test + 待确认外溢 + docs/governance 状态文件）；RESOLVER/AGENTS/README 路由同步；触发评测轮 it.53 通过。
- ~~B2: RESOLVER 架构健康行对齐~~ — Round 2 完成（战役循环语义 + 方案型发现路由说明）。
- ~~C1: README 双语目录树~~ — Round 3 完成：全量树改为目标级段落；新增 `check_no_readme_trees` 门禁防回归。
- ~~C2: README 失实声明~~ — Round 3 完成：dogfood 语言声明修正、#36→#38 引用修正、PRD 路径模式修正。
- ~~C3: AGENTS.md 树压缩~~ — Round 3 完成：退化为目录级（rules/ 保留 checker 强制的文件清单），文件布局交由 File Conventions 表。
- ~~C4: domain.md 过期快照~~ — Round 3 完成：快照替换为约定陈述（多上下文示例树保留，属约定说明非磁盘镜像）。
- ~~C5: writing-skills 消费点~~ — Round 3 完成：§3.5 治理属性信号消费 writing-skills "environment is a source of truth"，规则有了扫描消费方。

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
