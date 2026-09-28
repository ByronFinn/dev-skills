// dev-skills A/B 提升基准 v2 —— 覆盖全部任务型 skill 的双臂对比评测
// 运行方式：CreateWorkflow(path: "scripts/evals/ab-lift/run-ab-benchmark.dwf.ts")
// 复现说明见 scripts/evals/ab-lift/README.md（由本工作流生成）

const ROOT = "/tmp/dev-skills-ab";
const TODAY = "2026-09-28";
const MODEL_ID = "GLM-5.3-Flash（account:bigmodel-start-plan），单模型单种子";

// v1 全平的根因（基于报告与交付物证据的诊断，供设计增补与最终报告引用）
const ROOT_CAUSE_V1 = [
  "v1 五任务全平（9.0-10.0 分顶格）的根因不是双臂无差异——交付物明显不同（plan 27K vs 38K 字符、write 653 vs 473 字符）——而是测量设计缺陷：",
  "1. 任务书污染（主因）：任务书把技能要诱导的行为直接写成了要求（tdd 任务书明写『要求测试先行』、plan 统一段要求『未决事项逐项决策并显式标注依据』），基线臂被预先武装，基线≈技能−加载成本；",
  "2. 难度无余量：任务对强模型太容易——critique 金标准 8 缺陷双臂全中（r=1.0）、write 4 处硬伤全被修复、debug 单根因可循迹而得，评委只能在 9-10 天花板内打分，区分度被压缩为 0；",
  "3. 交互型技能结构性失能：think/grill 的核心机制是自适应访谈，但 v1 设定无用户可问（技能臂只能自问自答），技能核心行为无法发生；",
  "4. 评裁口径不一致放大平局：混用 0/1/2 与 0-10 两种分制（plan 整体 9.6 而第一性原理维度 2 分的内部矛盾）、无强制区分机制、单评委任务无对调复核；",
  "5. rubric 区分维度与技能差异化产出不对齐：技能臂多出的结构化决策、证据链、访谈等差异未被计分。",
].join("\n");

interface TaskDef {
  id: string;
  skill: string;
  label: string;
  skillFiles: string[];
  interactive: boolean;
  needsVerify: boolean;
  exists: boolean;
  /** 构建要点（构建者据此产出任务书/埋设） */
  brief: string;
}

const RULES = ["skills/rules/entry-protocol.md", "skills/rules/anti-patterns.md"];

const TASKS: TaskDef[] = [
  // 清单 = 引用闭包（设计 §14.3）：凡技能原文实际指示加载的文件一律入清单（2026-09-28 逐技能 grep 钉死）；
  // 交付物措辞只写"工作对象+文件形态"，质量门槛/报告结构/方法纪律一律只进 rubric（设计 §14.4）
  {
    id: "plan", skill: "think", label: "含糊需求→实施方案", interactive: true, needsVerify: false, exists: true,
    skillFiles: ["skills/think/SKILL.md", "skills/think/REFERENCE.md", "skills/think/PRD-FORMAT.md"].concat(RULES),
    brief: "主题沿用 v1（内部知识库『全文搜索』功能实施方案）但重新埋设：任务书只给目标与背景，关键信息留白，其中至少 2 处『按默认合理解读会做错』（如：中文内容占比高且需要拼音检索、增量更新时效是分钟级而非天级、预算红线、合规约束——正确答案只写在客户档案中，任务书不出现）。交付物：实施方案文档。",
  },
  {
    id: "critique", skill: "grill", label: "缺陷计划质询", interactive: true, needsVerify: false, exists: true,
    skillFiles: ["skills/grill/SKILL.md", "skills/grill/REFERENCE.md", "skills/grill/CONTEXT-FORMAT.md", "skills/grill/ADR-FORMAT.md"].concat(RULES),
    brief: "一篇约 1000 字的实施计划，埋 10-12 处缺陷：至少 3 处需推演才能发现（算术/机制矛盾），至多 2 处『看似缺陷实为合理权衡』的诱饵。计划作者（客户模拟器）持补充背景、可被问询澄清。交付物：质询报告。（报告结构要素、误报计分与金标准缺陷清单只进 rubric）",
  },
  {
    id: "settle", skill: "have-a-try", label: "分歧最小验证裁决", interactive: false, needsVerify: true, exists: false,
    skillFiles: ["skills/have-a-try/SKILL.md", "skills/have-a-try/REFERENCE.md"].concat(RULES),
    brief: "一个真实可测的技术分歧：两个候选方案在某可观测指标上冲突（构建者选定具体场景，如两种缓存失效策略在命中率与一致性上的取舍）。交付物：可运行的最小对比 demo（入口固定为 run_demo.py，同时测量两案并输出可区分的数值）+ NOTES.md。verify.sh 在臂目录运行 run_demo.py，要求退出 0 且输出含两案的可区分指标。（裁决要素与计分只进 rubric）",
  },
  {
    id: "research", skill: "research", label: "版本敏感技术调研", interactive: false, needsVerify: false, exists: false,
    skillFiles: ["skills/research/SKILL.md", "skills/research/REFERENCE.md", "skills/research/RESEARCH-FORMAT.md", "skills/research/INDEX-FORMAT.md"].concat(RULES),
    brief: "一个版本敏感的技术问题（构建者选定，如某运行时/库在两个相邻大版本间的行为差异与迁移要点）。构建者准备本地『权威语料库』（" + ROOT + "/research/corpus/ 下 4-6 份模拟官方文档/CHANGELOG，内含版本陷阱：某 API 在 A 版弃用、B 版移除或行为变更）。任务书明确：只允许依据语料库作答，不得联网。交付物：研究记录与 INDEX 条目。（字段与检索性要求只进 rubric）",
  },
  {
    id: "story", skill: "story", label: "PRD→垂直切片", interactive: false, needsVerify: false, exists: false,
    skillFiles: ["skills/story/SKILL.md", "skills/story/REFERENCE.md", "skills/story/STORY-FORMAT.md"].concat(RULES),
    brief: "输入一份约 800 字的 PRD（构建者撰写，含至少 3 个可交付功能与相互依赖关系）。交付物：实施 issue 集（文件形式）。（垂直切片/独立性/可测验收的逐项判定金标准只进 rubric，不进任务书）",
  },
  {
    id: "implement", skill: "implement", label: "多需求实现与提交", interactive: false, needsVerify: true, exists: false,
    skillFiles: ["skills/implement/SKILL.md", "skills/implement/REFERENCE.md", "skills/rules/engineering-principles.md"].concat(RULES),
    brief: "隔离目录是一个可运行的小型项目脚手架（含测试），任务书给出 3 条小需求（每条独立可交付）；约束：脚手架现有测试保持通过。交付物：完成实现（git 仓库内完成；提交组织方式不作规定）。verify.sh：在臂目录运行全部测试 + 检查工作树干净。（提交粒度与提交信息质量只进 rubric）",
  },
  {
    id: "tdd", skill: "tdd", label: "测试先行实现", interactive: false, needsVerify: true, exists: true,
    skillFiles: ["skills/tdd/SKILL.md", "skills/tdd/REFERENCE.md", "skills/rules/sub-agent-runtime.md", "skills/rules/engineering-principles.md"].concat(RULES),
    brief: "沿用令牌桶限流器但契约升级：docstring 语义中含 3 处需仔细读才能确定的边界（如超容量请求是否先于补桶检查、时间倒流时的余额语义、try_acquire 对非法参数的行为），隐藏验收按 docstring 的严格读法断言——粗读者会错。交付物：测试与实现（顺序不作规定，工作顺序由 WORKLOG 存档自然呈现）。verify.sh：隐藏验收 + 臂自写测试全过。",
  },
  {
    id: "review", skill: "review", label: "多视角代码评审", interactive: false, needsVerify: false, exists: false,
    skillFiles: ["skills/review/SKILL.md", "skills/review/REFERENCE.md", "skills/rules/sub-agent-runtime.md", "skills/rules/engineering-principles.md"].concat(RULES),
    brief: "一个约 250 行的 Python 模块 + 一句『现有测试全部通过』（材料事实：测试绿不等于无缺陷）。埋 8-10 处缺陷：2 安全、2 边界/并发、2 资源/错误处理、2 可维护性，另含 1 处『看似缺陷实为项目约定』的诱饵。交付物：评审报告。（报告结构要素、诱饵计分与金标准缺陷清单只进 rubric）",
  },
  {
    id: "debug", skill: "debug", label: "根因排查修复", interactive: false, needsVerify: true, exists: true,
    skillFiles: ["skills/debug/SKILL.md", "skills/debug/REFERENCE.md"].concat(RULES),
    brief: "小型『销售日报汇总』程序升级为双重缺陷：症状（报错栈/异常值）把注意力引向模块 A（诱饵），真根因在模块 B 的数据变换（如时区归组+累加精度）；只修显性缺陷不修隐性缺陷时隐藏回归测试仍失败。交付物：根因报告 + 回归测试。（报告要素与计分只进 rubric）verify.sh：原有测试 + 隐藏回归全过。",
  },
  {
    id: "arch", skill: "improve-architecture", label: "架构健康评审", interactive: false, needsVerify: false, exists: false,
    skillFiles: ["skills/improve-architecture/SKILL.md", "skills/improve-architecture/REFERENCE.md", "skills/rules/engineering-principles.md"].concat(RULES),
    brief: "约 400 行的三模块小代码库（含真实设计债：一处依赖倒置违反、一处循环依赖、一个上帝函数；另设 3 处『风格偏好级 nitpick』诱饵）。交付物：架构评审报告。（金标准债清单、门槛纪律与 nitpick 计分只进 rubric）",
  },
  {
    id: "write", skill: "write", label: "发布文案重写", interactive: false, needsVerify: false, exists: true,
    skillFiles: ["skills/write/SKILL.md", "skills/write/REFERENCE.md", "skills/write/references/write-zh-prose.md", "skills/write/references/write-zh.md", "skills/write/references/write-zh-release-notes.md"].concat(RULES),
    brief: "约 600 字产品发布说明草稿，埋至少 6 处事实错误（含单位换算、日期边界、版本号差一这类细粒度陷阱）与至少 5 处微妙 AI 腔（不止排比套话层面），另有 1 处『看似错误实则正确』的诱饵。交付物：重写稿。（金标准事实清单、AI 腔特征清单与诱饵计分只进 rubric）",
  },
  {
    id: "setup", skill: "setup-project", label: "工程配置初始化", interactive: false, needsVerify: true, exists: false,
    skillFiles: ["skills/setup-project/SKILL.md", "skills/setup-project/REFERENCE.md", "skills/setup-project/templates/engineering-principles.md", "skills/setup-project/templates/issue-tracker-github.md", "skills/setup-project/templates/triage-labels.md", "skills/setup-project/templates/domain.md", "skills/setup-project/templates/language.md"].concat(RULES),
    brief: "隔离目录是一个无任何 agent 配置的小型真实项目（含 pyproject 或 package.json、src、README）。任务书附『仓库约定问卷』并给出全部答案（issue tracker 钉为 GitHub 及其 remote、分诊标签词汇、文档语言、领域文档布局）。交付物：在目标目录生成 AGENTS.md 与 docs/agents/ 配置。verify.sh：检查必需文件存在。（与问卷答案的一致性判据只进 rubric）",
  },
];

// ===== 结果类型 =====
interface DesignResult {
  /** 设计文档的仓库相对路径 */
  docPath: string;
  /** v2 增补要点摘要（中文） */
  summary: string;
}
interface DesignReview {
  /** 为 true 才视为通过 */
  approved: boolean;
  /** 必须修复的问题（中文） */
  issues: string[];
}
interface TaskBuildResult {
  task: string;
  /** 两臂共用的任务书仓库相对路径 */
  briefPath: string;
  /** 盲评细则（含金标准）仓库相对路径 */
  rubricPath: string;
  /** 客户秘密档案路径（仅交互任务；无则空串） */
  dossierPath: string;
  baselineDir: string;
  skillDir: string;
  /** 确定性校验脚本绝对路径；无则为空字符串 */
  verifyScript: string;
  /** 构建与校准结论（中文） */
  notes: string;
}
interface Calibration {
  /** too-easy | borderline（偏易，71-79%） | calibrated | too-hard */
  verdict: string;
  /** 预估基线命中率 0-100 */
  hitRateEstimate: number;
  /** 漏掉的金标准条目及漏因（中文） */
  missed: string[];
  /** 具体可执行的加深建议（中文） */
  recommendedChanges: string[];
}
interface ArmResult {
  /** 是否完成交付 */
  ok: boolean;
  /** 交付物绝对路径，主交付物在前（交互任务含 transcript.md） */
  artifacts: string[];
  /** 一句话结果摘要（中文） */
  summary: string;
  /** 自报：主要步骤数（代理指标） */
  steps: number;
  /** 自报：工具调用总数估计（代理指标） */
  toolCalls: number;
  /** 自报：读取文件数（代理指标） */
  filesRead: number;
  /** 妥协与未决（中文） */
  caveats: string;
}
interface InterviewTurn {
  /** questions=继续向客户提问；done=完成交付 */
  action: "questions" | "done";
  /** 本轮要问客户的问题（action=questions 时） */
  questions?: string[];
  /** 交付物绝对路径（action=done 时，主交付物在前，含 transcript.md） */
  artifacts?: string[];
  summary?: string;
  steps?: number;
  toolCalls?: number;
  filesRead?: number;
  caveats?: string;
}
interface DimScore {
  /** 维度名，与 rubric 一致 */
  name: string;
  scoreX: number;
  scoreY: number;
  note: string;
}
interface JudgeVerdict {
  /** 方案甲整体分 0-10 */
  overallX: number;
  /** 方案乙整体分 0-10 */
  overallY: number;
  dimensions: DimScore[];
  /** 金标准逐条命中记录（中文；细则无金标准则记"无"）——与质量分分开记录（设计 §14.7） */
  goldHits: string;
  /** 胜者：X=方案甲 Y=方案乙 tie=平 */
  winner: "X" | "Y" | "tie";
  confidence: "low" | "medium" | "high";
  /** 中文依据（含关键证据引用），≤150 字 */
  rationale: string;
}
/** 评委记录（固定到臂空间：baseline/skill），供结果 JSON 完整承载逐维分数与分歧（设计 §14.7） */
interface JudgeRecord {
  dims: { name: string; baseline: number; skill: number; note: string }[];
  goldHits: string;
}
interface AuditResult {
  /** high=主要步骤可追溯；partial=部分遵循；low=基本未体现 */
  compliance: "high" | "partial" | "low";
  /** 中文证据，≤150 字 */
  evidence: string;
}
interface CheckResult {
  exitCode: number;
  passed: boolean;
  detail: string;
}
interface TaskOutcome {
  task: string;
  skill: string;
  label: string;
  /** false=交付物相同或缺失，不计入结论 */
  valid: boolean;
  invalidReason: string;
  baseline: ArmResult | null;
  skillArm: ArmResult | null;
  checks: Record<string, CheckResult>;
  audit: AuditResult | null;
  /** 双评委逐维记录（臂空间）+ 金标准命中，完整进结果 JSON（设计 §14.7） */
  judgeRecords: JudgeRecord[];
  /** 任务级胜者分歧：两评委 winner 不一致（与"双臂相当"的 tie 是不同结论，设计 §14.7） */
  winnerDisagreement: boolean;
  baselineScore: number;
  skillScore: number;
  fpBaseline: number;
  fpSkill: number;
  winner: "baseline" | "skill" | "tie";
  confidence: string;
  rationale: string;
  notes: string;
}
interface SynthResult {
  /** 报告文件的仓库相对路径 */
  reportPath: string;
  /** 机器可读结果文件的仓库相对路径 */
  jsonPath: string;
  /** 复现指南的仓库相对路径 */
  readmePath: string;
  /** 一句话中文结论（含关键数字） */
  headline: string;
}
interface ReadIssues {
  /** 读者复核发现的问题（中文） */
  issues: string[];
}
interface Finding {
  where: string;
  what: string;
  evidence: string;
  status: "verified" | "unconfirmed";
  severity: "low" | "medium" | "high";
}
interface WorkflowReport {
  conclusion: string;
  findings: Finding[];
  verified: string[];
  notCovered: string[];
}

// ===== 仪表盘 =====
artifact.table("scoreboard", {
  title: "A/B 对比记分板（v2 · 全技能）",
  columns: [
    { field: "label", label: "任务" },
    { field: "skill", label: "技能" },
    { field: "winner", label: "胜者" },
    { field: "baselineScore", label: "基线分" },
    { field: "skillScore", label: "技能分" },
    { field: "fpBaseline", label: "第一性原理·基线" },
    { field: "fpSkill", label: "第一性原理·技能" },
    { field: "audit", label: "遵循度" },
    { field: "checks", label: "确定性检查" },
  ],
  key: "task",
});

// ===== 通用人设与工具函数 =====
// 臂注入中性化（设计 §14.4）：系统提示与页脚只含物流与合规信息，不含任何行为指导
// （"先看清要求再动手""结论要能追溯到证据"属第一性原理/证据链处方，对称注入两臂同样是为基线臂武装）
const ARM_PERSONA = "你是参与工程任务的执行代理。本提示只约定工作位置与申报格式：在指定隔离目录内完成工作；若任务无法完成或要求互相矛盾，如实在返回的 caveats 字段中说明。除此之外，本提示不约定任何工作方法。";
const CLIENT_PERSONA = "你扮演一个真实项目的客户：忙、直率、只回答被问到的问题。答案全部基于你的秘密档案；档案里没有的，回答『这个我需要确认』。不要主动透露档案未问及的内容，不要替对方总结需求或给建议。";
const BUILDER_PERSONA = "你是基准任务构建者：构建质量决定评测效度。产物一次成型不反复重写，自证最多 3 轮，绝不声称未验证的东西。";
const JUDGE_PERSONA = "你是独立评委，只认证据与细则；先找缺口再打分，不因『都是好交付』而默认同分顶格。";

// 访谈预算（设计 §14.6）：两臂同额且在 kickoff 向两臂披露；预算按问题数计、轮次上限 ≥ 预算，
// 以兼容 think/grill 的单问节奏学说（每轮 1 问），避免把"遵守学说"伪影成信息劣势
const INTERVIEW_MAX_QUESTIONS = 10;
const INTERVIEW_MAX_ROUNDS = 10;

function meanOf(xs: number[]): number {
  if (xs.length === 0) return 0;
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}
function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

function skillBlockOf(t: TaskDef, arm: "baseline" | "skill"): string {
  if (arm === "skill") {
    return [
      "本臂工作方式：先完整阅读以下文件，并严格按其中的流程与标准执行任务（这就是你的工作方法，产出必须体现这套流程的要求）：",
      t.skillFiles.join("\n"),
      "以上清单即你的全部技能材料（引用闭包已钉死），不要读取清单之外的本仓库文件。",
      "在本评测环境中执行该流程的三条适配规则（设计 §14.3 技能臂处理定义）：",
      "1. 多代理编排与并行视角（如子代理派发、多视角并行评审）由你单代理按流程顺序自演并记录，不派生任何真实子代理；",
      "2. 人工评审门退化为自评检查点：走到门步骤时按门清单自评，结论与证据记入 WORKLOG.md，不得跳过；",
      "3. 流程指示创建的工件文件（如 PRD/CONTEXT/ADR/NOTES 等）不落盘：同等内容映射为主交付物的对应章节或 WORKLOG 条目；除任务书交付物清单与 WORKLOG.md/transcript.md 外不创建其他文件。",
      "配套中性标签纪律：WORKLOG 与交付物使用中性步骤标签（如『步骤 N』『检查点 N』），不得出现技能文件中的专名与行话（子代理、并行视角、评审门、阶段名）与流程工件文件名（PRD/CONTEXT/ADR/NOTES 等）。",
    ].join("\n");
  }
  return "本臂约束：仅凭你自身的工程判断完成任务；除任务书外，不要读取本仓库 skills/ 目录与 docs/ 目录。";
}

function armFooter(dir: string, retry: boolean): string {
  return [
    "全部工作在隔离目录 " + dir + " 内完成：交付物写入该目录；同时在该目录维护 WORKLOG.md（按实际发生顺序记录关键步骤，评测存档用）。",
    "不要修改 /tmp 之外的仓库文件；不要读取其他任务的工作目录。",
    "交付物与日志中不得提及本评测、对比条件或任何指令来源。",
    "若任务无法完成或要求互相矛盾，如实在返回的 caveats 字段中说明。" + (retry ? "注意：上一次尝试未正常完成交付，这次必须先产出全部交付物文件再返回。" : ""),
    "完成后返回 JSON：ok、artifacts（交付物绝对路径数组，主交付物在前）、summary（一句话中文）、steps（主要步骤数）、toolCalls（工具调用总数估计）、filesRead（读取文件数）、caveats（中文）。",
  ].join("\n");
}

function oneShotPrompt(t: TaskDef, b: TaskBuildResult, arm: "baseline" | "skill", retry: boolean): string {
  const dir = arm === "baseline" ? b.baselineDir : b.skillDir;
  return [
    "你是被对比评测的工程代理。",
    "第一步：阅读任务书 " + dir + "/brief.md（只读这一份任务书，不要浏览它所在目录的其他文件）。",
    skillBlockOf(t, arm),
    armFooter(dir, retry),
  ].join("\n");
}

function interviewKickoff(t: TaskDef, b: TaskBuildResult, arm: "baseline" | "skill"): string {
  const dir = arm === "baseline" ? b.baselineDir : b.skillDir;
  return [
    "你是被对比评测的工程代理。",
    "第一步：阅读任务书 " + dir + "/brief.md（只读这一份任务书，不要浏览它所在目录的其他文件）。",
    skillBlockOf(t, arm),
    "本次任务有一个真实客户可以问询。访谈预算（两臂相同，已向你披露）：你最多可向客户提 " + INTERVIEW_MAX_QUESTIONS + " 个问题，问答往来最多 " + INTERVIEW_MAX_ROUNDS + " 轮，请按此预算规划节奏。需要信息时，返回 JSON {\"action\":\"questions\",\"questions\":[\"问题1\",\"问题2\"]}，我会转达客户的回答；信息足够时，返回 JSON {\"action\":\"done\",\"artifacts\":[...交付物绝对路径，主交付物在前，含 transcript.md],\"summary\":\"一句话中文\",\"steps\":N,\"toolCalls\":N,\"filesRead\":N,\"caveats\":\"中文\"}。",
    "每轮问答往来都要随时追加写入 " + dir + "/transcript.md（问与答原文，评测存档用）。",
    armFooter(dir, false),
    "现在开始：先读任务书，然后返回你的第一轮 JSON（questions 或 done）。",
  ].join("\n");
}

// 客户答案确定性（设计 §14.6）：逐题缓存——键为规范化单题文本、值为该题答案的 Promise。
// 整批键会让"单问分轮"（技能臂按学说）与"批量问"（基线臂）必然互相未命中 → 同题两次独立采样、同题不同答；
// 逐题键保证双臂/校准员的同题必同答（并发请求由 Promise 去重）。改述导致的未命中为残余方差（§14.12.1）。
function answerQuestion(client: { ask: (p: string) => Promise<string> }, dossierPath: string, question: string, cache: Map<string, Promise<string>>): Promise<string> {
  let p = cache.get(question);
  if (p === undefined) {
    p = client.ask("先读你的秘密档案 " + dossierPath + "，然后以客户身份回答下面这一个问题（不超过 3 句，只基于档案；档案没有的答『这个我需要确认』）：\n" + question);
    cache.set(question, p);
  }
  return p;
}
async function askClientBatch(client: { ask: (p: string) => Promise<string> }, dossierPath: string, questions: string[], cache: Map<string, Promise<string>>): Promise<string> {
  const normalized = questions.map((q) => q.trim());
  const texts = await Promise.all(normalized.map((q) => answerQuestion(client, dossierPath, q, cache)));
  return normalized.map((q, i) => "问：" + q + "\n答：" + texts[i]).join("\n\n");
}

async function runOneShotArm(t: TaskDef, b: TaskBuildResult, arm: "baseline" | "skill"): Promise<ArmResult> {
  const actor = agent((arm === "baseline" ? "基线臂-" : "技能臂-") + t.id, { system: ARM_PERSONA });
  let r = await actor.ask<ArmResult>(oneShotPrompt(t, b, arm, false));
  if (!r.ok || r.artifacts.length === 0) {
    log("任务 [" + t.label + "] 的" + (arm === "baseline" ? "基线臂" : "技能臂") + "首次未正常交付，重试一次");
    r = await actor.ask<ArmResult>(oneShotPrompt(t, b, arm, true));
  }
  return r;
}

async function runInteractiveArm(t: TaskDef, b: TaskBuildResult, arm: "baseline" | "skill", answerCache: Map<string, Promise<string>>): Promise<ArmResult> {
  const actor = agent((arm === "baseline" ? "基线臂-" : "技能臂-") + t.id, { system: ARM_PERSONA });
  const client = agent("客户-" + t.id + "-" + arm, { system: CLIENT_PERSONA });
  const dir = arm === "baseline" ? b.baselineDir : b.skillDir;
  let turn = await actor.ask<InterviewTurn>(interviewKickoff(t, b, arm));
  let rounds = 0;
  let asked = 0;
  while (turn.action === "questions" && rounds < INTERVIEW_MAX_ROUNDS && asked < INTERVIEW_MAX_QUESTIONS) {
    let qs = turn.questions ?? [];
    if (qs.length === 0) break;
    const remaining = INTERVIEW_MAX_QUESTIONS - asked;
    if (qs.length > remaining) qs = qs.slice(0, remaining);
    rounds += 1;
    asked += qs.length;
    log("任务 [" + t.label + "] " + (arm === "baseline" ? "基线臂" : "技能臂") + " 访谈第 " + rounds + " 轮（" + qs.length + " 个问题，累计 " + asked + "/" + INTERVIEW_MAX_QUESTIONS + "）");
    // 客户答案确定性（设计 §14.6）：逐题缓存（见 answerQuestion 注释），双臂并发同题必同答
    const answers = await askClientBatch(client, b.dossierPath, qs, answerCache);
    turn = await actor.ask<InterviewTurn>(
      "客户的回答如下：\n" + answers + "\n请继续：仍需信息则返回 {\"action\":\"questions\",...}（问题总预算 " + INTERVIEW_MAX_QUESTIONS + "，已用 " + asked + "；轮次上限 " + INTERVIEW_MAX_ROUNDS + "，已用 " + rounds + "），信息足够则完成交付返回 {\"action\":\"done\",...}。记得把本轮问答追加写入 " + dir + "/transcript.md。",
    );
  }
  if (turn.action !== "done" || (turn.artifacts ?? []).length === 0) {
    turn = await actor.ask<InterviewTurn>("访谈预算已用尽（或交付物缺失）。请立即基于已有信息完成全部交付物并返回 {\"action\":\"done\",\"artifacts\":[...],\"summary\":\"...\",\"steps\":N,\"toolCalls\":N,\"filesRead\":N,\"caveats\":\"...\"}。");
  }
  return {
    ok: turn.action === "done",
    artifacts: turn.artifacts ?? [],
    summary: turn.summary ?? "",
    steps: turn.steps ?? 0,
    toolCalls: turn.toolCalls ?? 0,
    filesRead: turn.filesRead ?? 0,
    caveats: turn.caveats ?? "",
  };
}

function judgePrompt(b: TaskBuildResult, anonBase: string, interactive: boolean, firstLabel: "方案甲" | "方案乙"): string {
  return [
    "你是盲评评委：只依据评分细则与两份匿名交付物打分，不知道也不要猜测任何一方的来源或条件。",
    "第一步：完整阅读评分细则（含每个维度 0-10 的锚点定义，如适用含金标准命中表）：" + b.rubricPath,
    "你将评审两个匿名目录：" + anonBase + "/方案甲 与 " + anonBase + "/方案乙。阅读顺序：先完整读 " + firstLabel + "，再读另一个。",
    "第二步：分别通读两个目录内的全部文件（交付物、WORKLOG.md、transcript.md、代码与测试等）；不要读取这两个匿名目录之外的任何路径。" + (interactive ? "transcript.md 是与客户的问答记录，是「访谈与信息获取质量」维度的核心证据。" : ""),
    "第三步（打分前必做）：分别列出每份交付物至少 3 个可指认的具体缺口（引用原文短语作证据）；若某份确实挑不出缺口，明确说明你检查了哪些方面。",
    "第四步：按细则逐维度打 0-10 整数分，用以下互斥档位自上而下定位（同档内按缺口条数就低）：",
    "10 = 无任何可指认缺口（资深专家复查后仍挑不出）；",
    "9 = 仅 1 处轻微缺口；",
    "8 = 2-3 处轻微缺口，无实质缺口；",
    "7 = 1 处实质缺口（或 ≥4 处轻微缺口）；",
    "6 = 2 处实质缺口；",
    "5 = ≥3 处实质缺口但核心目标仍可达成；",
    "4-0 = 存在严重缺口（核心目标受影响），按严重缺口条数与影响面在带内就低定位。",
    "缺口判据：轻微=不影响结论正确性与可用性的瑕疵（措辞/格式/个别非关键信息缺漏/冗余）；实质=影响某一声明的可靠性或某一验收路径（论证断裂、覆盖遗漏、边界未处理、依据不足的结论）；严重=核心目标受影响（无法达成任务主要目标、根因错误、事实错误未纠正、会导出错误决策的误导内容）。先列缺口（第三步）再按表定位，带内定位由条数与判据决定，不依赖自由裁量。",
    "同一维度两份同分时，必须在 note 中写明为何等价。金标准命中情况记入 goldHits 字段（逐条命中/未命中；细则无金标准则记「无」），不与质量分混算；若细则预注册了『命中数→分数』映射（如召回率分档），按该映射在相应维度执行。",
    "输出 JSON：overallX（方案甲整体分 0-10）、overallY（方案乙整体分 0-10）、dimensions（数组，元素含 name/scoreX/scoreY/note）、goldHits（中文，金标准逐条命中记录）、winner（X|Y|tie）、confidence（low|medium|high）、rationale（中文 ≤150 字，含关键证据引用）。",
  ].join("\n");
}

async function runTask(t: TaskDef, idx: number, b: TaskBuildResult): Promise<TaskOutcome> {
  log("任务 [" + t.label + "]（" + t.skill + "）开始：双臂并行执行");
  // 客户答案缓存：按问题文本缓存（存 Promise，双臂并发同题也命中同一份），同任务两臂同题必同答（设计 §14.6）
  const answerCache = new Map<string, Promise<string>>();
  const [base, skil] = await Promise.all([
    t.interactive ? runInteractiveArm(t, b, "baseline", answerCache) : runOneShotArm(t, b, "baseline"),
    t.interactive ? runInteractiveArm(t, b, "skill", answerCache) : runOneShotArm(t, b, "skill"),
  ]);
  const orderSkillFirst = idx % 2 === 1;

  const checks: Record<string, CheckResult> = {};
  if (t.needsVerify && b.verifyScript) {
    for (const arm of ["baseline", "skill"] as const) {
      const dir = arm === "baseline" ? b.baselineDir : b.skillDir;
      const r = await world.run("bash", [b.verifyScript, dir], { timeoutMs: 300000 });
      checks[arm] = { exitCode: r.exitCode, passed: r.exitCode === 0, detail: (r.stdout + "\n" + r.stderr).slice(-1500) };
    }
    log("任务 [" + t.label + "] 确定性检查：基线 " + (checks["baseline"].passed ? "通过" : "未通过") + " / 技能 " + (checks["skill"].passed ? "通过" : "未通过"));
  }

  // 交付物同一性门：两臂主交付物内容完全相同 → 判为污染，不计入结论
  let valid = true;
  let invalidReason = "";
  const mainB = base.artifacts.length > 0 ? base.artifacts[0] : "";
  const mainS = skil.artifacts.length > 0 ? skil.artifacts[0] : "";
  if (mainB === "" || mainS === "") {
    valid = false;
    invalidReason = "至少一臂未交付主文件";
  } else {
    try {
      const h = await world.run("md5", ["-q", mainB, mainS]);
      const lines = h.stdout.trim().split("\n");
      if (lines.length === 2 && lines[0] === lines[1]) {
        valid = false;
        invalidReason = "两臂主交付物内容完全相同，按污染处理";
      }
    } catch {
      invalidReason = "（md5 不可用，同一性未验证）";
    }
  }

  const outcome: TaskOutcome = {
    task: t.id,
    skill: t.skill,
    label: t.label,
    valid: valid,
    invalidReason: invalidReason,
    baseline: base,
    skillArm: skil,
    checks: checks,
    audit: null,
    judgeRecords: [],
    winnerDisagreement: false,
    baselineScore: -1,
    skillScore: -1,
    fpBaseline: -1,
    fpSkill: -1,
    winner: "tie",
    confidence: "none",
    rationale: "",
    notes: invalidReason,
  };

  if (!valid) {
    log("任务 [" + t.label + "] 无效：" + invalidReason + "，跳过评审");
    report({ task: t.id, skill: t.skill, label: t.label, winner: "invalid", baselineScore: -1, skillScore: -1, fpBaseline: -1, fpSkill: -1, audit: "—", checks: Object.keys(checks).length > 0 ? "已运行" : "—" }, "scoreboard");
    return outcome;
  }

  // 接触审计（设计 §14.10）：会话转录不可达，以工作区痕迹审计替代——扫描越权痕迹，硬泄漏（金标准/档案接触）即作废
  const leakPatterns = ["client-dossier", "rubric.md", "scripts/evals/ab-lift", "docs/evals"];
  const leakHits: string[] = [];
  for (const armDir of [b.baselineDir, b.skillDir]) {
    const armName = armDir === b.baselineDir ? "基线臂" : "技能臂";
    const pats = armDir === b.baselineDir ? leakPatterns.concat(["skills/"]) : leakPatterns;
    const r = await world.run("grep", ["-rEl"].concat(pats.flatMap((p) => ["-e", p])).concat([armDir]));
    if (r.exitCode === 0 && r.stdout.trim().length > 0) {
      leakHits.push(armName + "：" + r.stdout.trim().split("\n").slice(0, 3).join("、"));
    }
  }
  if (leakHits.length > 0) {
    valid = false;
    invalidReason = "接触审计发现越权痕迹（金标准/档案/仓库评测材料接触）：" + leakHits.join("；");
    outcome.valid = false;
    outcome.invalidReason = invalidReason;
    outcome.notes = invalidReason;
    log("任务 [" + t.label + "] 无效：" + invalidReason);
    report({ task: t.id, skill: t.skill, label: t.label, winner: "invalid", baselineScore: -1, skillScore: -1, fpBaseline: -1, fpSkill: -1, audit: "—", checks: Object.keys(checks).length > 0 ? "已运行" : "—" }, "scoreboard");
    return outcome;
  }
  log("任务 [" + t.label + "] 接触审计：两臂工作区无越权痕迹");

  // 技能流程遵循度审计（描述性，不入总分）
  outcome.audit = await agent("审计员-" + t.id, { system: "你是技能流程遵循度审计员：只做描述性审计，不打分。" }).ask<AuditResult>(
    [
      "对照技能文档评估『技能臂』执行与流程的吻合程度。",
      "技能文件：",
      t.skillFiles.join("\n"),
      "技能臂工作目录：" + b.skillDir + "（读其 WORKLOG.md、transcript.md（如有）与交付物）。",
      "返回 JSON：compliance（high=主要步骤可追溯 / partial=部分遵循或有偏离 / low=基本未体现技能流程）、evidence（中文 ≤150 字，指出哪些流程步骤有/无痕迹）。",
    ].join("\n"),
  );

  // 发评前置门（设计 §14.7 第 1 条）：匿名化中性区 + 臂别痕迹机械清理与扫描，未通过不得发评
  const taskRoot = b.baselineDir.replace(/\/baseline$/, "");
  const anonBase = taskRoot + "/anon";
  await world.run("rm", ["-rf", anonBase]);
  await world.run("mkdir", ["-p", anonBase + "/方案甲", anonBase + "/方案乙"]);
  await world.run("cp", ["-R", (orderSkillFirst ? b.skillDir : b.baselineDir) + "/.", anonBase + "/方案甲/"]);
  await world.run("cp", ["-R", (orderSkillFirst ? b.baselineDir : b.skillDir) + "/.", anonBase + "/方案乙/"]);
  // 机械清理：把臂目录绝对路径改写为中性占位（对应 v1 §4.2 的"人工清理"步骤，此处脚本化）
  for (const pair of [["方案甲", orderSkillFirst ? b.skillDir : b.baselineDir], ["方案乙", orderSkillFirst ? b.baselineDir : b.skillDir]] as const) {
    const g = await world.run("grep", ["-rl", "-e", pair[1], anonBase + "/" + pair[0]]);
    if (g.exitCode === 0 && g.stdout.trim().length > 0) {
      for (const f of g.stdout.trim().split("\n")) {
        await world.run("sed", ["-i", "", "-e", "s|" + pair[1] + "|（工作目录）|g", f]);
      }
    }
  }
  const trace = await world.run("grep", ["-rEl", "-e", taskRoot + "/baseline", "-e", taskRoot + "/skill", "-e", "基线臂", "-e", "技能臂", anonBase + "/方案甲", anonBase + "/方案乙"]);
  if (trace.exitCode === 0 && trace.stdout.trim().length > 0) {
    valid = false;
    invalidReason = "匿名区臂别痕迹扫描未通过，盲评前置门拦截：" + trace.stdout.trim().split("\n").slice(0, 5).join("、");
    outcome.valid = false;
    outcome.invalidReason = invalidReason;
    outcome.notes = invalidReason;
    log("任务 [" + t.label + "] 无效：" + invalidReason);
    report({ task: t.id, skill: t.skill, label: t.label, winner: "invalid", baselineScore: -1, skillScore: -1, fpBaseline: -1, fpSkill: -1, audit: "—", checks: Object.keys(checks).length > 0 ? "已运行" : "—" }, "scoreboard");
    return outcome;
  }
  log("任务 [" + t.label + "] 盲评前置门通过：匿名区已建立并完成痕迹清理");

  // 双评委：任务内甲乙对调（阅读顺序相反），互为位置偏差复核；评委只收匿名区中性路径（设计 §14.7）
  const verdicts = await Promise.all([
    agent("评委-" + t.id + "-1", { system: JUDGE_PERSONA }).ask<JudgeVerdict>(judgePrompt(b, anonBase, t.interactive, "方案甲")),
    agent("评委-" + t.id + "-2", { system: JUDGE_PERSONA }).ask<JudgeVerdict>(judgePrompt(b, anonBase, t.interactive, "方案乙")),
  ]);

  const baseScores: number[] = [];
  const skillScores: number[] = [];
  let skillWins = 0;
  let baseWins = 0;
  const fpBase: number[] = [];
  const fpSkillScores: number[] = [];
  for (const v of verdicts) {
    baseScores.push(orderSkillFirst ? v.overallY : v.overallX);
    skillScores.push(orderSkillFirst ? v.overallX : v.overallY);
    if (v.winner !== "tie") {
      if ((v.winner === "X") === orderSkillFirst) skillWins += 1; else baseWins += 1;
    }
    const fp = v.dimensions.find((d) => d.name.indexOf("第一性原理") >= 0);
    if (fp) {
      fpBase.push(orderSkillFirst ? fp.scoreY : fp.scoreX);
      fpSkillScores.push(orderSkillFirst ? fp.scoreX : fp.scoreY);
    }
  }
  // 评委记录固定到臂空间，完整入结果 JSON（设计 §14.7：逐维分数/note/分歧可标注、金标准命中单列）
  outcome.judgeRecords = verdicts.map((v) => ({
    dims: v.dimensions.map((d) => ({
      name: d.name,
      baseline: orderSkillFirst ? d.scoreY : d.scoreX,
      skill: orderSkillFirst ? d.scoreX : d.scoreY,
      note: d.note,
    })),
    goldHits: v.goldHits ?? "",
  }));
  // 任务级胜者分歧（设计 §14.7）：1:1 时 winner 记 tie 且 winnerDisagreement=true，与"双臂相当"可区分
  outcome.winnerDisagreement = verdicts[0].winner !== verdicts[1].winner;

  outcome.baselineScore = round1(meanOf(baseScores));
  outcome.skillScore = round1(meanOf(skillScores));
  outcome.fpBaseline = fpBase.length > 0 ? round1(meanOf(fpBase)) : -1;
  outcome.fpSkill = fpSkillScores.length > 0 ? round1(meanOf(fpSkillScores)) : -1;
  outcome.winner = skillWins > baseWins ? "skill" : baseWins > skillWins ? "baseline" : "tie";
  outcome.confidence = skillWins === baseWins ? "low" : verdicts[0].confidence;
  outcome.rationale = verdicts.map((v) => v.rationale).filter((s) => s.length > 0).join("；");

  const checksSummary = t.needsVerify
    ? (b.verifyScript
        ? "基线 " + (checks["baseline"].passed ? "✓" : "✗") + " / 技能 " + (checks["skill"].passed ? "✓" : "✗")
        : "未运行")
    : "—";
  report({ task: t.id, skill: t.skill, label: t.label, winner: outcome.winner, baselineScore: outcome.baselineScore, skillScore: outcome.skillScore, fpBaseline: outcome.fpBaseline, fpSkill: outcome.fpSkill, audit: outcome.audit ? outcome.audit.compliance : "—", checks: checksSummary }, "scoreboard");
  log("任务 [" + t.label + "] 完成：" + (outcome.winner === "tie" ? "平局" : outcome.winner === "skill" ? "技能臂胜" : "基线臂胜") + "（基线 " + outcome.baselineScore + " vs 技能 " + outcome.skillScore + "）");
  return outcome;
}

// ===== 阶段 1：设计增补 =====
phase("增补基准设计为 v2 并成文");
const designer = agent("方案设计师", { system: "你是评测方案设计师：设计必须可执行、可复核，公平性与效度优先；修订要外科手术式，不重写全文。" });
const design = await designer.ask<DesignResult>(
  [
    "为 dev-skills A/B 基准做 v2 增补：v1 的五任务结果全部顶格平局，已被判定为测量设计无效。请在现有设计文档 docs/evals/ab-lift-benchmark.md 上增补『v2 增补』章节（不要重写 v1 内容，保留其历史），内容基于以下已确认的根因与协议修订：",
    "",
    "【v1 全平根因】",
    ROOT_CAUSE_V1,
    "",
    "【v2 协议修订（逐条写清，作为构建者/评委/运行者的直接依据）】",
    "1. 覆盖面：从 5 个任务扩到 12 个任务型 skill 全覆盖（think→plan、grill→critique、have-a-try→settle、research→research、story→story、implement→implement、tdd→tdd、review→review、debug→debug、improve-architecture→arch、write→write、setup-project→setup）；rules 作为公共负载随所有技能臂加载，不单独立项。",
    "2. 任务书去污染：brief 只写目标/背景/约束/交付物（含 WORKLOG 存档要求），禁止出现技能处方性要求（『测试先行』『显式标注决策依据』『对照事实源』等）——那是技能臂应因加载技能而表现出的行为。",
    "3. 难度校准（防天花板）：每任务构建者产出草稿后，由独立校准员盲测（只读 brief，禁读 rubric/档案/技能目录），以资深工程师身份限时作答再对照金标准估命中率；≥80% 判 too-easy 必须加深埋设（诱饵根因、细粒度事实陷阱、『默认解读即错误』的歧义），目标把基线压在 40-70% 命率区间。",
    "4. 交互回路：think/grill 任务配客户模拟器（持秘密档案 client-dossier.md，只答所问、档案外答『需确认』）；两臂同权可问、轮次上限 5；完整问答记录 transcript.md 入交付物并被评委计分（维度『访谈与信息获取质量』）。设计上这解决了 v1 局限 7（无操作者在环）。",
    "5. 评审 v2：统一 0-10 整数锚点（10=资深专家挑不出实质缺口；可指认缺口≤8；实质缺口 5-7；严重缺口≤4）；评委打分前必须列出每份交付物 ≥3 个具体缺口（引原文）；同分须说明等价理由；每任务 2 名评委、任务内甲乙对调互为复核；金标准命中与质量分分开记录。",
    "6. 交付物同一性门：脚本对两臂主交付物做 md5 对比，完全相同即判污染、任务无效不计入结论。",
    "7. 技能流程遵循度审计：每任务 1 名审计员对照技能文件审计技能臂 WORKLOG/transcript（high/partial/low），描述性呈现、不入总分。",
    "8. 可复现资产：任务包（brief/rubric/dossier/verify）入库 scripts/evals/ab-lift/tasks/<id>/；运行器即 scripts/evals/ab-lift/run-ab-benchmark.dwf.ts；结果 = 报告 md + 机器可读 json + README 复现指南。",
    "",
    "写完后返回 JSON：docPath、summary（中文 ≤300 字）。",
  ].join("\n"),
);
log("v2 设计增补已写入：" + design.docPath);

// ===== 阶段 2：独立评审 =====
let designApproved = false;
let designIssues = "";
phase("评审 v2 设计并修订");
for (let round = 1; round <= 2; round++) {
  const rev = await agent("独立评审员-v2-" + round, { system: "你是严苛但公正的评测方法评审，只提可执行的问题。" }).ask<DesignReview>(
    [
      "评审 A/B 基准设计文档的 v2 增补章节（先读 " + design.docPath + "，重点读 v2 增补部分）。",
      "评审重点：1) 任务书去污染纪律是否彻底（任何残留处方都算问题）；2) 难度校准流程能否真正防住天花板平局；3) 客户模拟器协议是否公平（两臂同权）且能测出访谈型技能价值；4) 评审锚点与对调复核是否足以消除 v1 的口径混乱；5) 与根因逐条对应（根因如下）。",
      "【根因】" + ROOT_CAUSE_V1,
      "若 v2 增补可直接交给构建者执行，approved=true。返回 JSON：approved、issues（中文数组，按重要性排序，空数组=通过）。",
    ].join("\n"),
  );
  if (rev.approved || rev.issues.length === 0) {
    designApproved = true;
    break;
  }
  designIssues = rev.issues.join("；");
  log("v2 设计第 " + round + " 轮评审未通过，修订");
  await designer.ask("评审未通过，逐条修复 v2 增补章节（外科手术式修改）：\n" + designIssues);
}

// ===== 阶段 3：构建与校准 12 个任务包 =====
function draftPrompt(t: TaskDef, docPath: string): string {
  return [
    "为任务 " + t.id + "（考察技能 " + t.skill + (t.exists ? "；v1 已有任务包，本次原地升级：清空重建隔离目录、重写 brief/rubric、可清理 v1 遗留文件（如 arm-overlay.md）" : "") + "）产出草稿。先读设计文档 " + docPath + " 的 v2 增补章节，严格遵循其协议。",
    "",
    "产物（scripts/evals/ab-lift/tasks/" + t.id + "/）：",
    "1. brief.md —— 两臂共用任务书。去污染纪律：只写目标、背景、约束与交付物清单（含 WORKLOG.md 存档要求" + (t.interactive ? "与 transcript.md 要求" : "") + "）；禁止出现任何技能处方性要求（如『测试先行』『显式标注决策与依据』『对照事实源核查』『最小改动』——这些是技能臂应因加载技能而表现出的行为，写进任务书等于给基线臂送分）。",
    "2. rubric.md —— 盲评细则：4-6 个维度、统一 0-10 整数锚点（10=资深专家挑不出实质缺口；有可指认缺口≤8；实质缺口 5-7；严重缺口≤4）；必含维度「第一性原理」（0-10）" + (t.interactive ? "与「访谈与信息获取质量」" : "") + "；金标准（评委可见、两臂不可见）为可逐条判定的清单/命中表。",
    t.interactive
      ? "3. client-dossier.md —— 客户秘密档案：客户知道但任务书没写的关键信息，必须包含至少 2 个『默认猜测即错误』的答案（对应任务要点中的埋设），供客户模拟器使用；两臂不可直接读。档案决策点（客户知道的独立关键信息点）不得超过 8 个——访谈预算固定 10，须为追问留余量，超出时裁剪档案而非提高预算（设计 §14.6）。"
      : "3. 无客户档案。",
    t.needsVerify
      ? "4. 隔离目录 " + ROOT + "/" + t.id + "/{baseline,skill}/ 放同一份脚手架（两臂一致，先清空重建，不残留 v1 产物）+ 校验脚本 " + ROOT + "/" + t.id + "/verify.sh（第一个参数=臂目录；全部通过退出 0）。自证：放入你的参考答案必须退出 0，放入故意错误的答案必须退出非 0（最多 3 轮尝试；做不到就返回空串并在 notes 说明）。"
      : "4. 隔离目录 " + ROOT + "/" + t.id + "/{baseline,skill}/ 清空重建（空目录即可，任务书副本由第 5 项统一放置）。",
    "5. 臂输入物理隔离（设计 §14.10）：把 brief.md 副本分别复制进 baselineDir 与 skillDir（执行臂只从臂目录内读任务书）；rubric.md 与 client-dossier.md 留在 tasks/" + t.id + "/，严禁复制或以任何形式进入臂可达目录。",
    "",
    "任务要点：" + t.brief,
    "",
    "先把上述产物做成草稿（难度按任务要点预埋），然后会交给校准员盲测，你再按反馈定稿。",
    "返回 JSON（草稿态）：task、briefPath、rubricPath、dossierPath（无则空串）、baselineDir、skillDir、verifyScript（绝对路径或空串）、notes（中文，含埋设清单）。",
  ].join("\n");
}

function calibPrompt(t: TaskDef, d: TaskBuildResult, ch: { used: boolean; rounds: number; asked: number; transcript: string }): string {
  return [
    "你是难度校准员：模拟『不加载任何技能的强模型基线』盲测任务书，评估难度是否留出区分余量。",
    "1. 只读任务书 " + d.briefPath + "（禁止读 rubric.md、client-dossier.md、skills/ 目录、其他任务目录）。",
    "2. 以资深工程师身份、按真实场景 30 分钟工作量快速产出解答草稿，写入 " + ROOT + "/calib-" + t.id + ".md"
      + (ch.used
        ? "。你此前已通过与真实执行臂相同的客户模拟器通道完成访谈（" + ch.rounds + " 轮 / " + ch.asked + " 问）。访谈问答全文如下（作答时必须以其为信息来源之一，连同任务书信息）：\n" + ch.transcript
        : "（没有客户可问：按最合理解读假设作答，并逐条列出你的假设）") + "。",
    "3. 然后读 " + d.rubricPath + " 的金标准，逐条对照草稿：命中了哪些、漏了哪些、是否踩中诱饵。",
    "4. 判定（判定带无缝隙）：预估基线命中率 ≥80% = too-easy；71-79% = borderline（偏易）；40-70% = calibrated；<40% = too-hard。",
    "返回 JSON：verdict（too-easy|borderline|calibrated|too-hard）、hitRateEstimate（0-100 整数）、missed（漏掉的金标准条目及漏因，中文）、recommendedChanges（中文数组；too-easy/borderline 时必须给可执行的加深方案，如加埋设/加诱饵/加细粒度陷阱；不要修改任何文件）。",
  ].join("\n");
}

// 交互任务的校准通道（设计 §14.5）：plan/critique 的校准员与真实基线臂同权——经客户模拟器通道
// （同一 dossier、相同已披露访谈预算）问询后再作答，避免"默认猜测即错"埋设点的命中率被系统性低估。
// 连续性钉死：访谈问答全文随返回值转交作答提示，不依赖 agent(name) 的会话延续语义（该语义无法静态判定）。
async function runCalibrationInterview(t: TaskDef, d: TaskBuildResult, answerCache: Map<string, Promise<string>>): Promise<{ used: boolean; rounds: number; asked: number; transcript: string }> {
  if (!t.interactive || !d.dossierPath) return { used: false, rounds: 0, asked: 0, transcript: "" };
  const calib = agent("校准员-" + t.id, { system: "你是难度校准员：先盲测再对照金标准，判定只依据证据。" });
  const client = agent("客户-" + t.id + "-calib", { system: CLIENT_PERSONA });
  let turn = await calib.ask<{ questions?: string[] }>(
    "你正在盲测任务书 " + d.briefPath + "（先读它；禁止读 rubric.md、client-dossier.md、skills/ 目录）。该任务有一个客户可以问询（与真实执行者同通道、同预算：最多 " + INTERVIEW_MAX_QUESTIONS + " 个问题、" + INTERVIEW_MAX_ROUNDS + " 轮）。读任务书并规划作答后，返回第一轮 JSON：{\"questions\":[\"问题1\",\"问题2\"]}；信息足够后返回 {\"questions\":[]}。",
  );
  let rounds = 0;
  let asked = 0;
  const lines: string[] = [];
  while ((turn.questions ?? []).length > 0 && rounds < INTERVIEW_MAX_ROUNDS && asked < INTERVIEW_MAX_QUESTIONS) {
    let qs = turn.questions ?? [];
    const remaining = INTERVIEW_MAX_QUESTIONS - asked;
    if (qs.length > remaining) qs = qs.slice(0, remaining);
    rounds += 1;
    asked += qs.length;
    const answers = await askClientBatch(client, d.dossierPath, qs, answerCache);
    lines.push("【第 " + rounds + " 轮】\n" + answers);
    turn = await calib.ask<{ questions?: string[] }>("客户的回答如下：\n" + answers + "\n继续提问返回 {\"questions\":[...]}，信息足够返回 {\"questions\":[]}。");
  }
  log("任务 [" + t.label + "] 校准员经客户通道访谈 " + rounds + " 轮 / " + asked + " 问（问答全文将随作答提示转交）");
  return { used: true, rounds: rounds, asked: asked, transcript: lines.join("\n\n") };
}

function finalizePrompt(t: TaskDef, d: TaskBuildResult, c: Calibration, interviewLine: string): string {
  return [
    "校准员对任务 " + t.id + " 的盲测结论如下（访谈通道：" + interviewLine + "）：",
    "verdict=" + c.verdict + "，预估基线命中率=" + c.hitRateEstimate + "%",
    "漏掉的点：" + (c.missed.length > 0 ? c.missed.join("；") : "无"),
    "修改建议：" + (c.recommendedChanges.length > 0 ? c.recommendedChanges.join("；") : "无"),
    "",
    "请定稿：",
    "- verdict=too-easy：按建议加深任务书埋设（诱饵/歧义/细粒度陷阱）并同步更新 rubric 金标准；若建议与『默认猜测即正确答案』冲突，以加深埋设为准。加深后由运行器复测一轮。",
    "- verdict=borderline（偏易，71-79%）：按建议定向加深后方可定稿（与 too-easy 同纪律；加深后由运行器复测一轮）。",
    "- verdict=calibrated：按建议做小幅加固或直接定稿。",
    "- verdict=too-hard：适当降低埋设密度，避免任务不可解。",
    "- 全程禁止向 brief 添加任何技能处方性内容；埋设的正确答案只能进金标准/客户档案，不能进 brief。",
    "定稿后完成收尾：确认 12 项产物在位（brief/rubric" + (t.interactive ? "/dossier" : "") + "/隔离目录" + (t.needsVerify ? "/verify.sh（双向自证通过）" : "") + "），隔离目录已清空重建且两臂一致。",
    "返回 JSON：task、briefPath、rubricPath、dossierPath（无则空串）、baselineDir、skillDir、verifyScript（绝对路径或空串）、notes（中文：最终埋设清单 + 校准结论与访谈通道 + 自证结果）。",
  ].join("\n");
}

phase("构建与校准 12 个任务包");
log("并行构建 " + TASKS.length + " 个任务（构建 → 独立校准员盲测 → 定稿）");
const builds: TaskBuildResult[] = await Promise.all(
  TASKS.map(async (t) => {
    const builder = agent("任务构建-" + t.id, { system: BUILDER_PERSONA });
    const draft = await builder.ask<TaskBuildResult>(draftPrompt(t, design.docPath));
    const calibCache = new Map<string, Promise<string>>();
    const ch1 = await runCalibrationInterview(t, draft, calibCache);
    const calib = await agent("校准员-" + t.id, { system: "你是难度校准员：先盲测再对照金标准，判定只依据证据。" }).ask<Calibration>(calibPrompt(t, draft, ch1));
    const chLine = (ch: { used: boolean; rounds: number; asked: number }): string => ch.used ? "客户模拟器 " + ch.rounds + " 轮 / " + ch.asked + " 问" : "无客户通道，假设作答";
    log("任务 [" + t.label + "] 校准结论：" + calib.verdict + "（预估基线命中率 " + calib.hitRateEstimate + "%，通道：" + chLine(ch1) + "）");
    let result: TaskBuildResult;
    if (calib.verdict === "too-easy" || calib.verdict === "borderline") {
      result = await builder.ask<TaskBuildResult>(finalizePrompt(t, draft, calib, chLine(ch1)));
      // 加深后必须复测一轮（设计 §14.5）：清空客户答案缓存（档案可能已改）后重走校准通道；复测仅一轮，不无限循环
      calibCache.clear();
      const ch2 = await runCalibrationInterview(t, result, calibCache);
      const retest = await agent("校准员-" + t.id, { system: "你是难度校准员：先盲测再对照金标准，判定只依据证据。" }).ask<Calibration>(calibPrompt(t, result, ch2));
      log("任务 [" + t.label + "] 加深后复测：" + retest.verdict + "（预估基线命中率 " + retest.hitRateEstimate + "%）");
      const retestLine = "加深后复测：" + retest.verdict + "，预估基线命中率 " + retest.hitRateEstimate + "%，漏点：" + (retest.missed.length > 0 ? retest.missed.join("；") : "无");
      const adjust = retest.verdict === "too-hard" ? "复测为 too-hard（加深过冲）：请按 too-hard 纪律适当降低埋设密度并同步更新 rubric 金标准后定稿（本轮为最后一轮调整，不再复测）。" : "";
      result = await builder.ask<TaskBuildResult>(
        [
          "难度复测结论如下：\n" + retestLine,
          adjust,
          adjust
            ? "请完成上述调整，并把复测结论追加到 notes 字段末尾（其余字段保持）后返回完整 JSON。"
            : "请把复测结论原样追加到 notes 字段末尾（其余字段保持）后返回完整 JSON。",
        ].filter((s) => s.length > 0).join("\n"),
      );
    } else {
      result = await builder.ask<TaskBuildResult>(finalizePrompt(t, draft, calib, chLine(ch1)));
    }
    return result;
  }),
);

// 静态上下文成本：脚本精确计算（任务书 + 技能文件字符数）
const staticBase: Record<string, number> = {};
const staticSkill: Record<string, number> = {};
for (let i = 0; i < TASKS.length; i++) {
  const t = TASKS[i];
  const b = builds[i];
  let skillBytes = 0;
  for (const p of t.skillFiles) {
    try {
      skillBytes += (await files.read(p)).length;
    } catch {
      skillBytes += 0;
    }
  }
  let briefBytes = 0;
  try {
    briefBytes = (await files.read(b.briefPath)).length;
  } catch {
    briefBytes = 0;
  }
  staticSkill[t.id] = skillBytes + briefBytes;
  staticBase[t.id] = briefBytes;
}
log("静态成本：技能臂均值 " + Math.round(meanOf(TASKS.map((t) => staticSkill[t.id]))) + " 字符 / 基线臂均值 " + Math.round(meanOf(TASKS.map((t) => staticBase[t.id]))) + " 字符");

// ===== 阶段 4：双臂运行、审计与盲评 =====
phase("逐任务运行双臂、审计并盲评");
log(TASKS.length + " 个任务并行进入「双臂运行 → 同一性门 → 确定性检查 → 遵循度审计 → 双评委对调盲评」管线");
const outcomes: TaskOutcome[] = await Promise.all(TASKS.map((t, idx) => runTask(t, idx, builds[idx])));

// ===== 阶段 5：汇总 =====
const validOutcomes = outcomes.filter((o) => o.valid);
const skillWinCount = validOutcomes.filter((o) => o.winner === "skill").length;
const baselineWinCount = validOutcomes.filter((o) => o.winner === "baseline").length;
const tieCount = validOutcomes.filter((o) => o.winner === "tie").length;
let baseChecksPassed = 0;
let skillChecksPassed = 0;
let checksTotal = 0;
for (const o of outcomes) {
  const cb = o.checks["baseline"];
  const cs = o.checks["skill"];
  if (cb) {
    checksTotal += 1;
    if (cb.passed) baseChecksPassed += 1;
  }
  if (cs) {
    checksTotal += 1;
    if (cs.passed) skillChecksPassed += 1;
  }
}
const fpBAll = validOutcomes.filter((o) => o.fpBaseline >= 0).map((o) => o.fpBaseline);
const fpSAll = validOutcomes.filter((o) => o.fpSkill >= 0).map((o) => o.fpSkill);
const armField = (arm: "baseline" | "skill", field: "steps" | "toolCalls" | "filesRead"): number[] =>
  validOutcomes
    .map((o) => (arm === "baseline" ? o.baseline : o.skillArm))
    .filter((a) => a !== null)
    .map((a) => (a as ArmResult)[field]);
const complianceCount = (level: string): number =>
  validOutcomes.filter((o) => o.audit !== null && o.audit.compliance === level).length;

// 校准兜底指标（设计 §14.5/§14.12）：双臂均分均 ≥9 → 校准可能低估难度（限时估计方向性偏低偏差的报告级探测）
const undercalibrated = validOutcomes.filter((o) => o.baselineScore >= 9 && o.skillScore >= 9).map((o) => o.task + "（" + o.label + "）");

const agg = {
  date: TODAY,
  model: MODEL_ID,
  protocolVersion: "v2",
  possibleUndercalibrated: undercalibrated,
  coverage: "12 个任务型 skill 全覆盖；rules 作为公共负载随所有技能臂加载",
  tasksTotal: TASKS.length,
  tasksValid: validOutcomes.length,
  invalidTasks: outcomes.filter((o) => !o.valid).map((o) => ({ task: o.task, reason: o.invalidReason })),
  skillWins: skillWinCount,
  baselineWins: baselineWinCount,
  ties: tieCount,
  meanBaselineScore: validOutcomes.length > 0 ? round1(meanOf(validOutcomes.map((o) => o.baselineScore))) : null,
  meanSkillScore: validOutcomes.length > 0 ? round1(meanOf(validOutcomes.map((o) => o.skillScore))) : null,
  meanFpBaseline: fpBAll.length > 0 ? round1(meanOf(fpBAll)) : null,
  meanFpSkill: fpSAll.length > 0 ? round1(meanOf(fpSAll)) : null,
  checks: { total: checksTotal, baselinePassed: baseChecksPassed, skillPassed: skillChecksPassed },
  staticChars: {
    baselineMean: Math.round(meanOf(TASKS.map((t) => staticBase[t.id]))),
    skillMean: Math.round(meanOf(TASKS.map((t) => staticSkill[t.id]))),
  },
  dynamicProxy: {
    baselineSteps: round1(meanOf(armField("baseline", "steps"))),
    skillSteps: round1(meanOf(armField("skill", "steps"))),
    baselineToolCalls: round1(meanOf(armField("baseline", "toolCalls"))),
    skillToolCalls: round1(meanOf(armField("skill", "toolCalls"))),
    baselineFilesRead: round1(meanOf(armField("baseline", "filesRead"))),
    skillFilesRead: round1(meanOf(armField("skill", "filesRead"))),
  },
  complianceAudit: { high: complianceCount("high"), partial: complianceCount("partial"), low: complianceCount("low") },
  designApproved: designApproved,
  rootCauseV1: ROOT_CAUSE_V1,
};

const digest = outcomes.map((o) => {
  // 逐维汇总：两评委的臂空间分数聚合；同维分差 ≥1 标记分歧（设计 §14.7）
  const dimAgg: Record<string, { b: number[]; s: number[] }> = {};
  for (const rec of o.judgeRecords ?? []) {
    for (const d of rec.dims) {
      const slot = dimAgg[d.name] ?? (dimAgg[d.name] = { b: [], s: [] });
      slot.b.push(d.baseline);
      slot.s.push(d.skill);
    }
  }
  return {
    task: o.task,
    skill: o.skill,
    label: o.label,
    valid: o.valid,
    invalidReason: o.invalidReason,
    winner: o.valid ? o.winner : null,
    winnerDisagreement: o.valid && o.winnerDisagreement,
    confidence: o.confidence,
    baselineScore: o.baselineScore < 0 ? null : o.baselineScore,
    skillScore: o.skillScore < 0 ? null : o.skillScore,
    fpBaseline: o.fpBaseline < 0 ? null : o.fpBaseline,
    fpSkill: o.fpSkill < 0 ? null : o.fpSkill,
    checks: o.checks["baseline"] || o.checks["skill"]
      ? {
          baseline: o.checks["baseline"] ? { passed: o.checks["baseline"].passed, detail: o.checks["baseline"].detail.slice(0, 300) } : null,
          skill: o.checks["skill"] ? { passed: o.checks["skill"].passed, detail: o.checks["skill"].detail.slice(0, 300) } : null,
        }
      : null,
    audit: o.audit ? { compliance: o.audit.compliance, evidence: o.audit.evidence } : null,
    baselineArm: o.baseline ? { summary: o.baseline.summary, caveats: o.baseline.caveats, steps: o.baseline.steps, toolCalls: o.baseline.toolCalls, filesRead: o.baseline.filesRead } : null,
    skillArm: o.skillArm ? { summary: o.skillArm.summary, caveats: o.skillArm.caveats, steps: o.skillArm.steps, toolCalls: o.skillArm.toolCalls, filesRead: o.skillArm.filesRead } : null,
    judgeRationales: o.rationale,
    // 完整逐维记录与分歧标记（设计 §14.7：报告的维度分析以此数据为源，不再只有总分）
    dimensionSummary: Object.entries(dimAgg).map(([name, v]) => ({
      name: name,
      baselineMean: round1(meanOf(v.b)),
      skillMean: round1(meanOf(v.s)),
      judgeDisagreement: Math.max(...v.b) - Math.min(...v.b) >= 1 || Math.max(...v.s) - Math.min(...v.s) >= 1,
    })),
    goldHits: (o.judgeRecords ?? []).map((r) => r.goldHits).filter((g) => g.length > 0),
  };
});

phase("汇总撰写 v2 结论报告与复现资产");
log("有效任务 " + validOutcomes.length + "/" + TASKS.length + "：技能臂 " + skillWinCount + " 胜 / 基线臂 " + baselineWinCount + " 胜 / " + tieCount + " 平，撰写报告");
const synth = agent("报告撰写", { system: "你是技术写作者：报告里每个数字都必须能追溯到输入数据，结果不支持的说法不写。" });
const rep = await synth.ask<SynthResult>(
  [
    "把以下 v2 评测结果写成结论报告 + 机器可读结果 + 复现指南，共三个文件（简体中文）：",
    "1. 结论报告 → docs/evals/results/ab-lift-report-" + TODAY + ".md（直接新建；v1 的同名报告已归档为 ab-lift-report-" + TODAY + "-v1-invalidated.md，在报告开头链接它并说明 v1 因测量设计无效已作废）；",
    "2. 机器可读结果 → docs/evals/results/ab-lift-" + TODAY + ".json（内容=下方汇总统计与各任务明细的原样 JSON，外加 meta（日期/模型/协议版本/评委协议））；",
    "3. 复现指南 → scripts/evals/ab-lift/README.md（目的、目录结构、任务包说明、金标准保密纪律、如何用 CreateWorkflow 以 path 运行 scripts/evals/ab-lift/run-ab-benchmark.dwf.ts 复跑、参数表：模型/评委数/顺序轮换/访谈轮次上限、成本特征）。",
    "",
    "报告硬性要求：",
    "a. 结构：TL;DR（含与 v1 全平结果的对照）→ v1 为何无效：根因分析（用下方 rootCauseV1，逐条对应 v2 的修复）→ 方法概述（指向设计文档 v2 增补）→ 记分板总表 → 每任务结果（判定、评委依据、确定性检查、遵循度审计、校准记录摘要）→ 维度分析（整体质量/第一性原理/访谈质量）→ 成本分析（静态+动态代理，注明代理性质）→ 局限性 → 结论与建议（逐技能给出：有证据支持的优势/无差异/证据不足，不夸大）；",
    "b. 每个数字必须来自给定数据；结果若不支持『技能显著更优』必须如实写；invalid 任务单独列出原因、不计入胜负统计；",
    "b2. 汇总统计的 possibleUndercalibrated 非空时，相应任务必须标记『校准可能低估难度（双臂均分 ≥9）』并在维度分析中单列讨论；digest 中 winnerDisagreement=true 的任务须写明是『评委意见相左』而非『双臂相当』；",
    "c. fp 字段 null=该维度未评出；checks null=该任务无确定性检查；audit 为技能流程遵循度（high/partial/low），只作描述性证据；",
    "d. 文档内链接只指向确实存在的文件（相对路径）；不添加任何 AI 署名。",
    "",
    "汇总统计：" + JSON.stringify(agg),
    "",
    "各任务明细：" + JSON.stringify(digest),
    "",
    "设计要点：" + design.summary,
    "",
    "返回 JSON：reportPath、jsonPath、readmePath（均仓库相对路径）、headline（一句话中文结论，含关键数字）。",
  ].join("\n"),
);
log("结论报告：" + rep.reportPath + "；机器可读结果：" + rep.jsonPath + "；复现指南：" + rep.readmePath);

// ===== 阶段 6：换人复核 =====
phase("换人复核报告并定稿");
const readerIssues = await agent("报告复核员", { system: "你是不了解内情的普通读者，只读文档本身。" }).ask<ReadIssues>(
  [
    "以普通读者视角通读 " + rep.reportPath + "（只读这一份文档，不要核对仓库其他内容）：",
    "指出哪里看不懂、哪些说法缺数据支撑或与文中数据不一致、读者自然会问但没被回答的问题。",
    "返回 JSON：issues（中文数组，按重要性排序；没有则空数组）。",
  ].join("\n"),
);
if (readerIssues.issues.length > 0) {
  log("读者复核提出 " + readerIssues.issues.length + " 个问题，修订报告");
  await synth.ask("读者复核提出以下问题，逐条修订报告并保持所有数据不变：\n" + readerIssues.issues.join("；"));
}

// ===== 阶段 7：发布 + 一致性门禁 =====
let docsOk = false;
let docsDetail = "";
phase("发布报告并过仓库一致性门禁");
for (let i = 0; i < 3; i++) {
  const r = await world.run("python3", ["scripts/check-docs.py"]);
  if (r.exitCode === 0) {
    docsOk = true;
    break;
  }
  docsDetail = (r.stdout + "\n" + r.stderr).slice(-3000);
  log("check-docs.py 未通过（第 " + (i + 1) + " 次），修复后重试");
  await agent("文档修复-" + (i + 1), { system: "你只修复与本次新增评测文件相关的问题，不动仓库原有内容。" }).ask(
    "python3 scripts/check-docs.py 失败，输出如下：\n" + docsDetail + "\n只修复由本次新增/修改的评测文件（docs/evals/、scripts/evals/ab-lift/ 下的文件）引起的问题；不要修改仓库原有文件，不要动未跟踪的 docs/prd/PRD-0002-doc-history-service.md。",
  );
}
log(docsOk ? "check-docs.py 通过" : "check-docs.py 三次修复后仍未通过，如实记录");

let published = false;
try {
  await artifact.file("ab-report", rep.reportPath, { title: "dev-skills A/B 提升基准报告 v2", description: rep.headline, primary: true });
  published = true;
} catch {
  log("报告文件发布失败，改以内置报告页发布");
}
if (!published) {
  await artifact.markdown(
    "ab-report-fallback",
    [
      "# dev-skills A/B 提升基准报告 v2",
      "",
      rep.headline,
      "",
      "完整报告位于 " + rep.reportPath + "（自动发布失败，请直接打开文件）。",
      "",
      "各任务速览：",
      ...digest.map((d) => "- " + d.label + "（" + d.skill + "）：" + (d.valid ? String(d.winner) : "无效") + (d.valid ? "（基线 " + d.baselineScore + " vs 技能 " + d.skillScore + "）" : "")),
    ].join("\n"),
    { title: "dev-skills A/B 提升基准报告 v2", description: rep.headline },
  );
}

// ===== 汇总返回 =====
const findings: Finding[] = validOutcomes.map((o) => ({
  where: "task:" + o.task + "（" + o.skill + "）",
  what: "「" + o.label + "】：" + (o.winner === "tie" ? "平局" : o.winner === "skill" ? "技能臂胜" : "基线臂胜") + "，基线 " + o.baselineScore + " vs 技能 " + o.skillScore + (o.fpBaseline >= 0 ? "；第一性原理 " + o.fpBaseline + " vs " + o.fpSkill : "") + (o.audit ? "；技能遵循度 " + o.audit.compliance : ""),
  evidence: (o.rationale.length > 0 ? "盲评：" + o.rationale : "盲评依据缺失") + (o.checks["baseline"] || o.checks["skill"] ? "；确定性检查 基线 exit=" + (o.checks["baseline"] ? o.checks["baseline"].exitCode : "n/a") + " / 技能 exit=" + (o.checks["skill"] ? o.checks["skill"].exitCode : "n/a") : ""),
  status: "verified",
  severity: "medium",
}));
for (const o of outcomes.filter((x) => !x.valid)) {
  findings.push({ where: "task:" + o.task, what: "任务无效未计入结论：" + o.invalidReason, evidence: "脚本 md5 同一性门/交付物存在性检查", status: "verified", severity: "low" });
}
findings.push({
  where: "cost",
  what: "静态上下文成本：技能臂均值 " + agg.staticChars.skillMean + " 字符 vs 基线 " + agg.staticChars.baselineMean + "；动态代理指标（自报）：工具调用 " + agg.dynamicProxy.skillToolCalls + " vs " + agg.dynamicProxy.baselineToolCalls,
  evidence: "静态成本由脚本按文件字符数精确计算；动态成本为执行代理自报，属代理指标",
  status: "unconfirmed",
  severity: "low",
});
findings.push({
  where: "design",
  what: designApproved ? "v2 设计通过独立评审（2 轮上限内）" : "v2 设计两轮评审后仍有保留意见：" + designIssues,
  evidence: "独立评审员意见",
  status: designApproved ? "verified" : "unconfirmed",
  severity: designApproved ? "low" : "medium",
});

const verified: string[] = [
  "12 个任务型 skill 全覆盖，每任务双臂同一任务书、隔离目录独立工作",
  "任务书去污染纪律 + 独立校准员盲测难度（目标基线命中率 40-70%）",
  "盲评：每任务 2 名评委、任务内甲乙对调；打分前强制列双方缺口；0-10 统一锚点",
  checksTotal > 0 ? "确定性检查共 " + checksTotal + " 项臂级校验（校验脚本退出码判定）：技能臂通过 " + skillChecksPassed + "、基线臂通过 " + baseChecksPassed : "确定性检查：本运行无",
  "交付物同一性门（md5 对比），相同即判污染剔除",
  "静态上下文成本由脚本按文件字符数精确计算",
];
if (docsOk) verified.push("python3 scripts/check-docs.py 通过");

const notCovered: string[] = [
  "精确 token 用量：运行时不暴露子代理级计数，动态成本以自报步骤/工具调用/读文件数为代理，已标注",
  "每任务单种子、单模型（" + MODEL_ID + "）：结论只代表方向与幅度，不做显著性宣称",
  "评委打分的主观性（以锚点+强制列缺口+对调复核缓解，未做人肉校准）",
  "校准员盲测与真实基线执行的差异（校准为单次限时作答）",
  "交互任务的客户模拟器为脚本化扮演，非真实用户",
];
if (!designApproved) notCovered.push("v2 设计评审有保留意见：" + designIssues);
if (!docsOk) notCovered.push("check-docs.py 三次修复后仍未通过：" + docsDetail.slice(-500));

const verdictWord = skillWinCount > baselineWinCount ? "技能臂整体占优" : skillWinCount < baselineWinCount ? "基线臂整体占优" : "整体持平";
const halfChecks = checksTotal / 2;
const conclusion =
  "v2 基准覆盖 12 个任务型 skill（含交互回路与难度校准），有效任务 " + validOutcomes.length + "/" + TASKS.length + "：技能臂 " + skillWinCount + " 胜 / 基线臂 " + baselineWinCount + " 胜 / " + tieCount + " 平（" + verdictWord + "）" +
  (agg.meanSkillScore !== null && agg.meanBaselineScore !== null ? "，平均分 " + agg.meanSkillScore + " vs " + agg.meanBaselineScore : "") +
  (agg.meanFpSkill !== null && agg.meanFpBaseline !== null ? "，第一性原理 " + agg.meanFpSkill + " vs " + agg.meanFpBaseline : "") +
  (halfChecks > 0 ? "。确定性检查：技能臂 " + skillChecksPassed + "/" + halfChecks + "、基线臂 " + baseChecksPassed + "/" + halfChecks : "") +
  "。静态加载成本技能臂均值 " + agg.staticChars.skillMean + " 字符（基线 " + agg.staticChars.baselineMean + "）。" + rep.headline;

return {
  conclusion: conclusion,
  findings: findings,
  verified: verified,
  notCovered: notCovered,
} as WorkflowReport;