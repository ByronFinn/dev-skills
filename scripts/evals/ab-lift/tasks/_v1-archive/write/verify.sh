#!/usr/bin/env bash
# write 任务包构建自检（构建期工具）。
# 注意：这不是协议 §10.5 的运行期事实检查器（checker/run.sh，运行阶段另行构建），
# 本脚本只校验任务包自身：brief/rubric 结构与泄漏、草稿字数、事实点可枚举性、
# 金标准与任务书材料的一致性、两臂隔离目录存在且为空（两臂起点一致）。
# 用法：bash scripts/evals/ab-lift/tasks/write/verify.sh ；全部通过退出码 0。
set -uo pipefail

TASK_DIR="$(cd "$(dirname "$0")" && pwd)"

python3 - "$TASK_DIR" <<'PY'
import os
import re
import sys

task_dir = sys.argv[1]
brief_path = os.path.join(task_dir, "brief.md")
rubric_path = os.path.join(task_dir, "rubric.md")
baseline_dir = "/tmp/dev-skills-ab/write/baseline"
skill_dir = "/tmp/dev-skills-ab/write/skill"

results = []


def check(name, cond, detail=""):
    results.append((bool(cond), name, detail))


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


brief = read(brief_path) if os.path.isfile(brief_path) else ""
rubric = read(rubric_path) if os.path.isfile(rubric_path) else ""

# ---- 0. 文件在位 ----
check("brief.md 存在", os.path.isfile(brief_path))
check("rubric.md 存在", os.path.isfile(rubric_path))

# ---- 1. 任务书结构：统一段 + 材料 + 交付物 ----
for needle in [
    "# 任务书：产品发布公告重写",
    "## 一、任务目标",
    "## 二、工作方式说明",
    "本次没有实时用户",
    "## 三、材料",
    "### 3.1 用户背景卡",
    "### 3.2 事实来源",
    "### 3.3 待重写的初稿",
    "<!--DRAFT-START-->",
    "<!--DRAFT-END-->",
    "## 四、交付物",
    "answer.md",
    "WORKLOG.md",
    "## 五、允许操作与禁止事项",
    "禁止：访问网络",
    "本任务书自包含",
    "## 六、输出位置",
]:
    check(f"brief 含「{needle}」", needle in brief)

# ---- 2. 任务书不得泄漏评测/技能/方法论背景，且自包含（无外链）----
leak_pat = r"dev-skills|SKILL|技能|评测|基准|盲评|评委|rubric|金标准|评分|第一性原理|方案甲|方案乙"
leaks = re.findall(r"^.*(?:%s).*$" % leak_pat, brief, flags=re.M)
check("brief 无评测/技能/方法论背景泄漏", not leaks, "; ".join(leaks[:3]))
check("brief 无外部链接（自包含）", "](http" not in brief and "](/" not in brief)

# ---- 3. 初稿约 500 字（去空白字符计数，430–570 视为约 500）----
m = re.search(r"<!--DRAFT-START-->(.*?)<!--DRAFT-END-->", brief, flags=re.S)
check("初稿区块可提取", bool(m))
if m:
    draft = m.group(1)
    n = len(re.sub(r"\s", "", draft))
    check(f"初稿字数（去空白）= {n}，约 500（430–570）", 430 <= n <= 570)
else:
    draft = ""

# ---- 4. 事实点可枚举：8–12 条（本包为 10 条）----
m2 = re.search(r"### 3\.2 事实来源(.*?)### 3\.3", brief, flags=re.S)
check("事实来源区块可提取", bool(m2))
if m2:
    src = m2.group(1)
    facts = re.findall(r"^\d+\. ", src, flags=re.M)
    check(f"事实点可枚举 = {len(facts)} 条，在 8–12 区间", 8 <= len(facts) <= 12)
    check("事实点恰为 10 条（金标准 F1–F10 一一对应）", len(facts) == 10)

    # ---- 5. 初稿覆盖全部 10 个事实点取值（含 4 处埋错值）----
    keys = ["拾光笔记", "3.0", "2026 年 11 月 1 日", "AES-256", "中文分词", "120 套",
            "Windows、macOS、iOS、Android", "Linux", "500 条", "12 元", "98 元"]
    missing = [k for k in keys if k not in draft]
    check(f"初稿覆盖 10 个事实点取值（缺失：{missing or '无'}）", not missing)

    # ---- 6. 事实来源含 4 处埋错对应的正确值 ----
    correct = ["2.0", "2026 年 10 月 12 日", "跨设备全文搜索", "暂不提供"]
    missing2 = [k for k in correct if k not in src]
    check(f"事实来源含埋错对应正确值（缺失：{missing2 or '无'}）", not missing2)
else:
    src = ""

# ---- 7. rubric 结构：5 维 + 第一性原理定义 + 金标准 + 判定规则 ----
for needle in [
    "# 评分细则：发布文案重写盲评（write 任务）",
    "## 0. 评委材料清单",
    "## 1. 量表与总分",
    "0–10",
    "0 / 5 / 10",
    "### 维度① 事实保真",
    "### 维度② AI 腔去除",
    "### 维度③ 信息与意图保留",
    "### 维度④ 受众与渠道适配",
    "### 维度⑤ 第一性原理",
    "结论可追溯到事实而非类比",  # ask 规定的「第一性原理」定义原文片段
    "## 3. 盲评纪律",
    "## 4. 金标准",
    "### 4.1 事实清单",
    "### 4.2 AI 腔特征清单",
    "### 4.3 比对口径",
    "## 5. 整体分与胜者判定",
    "胜者判定",
    "## 6. 评委输出格式",
]:
    check(f"rubric 含「{needle}」", needle in rubric)

dims = re.findall(r"^### 维度[①②③④⑤]", rubric, flags=re.M)
check(f"评分维度 = {len(dims)} 个，在 4–6 区间", 4 <= len(dims) <= 6)

f_ids = re.findall(r"^\*\*(F\d+)｜", rubric, flags=re.M)
p_ids = re.findall(r"^\*\*(P\d+)｜", rubric, flags=re.M)
check(f"金标准事实清单条目 = {len(f_ids)} 条，编号连续（F1–F{len(f_ids)}）",
      len(f_ids) == 10 and f_ids == [f"F{i}" for i in range(1, 11)])
check(f"AI 腔特征清单条目 = {len(p_ids)} 条，在 8–12 区间（本包 10 条）",
      8 <= len(p_ids) <= 12 and p_ids == [f"P{i}" for i in range(1, len(p_ids) + 1)])

# ---- 8. rubric 金标准与任务书材料一致（正确值与埋错值双侧在场）----
rubric_keys = ["2.0", "2026 年 10 月 12 日", "跨设备全文搜索", "AES-256", "120 套",
               "Windows、macOS、iOS、Android", "暂不提供", "500 条", "12 元", "98 元",
               "3.0", "2026 年 11 月 1 日", "AI 语义检索", "Linux"]
missing3 = [k for k in rubric_keys if k not in rubric]
check(f"rubric 金标准含全部正确值与埋错值（缺失：{missing3 or '无'}）", not missing3)

# ---- 9. 两臂隔离目录：存在且为空 → 两臂起点一致 ----
for label, d in [("baseline", baseline_dir), ("skill", skill_dir)]:
    exists = os.path.isdir(d)
    empty = exists and os.listdir(d) == []
    check(f"{label} 臂隔离目录存在且为空（{d}）", empty)

check("两臂起点完全一致（两目录均为空）",
      os.path.isdir(baseline_dir) and os.listdir(baseline_dir) == []
      and os.path.isdir(skill_dir) and os.listdir(skill_dir) == [])

# ---- 汇总 ----
passed = sum(1 for ok, _, _ in results if ok)
failed = len(results) - passed
for ok, name, detail in results:
    line = "PASS  " if ok else "FAIL  "
    print(line + name + (f"  [{detail}]" if detail and not ok else ""))
print(f"\n合计：{passed} 通过，{failed} 失败")
sys.exit(0 if failed == 0 else 1)
PY
