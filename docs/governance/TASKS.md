# 优化任务池（Optimization Task Pool）

> 治理循环的待办池。每项标注：优先级（P0 高价值 → P3 低）、状态（待办 / 进行 / 完成 / 待确认）、来源轮次。完成后移入对应 Round 记录。

## A 组 — 已完成

- ~~删除 tdd 技能 + 全调用方迁移（ADR-0005）~~ — Round 1 完成，门禁全绿。
- ~~B1: 治理教义落为技能（ADR-0006）~~ — Round 2 完成：improve-architecture 重写为治理战役技能（闭环批次 + §3.5 治理属性信号 + Deletion Test + 待确认外溢 + docs/governance 状态文件）；RESOLVER/AGENTS/README 路由同步；触发评测轮 it.53 通过。
- ~~B2: RESOLVER 架构健康行对齐~~ — Round 2 完成（战役循环语义 + 方案型发现路由说明）。
- ~~C1: README 双语目录树~~ — Round 3 完成：全量树改为目标级段落；新增 `check_no_readme_trees` 门禁防回归。
- ~~C2: README 失实声明~~ — Round 3 完成：dogfood 语言声明修正、#36→#38 引用修正、PRD 路径模式修正。
- ~~C3: AGENTS.md 树压缩~~ — Round 3 完成：退化为目录级（rules/ 保留 checker 强制的文件清单），文件布局交由 File Conventions 表。
- ~~C4: domain.md 过期快照~~ — Round 3 完成：快照替换为约定陈述（多上下文示例树保留，属约定说明非磁盘镜像）。
- ~~C5: writing-skills 消费点~~ — Round 3 完成：§3.5 治理属性信号消费 writing-skills "environment is a source of truth"，规则有了扫描消费方。
- ~~implement 去 TDD 化（ADR-0007）~~ — Round 7 完成（收敛后新增批次，维护者指示驱动）：逐 seam 循环收敛为单一路径「implement + test → refactor-safe pass → typecheck → test → commit」；testability assessment 与 RED→GREEN 删除；全部调用方迁移（RESOLVER ×7 含技能清单行、AGENTS ×4、README 双语 ×8、CONTEXT、story、have-a-try、debug ×3、think ×3）；门禁 it.58 全绿，soft 与基线一致。

## D 组 — 去重 / 矛盾修复（Round 4 完成）

- ~~D1: 上游 PRD 质量检查 ×6~~ — 唯一权威归 entry-protocol Step 4；implement SKILL/REFERENCE、review SKILL 改为指针。
- ~~D2: 一问一答纪律复述~~ — grill/REFERENCE、think/REFERENCE 的近逐字复述改为引用 + 契约指针；SKILL 内保留一行契约语句（技能接口需要）。
- ~~D3: AGENTS↔RESOLVER 孪生段落~~ — entry-protocol 目的段与 engineering-principles 摘要段双方收敛为一行 + 指针（完整定义在 rules 文件自身头部）。
- ~~D4: grill/think 契约前过程性文字~~ — 判断：各技能统一的「标题 → 1-3 行简介 → Outcome Contract」形态属于仓库惯例而非程序性前置（#30 针对的是长过程）；本轮以 D2 的复述修剪解决，不做段落搬移（避免无价值 churn）。
- ~~D5: RESOLVER review Required 过期~~ — 与 review/SKILL.md 对齐（含已提交分支场景）。
- ~~D6: anti-patterns 计数错~~ — twelve → thirteen（列表实为 13 项）。
- ~~D7: CONTEXT.md Authoritative Source 内部重复~~ — Tier 列表合并为一次 + RESEARCH-FORMAT.md 完整契约指针。
- ~~D8: SKILL↔REFERENCE 近逐字复述~~ — story expand→migrate→contract 与 write pre-flight 收敛到 SKILL 单源；improve-architecture 信号枚举已在 Round 2 重写中消除。
- ~~D9: setup-project 技能清单硬编码~~ — 输出模板改为「按安装树列举（排除 rules/）」，不再镜像磁盘技能名。
- **D10 (P3, 待办)** working-principles 提示词双拷贝（AGENTS.md ↔ setup-project 模板）：机制性拷贝属模板设计；可选为 check-docs 加同步校验。低价值，暂缓。
- **D11 (P3, 待确认)** 本仓历史 ADR/CONTEXT.md 语言为英文，与 language.md 要求不一致：README 声明已修正（Round 3）；翻译历史记录属可选项，待维护者决策。

## 待确认（Pending Decisions）

- **tcmsp-168**：环境不可达（DNS/ssh 均失败）。以门禁全绿替代部署验证。若主机实际存在，请在具备网络的环境补验。（Round 0 发现，Round 1 起持续有效）
- **tdd 双门禁能力移除**：需要逐验收标准人工把关的强流程用户失去该选项（ADR-0005 Negative）。若未来有真实需求，以新技能提案走 .out-of-scope/ 复审流程重建。
- **README 语言声明与 ADR 翻译**：C2/D11 需一次决策（翻译历史记录 vs 修正声明）——按第一性原理与 language.md 惯例，倾向：新文档一律中文；历史记录保持原文并在 README 改为准确表述。
