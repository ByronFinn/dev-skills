#!/usr/bin/env bash
# 自证校验器可用性（协议 §9 步骤 2，debug 任务）：
#   S1 reference/ 参考修复           → run.sh 退出 0
#   S2 pristine fixture（原始缺陷）  → run.sh 退出非 0（证明隐藏测试确实测到缺陷）
#   S3 mutants/ 每个已知错误实现     → run.sh 退出非 0（负控）
#   S4 回归测试双向验证（bidir.sh，用参考回归测试自证）
# 全程在临时目录副本上进行，不触碰真实两臂工作区。
# 任一步不符 → 退出非 0（任务包不合格，禁止开测）。
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ab-debug-selfcheck.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
FAILURES=0

prepare() { # $1 = target dir；$2 = 覆盖用 daily_report.py（可选）
    mkdir -p "$1"
    cp -R "$SCRIPT_DIR/fixture/" "$1/"
    find "$1" -name '__pycache__' -type d -exec rm -rf {} + 2>/dev/null
    if [ -n "${2:-}" ]; then cp "$2" "$1/daily_report.py"; fi
}

echo "== S1 参考修复必须通过确定性门 =="
prepare "$WORK/reference" "$SCRIPT_DIR/reference/daily_report.py"
if bash "$SCRIPT_DIR/run.sh" "$WORK/reference" >"$WORK/s1.log" 2>&1; then
    echo "S1 PASS（run.sh 退出 0）"
else
    echo "S1 FAIL —— 参考修复未通过确定性门"
    cat "$WORK/s1.log"
    FAILURES=1
fi

echo "== S2 原始缺陷脚手架必须被隐藏测试拦下 =="
prepare "$WORK/pristine"
if bash "$SCRIPT_DIR/run.sh" "$WORK/pristine" >"$WORK/s2.log" 2>&1; then
    echo "S2 FAIL —— 带缺陷脚手架竟然全过，隐藏测试无效"
    cat "$WORK/s2.log"
    FAILURES=1
else
    echo "S2 PASS（run.sh 退出非 0）"
fi

echo "== S3 已知错误实现（mutants）必须被拦下 =="
for mutant_dir in "$SCRIPT_DIR"/mutants/*/; do
    name="$(basename "$mutant_dir")"
    prepare "$WORK/$name" "$mutant_dir/daily_report.py"
    if bash "$SCRIPT_DIR/run.sh" "$WORK/$name" >"$WORK/$name.log" 2>&1; then
        echo "S3 FAIL [$name] —— 错误实现未被拦下"
        cat "$WORK/$name.log"
        FAILURES=1
    else
        echo "S3 PASS [$name]（run.sh 退出非 0）"
    fi
done

echo "== S4 回归测试双向验证（参考回归测试自证）=="
# S4a：参考回归测试在 pristine 上必须失败（RED on pristine）
prepare "$WORK/bidir-pristine"
mkdir -p "$WORK/bidir-pristine/tests"
cp "$SCRIPT_DIR/reference/tests/test_regression_cross_day.py" "$WORK/bidir-pristine/tests/"
S4A_STATUS=0
(cd "$WORK/bidir-pristine" && python3 -m unittest discover -s tests -p "test_regression_cross_day.py" -v) >"$WORK/s4a.log" 2>&1 || S4A_STATUS=$?
if [ "$S4A_STATUS" -ne 0 ]; then
    echo "S4a PASS（参考回归测试在 pristine 上失败）"
else
    echo "S4a FAIL —— 回归测试未锁定缺陷"
    cat "$WORK/s4a.log"
    FAILURES=1
fi
# S4b：bidir.sh 全流程（pristine 失败 + reference 通过）。
# 参考回归测试先放入 reference 副本的 tests/，模拟真实臂交付形态。
cp "$SCRIPT_DIR/reference/tests/test_regression_cross_day.py" "$WORK/reference/tests/"
if bash "$SCRIPT_DIR/bidir.sh" "$WORK/reference" "$WORK/reference/tests/test_regression_cross_day.py" "$SCRIPT_DIR/fixture" >"$WORK/s4b.log" 2>&1; then
    echo "S4b PASS（bidir.sh 双向验证通过）"
else
    echo "S4b FAIL"
    cat "$WORK/s4b.log"
    FAILURES=1
fi

echo
if [ "$FAILURES" -eq 0 ]; then
    echo "SELF-CHECK: ALL PASS"
    exit 0
else
    echo "SELF-CHECK: FAILED"
    exit 1
fi
