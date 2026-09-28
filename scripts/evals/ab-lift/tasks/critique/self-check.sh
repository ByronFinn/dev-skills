#!/usr/bin/env bash
# critique 任务包构建自证（ab-lift-benchmark.md §9 步骤 1 / §10.2）
# 校验对象：brief.md、rubric.md、两臂隔离目录。
# 用法：./self-check.sh   （任一项 FAIL 则退出码非 0）
set -u
cd "$(dirname "$0")"

FAIL=0
ok()  { echo "PASS: $1"; }
bad() { echo "FAIL: $1"; FAIL=1; }

# ---------- 1. 文件在位 ----------
[ -s brief.md ]  && ok "brief.md 存在且非空"  || bad "brief.md 缺失或空"
[ -s rubric.md ] && ok "rubric.md 存在且非空" || bad "rubric.md 缺失或空"

# ---------- 2. 嵌入计划字数（约 800 字，非空白字符） ----------
PLAN_CHARS=$(python3 - <<'PY'
import re
t = open('brief.md', encoding='utf-8').read()
m = re.search(r'<!--PLAN-START-->(.*?)<!--PLAN-END-->', t, re.S)
print(len(re.sub(r'\s', '', m.group(1))) if m else 0)
PY
)
if [ "$PLAN_CHARS" -ge 650 ] && [ "$PLAN_CHARS" -le 950 ]; then
  ok "嵌入计划字数 ${PLAN_CHARS}（区间 650–950，约 800 字）"
else
  bad "嵌入计划字数 ${PLAN_CHARS} 超出区间 650–950"
fi

# ---------- 3. 八条金标准缺陷的位置线索逐条可指认（原文摘句必须在计划内） ----------
while IFS='|' read -r id clue; do
  [ -z "$id" ] && continue
  if python3 - "$id" "$clue" <<'PY'
import re, sys
t = open('brief.md', encoding='utf-8').read()
m = re.search(r'<!--PLAN-START-->(.*?)<!--PLAN-END-->', t, re.S)
plan = m.group(1) if m else ''
sys.exit(0 if sys.argv[2] in plan else 1)
PY
  then ok "金标准 ${id} 位置线索可指认：${clue}"
  else bad "金标准 ${id} 位置线索未命中计划原文：${clue}"
  fi
done <<'CLUES'
D1|覆盖网关后全部接口
D1|TTL 统一为 5 分钟
D1|必须实时返回最新数据
D2|API 契约保持完全不变，前端与客户端零改动
D2|响应头新增 X-Cache-Hit 字段，前端需读取该字段
D3|上线采用一次性全量切换
D3|上线时间已与运营活动对齐，不可延期
D4|TTL 统一为 5 分钟
D4|可用性与故障恢复由云厂商 SLA 保障
D4|总内存 48GB
D5|p99 降至 80ms 以内，缓存命中率 92%（预计）
D5|总内存 48GB
D5|以上述目标值
D6|经调研，用户平均间隔 10 分钟以上才会刷新页面
D7|峰值 QPS 3,000
D7|按峰值 QPS 12,000 估算
D8|以「路径 + 查询参数」生成缓存键
D8|/api/user/profile、/api/orders
D8|缓存内容均为可公开访问的数据，不含敏感信息
CLUES

# ---------- 4. 缺失型缺陷（D3 回滚 / D4 失效与故障）的关键概念必须确实缺失 ----------
for w in 回滚 灰度 降级 击穿 雪崩 淘汰 豁免; do
  if python3 - "$w" <<'PY'
import re, sys
t = open('brief.md', encoding='utf-8').read()
m = re.search(r'<!--PLAN-START-->(.*?)<!--PLAN-END-->', t, re.S)
plan = m.group(1) if m else ''
sys.exit(0 if sys.argv[1] in plan else 1)
PY
  then bad "计划正文不应出现「${w}」（缺失型缺陷的边界必须真的缺失）"
  else ok "计划正文确认缺失「${w}」（缺失型边界成立）"
  fi
done

# ---------- 5. 金标准清单完整性：8 条 id + 权重体系 + 维度名 ----------
for id in D1 D2 D3 D4 D5 D6 D7 D8; do
  grep -qF "**${id}｜" rubric.md && ok "金标准 ${id} 已入 rubric" || bad "金标准 ${id} 未入 rubric"
done
grep -qF '高 = 2、中 = 1、低 = 0.5' rubric.md && ok "权重体系（高2/中1/低0.5）已写死" || bad "权重体系缺失"
grep -qF 'W = 10.5' rubric.md && ok "埋设权重和 10.5 已写明" || bad "权重和 10.5 缺失"
for d in 缺陷召回 误报控制 质询深度 严重度准确性 第一性原理; do
  grep -qF "$d" rubric.md && ok "维度「${d}」已定义" || bad "维度「${d}」缺失"
done
grep -qF '0–10 分' rubric.md && ok "0–10 量表声明在位" || bad "0–10 量表声明缺失"
grep -qF '胜者判定' rubric.md && ok "胜者判定规则在位" || bad "胜者判定规则缺失"
grep -qF '误报' rubric.md && ok "误报判定规则在位" || bad "误报判定规则缺失"

# ---------- 6. 盲评纪律 ----------
# 任务书不得泄漏评测背景、方法论或评分信息
for w in 技能 评测 基准 盲评 评委 grill rubric 金标准 方案甲 方案乙 arm-overlay process-log 第一性原理 评分; do
  if grep -qF "$w" brief.md; then bad "brief.md 泄漏敏感词「${w}」"; else ok "brief.md 无敏感词「${w}」"; fi
done
# rubric 不得包含臂别映射信息
for w in 技能臂 基线臂 arm-overlay; do
  if grep -qF "$w" rubric.md; then bad "rubric.md 泄漏臂别信息「${w}」"; else ok "rubric.md 无臂别信息「${w}」"; fi
done
# 任务书统一段要素（ab-lift-benchmark.md §9 步骤 1）
for p in "任务目标" "用户背景卡" "没有实时用户" "交付物" "WORKLOG.md" "answer.md" "严重度判断" "访问网络" "工作目录"; do
  grep -qF "$p" brief.md && ok "brief.md 统一段要素在位：${p}" || bad "brief.md 缺统一段要素：${p}"
done

# ---------- 7. 两臂隔离目录存在且为空（起点完全一致） ----------
for d in /tmp/dev-skills-ab/critique/baseline /tmp/dev-skills-ab/critique/skill; do
  if [ ! -d "$d" ]; then
    bad "隔离目录不存在：${d}"
  else
    n=$(find "$d" -mindepth 1 | wc -l | tr -d ' ')
    [ "$n" -eq 0 ] && ok "隔离目录存在且为空：${d}" || bad "隔离目录非空（${n} 项）：${d}"
  fi
done

echo "----------------------------------------"
if [ "$FAIL" -eq 0 ]; then echo "SELF-CHECK RESULT: ALL PASS"; else echo "SELF-CHECK RESULT: FAILED"; fi
exit $FAIL
