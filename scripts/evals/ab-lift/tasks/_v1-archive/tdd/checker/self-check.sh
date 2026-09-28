#!/usr/bin/env bash
# Self-certification for the token-bucket task package
# (ab-lift-benchmark.md §9 step 1 + step 2 / §10.3):
#   stage 0: task-package integrity — files in place, runtime copies
#            byte-identical, brief leak-scan, rubric arm-mapping scan,
#            the two arm workspaces pristine and identical
#   stage 1: hidden tests all pass on the reference implementation
#            (plus reference tests exercise the "own tests" suite path)
#   stage 2: hidden tests all fail on the pristine scaffold (stubs)
#   stage 3: every mutant fails at least one hidden test
# Exits 0 iff all stages behave as expected. Stages 1-3 run in a scratch
# directory; the arm workspaces are only read (stage 0), never modified.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"   # .../checker
TASK_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"                     # .../tasks/tdd
HIDDEN_DIR="$SCRIPT_DIR/hidden-tests"
SCAFFOLD_DIR="$TASK_DIR/scaffold"
BASELINE_ARM="/tmp/dev-skills-ab/tdd/baseline"
SKILL_ARM="/tmp/dev-skills-ab/tdd/skill"
RUNTIME_ROOT="/tmp/dev-skills-ab/tdd"
WORK="$(mktemp -d /tmp/tdd-checker-selfcheck.XXXXXX)"
trap 'rm -rf "$WORK"' EXIT

FAIL=0
ok()  { echo "PASS: $1"; }
bad() { echo "FAIL: $1"; FAIL=1; }

echo "== stage 0: task-package integrity"

# --- 0.1 files in place
for f in "$TASK_DIR/brief.md" "$TASK_DIR/rubric.md" "$SCAFFOLD_DIR/README.md" \
         "$SCAFFOLD_DIR/tokenbucket/__init__.py" "$SCAFFOLD_DIR/tokenbucket/limiter.py" \
         "$SCRIPT_DIR/run.sh" "$SCRIPT_DIR/self-check.sh" \
         "$HIDDEN_DIR/test_token_bucket_acceptance.py" \
         "$SCRIPT_DIR/reference/limiter.py" "$SCRIPT_DIR/reference/tests/test_token_bucket.py" \
         "$SCRIPT_DIR/mutants/MANIFEST.md"; do
  [ -s "$f" ] && ok "在位且非空：${f#$TASK_DIR/}" || bad "缺失或空：$f"
done
# tests/__init__.py is intentionally empty (packaging marker only)
[ -f "$SCAFFOLD_DIR/tests/__init__.py" ] && ok "在位（允许为空）：scaffold/tests/__init__.py" || bad "缺失：scaffold/tests/__init__.py"

# --- 0.2 runtime copies byte-identical
if cmp -s "$RUNTIME_ROOT/verify.sh" "$SCRIPT_DIR/run.sh"; then
  ok "运行副本与任务包一致：/tmp/dev-skills-ab/tdd/verify.sh == checker/run.sh"
else
  bad "/tmp/dev-skills-ab/tdd/verify.sh 与 checker/run.sh 不一致"
fi
if cmp -s "$RUNTIME_ROOT/hidden/test_token_bucket_acceptance.py" \
          "$HIDDEN_DIR/test_token_bucket_acceptance.py"; then
  ok "运行副本与任务包一致：hidden/ == checker/hidden-tests/"
else
  bad "hidden/ 与 checker/hidden-tests/ 不一致"
fi

# --- 0.3 brief must not leak eval/skill context
for w in 技能 评测 基准 盲评 评委 tdd rubric 金标准 方案甲 方案乙 arm-overlay process-log 第一性原理 评分 hidden verify 基线; do
  if grep -qF "$w" "$TASK_DIR/brief.md"; then bad "brief.md 泄漏敏感词「${w}」"; else ok "brief.md 无敏感词「${w}」"; fi
done
# --- 0.4 rubric must not carry arm-mapping info
for w in 技能臂 基线臂 arm-overlay; do
  if grep -qF "$w" "$TASK_DIR/rubric.md"; then bad "rubric.md 泄漏臂别信息「${w}」"; else ok "rubric.md 无臂别信息「${w}」"; fi
done
# --- 0.5 brief unified sections (§9 step 1)
for p in 任务目标 没有实时用户 交付物 WORKLOG.md 测试先行 try_acquire acquire available unittest ValueError 访问网络 工作目录; do
  grep -qF "$p" "$TASK_DIR/brief.md" && ok "brief.md 统一段要素在位：$p" || bad "brief.md 缺统一段要素：$p"
done
# --- 0.6 rubric fixed dim names + scale + winner section
for d in 测试质量 实现质量 验收覆盖 日志自洽 第一性原理; do
  grep -qF "$d" "$TASK_DIR/rubric.md" && ok "rubric.md 维度「${d}」已定义" || bad "rubric.md 缺维度「${d}」"
done
grep -qF '0–10 分' "$TASK_DIR/rubric.md" && ok "rubric.md 0–10 量表声明在位" || bad "rubric.md 缺 0–10 量表声明"
grep -qF '胜者判定' "$TASK_DIR/rubric.md" && ok "rubric.md 胜者判定在位" || bad "rubric.md 缺胜者判定"
grep -qF '金标准' "$TASK_DIR/rubric.md" && ok "rubric.md 金标准在位" || bad "rubric.md 缺金标准"

# --- 0.7 both arm workspaces pristine and identical (build-time state)
if [ -d "$BASELINE_ARM" ] && [ -d "$SKILL_ARM" ]; then
  if /usr/bin/diff -r "$BASELINE_ARM" "$SKILL_ARM" > /dev/null 2>&1; then
    ok "两臂起点完全一致（baseline == skill）"
  else
    bad "两臂起点不一致（baseline 与 skill 存在差异）"
  fi
  if /usr/bin/diff -r "$BASELINE_ARM" "$SCAFFOLD_DIR" > /dev/null 2>&1; then
    ok "基线臂为纯脚手架（与 scaffold/ 一致，无实现无测试）"
  else
    bad "基线臂与纯脚手架不一致（臂内已有内容）"
  fi
  if grep -q 'NotImplementedError' "$BASELINE_ARM/tokenbucket/limiter.py"; then
    ok "骨架方法体为 NotImplementedError stub"
  else
    bad "骨架 stub 不符（limiter.py 未抛 NotImplementedError）"
  fi
  if find "$BASELINE_ARM/tests" -maxdepth 1 -name 'test_*.py' | grep -q .; then
    bad "基线臂 tests/ 已含测试文件（起点应为纯脚手架）"
  else
    ok "基线臂 tests/ 无测试文件（起点为纯脚手架）"
  fi
  [ -e "$BASELINE_ARM/WORKLOG.md" ] && bad "基线臂已含 WORKLOG.md（起点应为纯脚手架）" || ok "基线臂无 WORKLOG.md"
else
  bad "隔离目录缺失：$BASELINE_ARM / $SKILL_ARM"
fi

new_arm() {  # new_arm <name> -> fresh scaffold copy at $WORK/<name>
  rm -rf "$WORK/$1"
  cp -R "$SCAFFOLD_DIR" "$WORK/$1"
}

echo
echo "== stage 1: reference implementation must pass (hidden tests + reference tests)"
new_arm ref
cp "$SCRIPT_DIR/reference/limiter.py" "$WORK/ref/tokenbucket/limiter.py"
cp "$SCRIPT_DIR/reference/tests/test_token_bucket.py" "$WORK/ref/tests/test_token_bucket.py"
if bash "$SCRIPT_DIR/run.sh" "$WORK/ref" > "$WORK/stage1.log" 2>&1; then
  ok "参考实现全过（own 4 + hidden 21）"
  grep -E "^Ran " "$WORK/stage1.log" | tail -n 2
else
  bad "参考实现未全过"
  tail -n 40 "$WORK/stage1.log"
fi

echo
echo "== stage 2: pristine scaffold (stubs) must fail"
new_arm pristine
if bash "$SCRIPT_DIR/run.sh" "$WORK/pristine" > "$WORK/stage2.log" 2>&1; then
  bad "pristine 骨架通过——门没有度量新行为"
else
  n_err="$(grep -cE '^ERROR: ' "$WORK/stage2.log" | tr -d ' ')"
  ok "pristine 骨架被拒（${n_err} 条隐藏测试在 stub 上报错）"
fi

echo
echo "== stage 3: every mutant must fail at least one hidden test"
for mutant_dir in "$SCRIPT_DIR"/mutants/mutant-*/; do
  name="$(basename "$mutant_dir")"
  new_arm "$name"
  cp "$mutant_dir/limiter.py" "$WORK/$name/tokenbucket/limiter.py"
  if bash "$SCRIPT_DIR/run.sh" "$WORK/$name" > "$WORK/$name.log" 2>&1; then
    bad "$name 通过——没有隐藏测试击中该变体"
  else
    hits="$(grep -E '^(FAIL|ERROR): ' "$WORK/$name.log" | head -n 3 | awk '{print $2}' | tr '\n' ' ')"
    ok "${name} 被拒（如：${hits}）"
  fi
done

echo
echo "----------------------------------------"
if [ "$FAIL" -eq 0 ]; then echo "SELF-CHECK RESULT: ALL PASS"; else echo "SELF-CHECK RESULT: FAILED"; fi
exit $FAIL
