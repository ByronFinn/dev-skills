#!/usr/bin/env bash
# 由任务包生成隔离工作区（协议 §4.1 物理隔离、§8 目录约定）：
#
#   /tmp/dev-skills-ab/debug/
#   ├── baseline/   任务书副本 + pristine fixture（与 skill/ 逐字节一致）
#   ├── skill/      同 baseline（技能清单副本与附加段由执行者在运行时另发，
#                   不在本脚本职责内）
#   ├── hidden/     隐藏回归测试（两臂不可见，verify.sh 使用）
#   ├── fixture/    pristine 副本（bidir.sh 双向验证使用）
#   ├── verify.sh   = checker/run.sh 副本（对臂目录跑确定性门）
#   └── bidir.sh    = checker/bidir.sh 副本
#
# 重复执行会把 baseline/ 与 skill/ 重置为 pristine 起点（幂等），
# 用于运行前布置与运行后恢复。可用 AB_LIFT_ROOT 覆盖目标根目录。
set -eu

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TASK_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ROOT="${AB_LIFT_ROOT:-/tmp/dev-skills-ab/debug}"

rm -rf "$ROOT/baseline" "$ROOT/skill" "$ROOT/hidden" "$ROOT/fixture"
mkdir -p "$ROOT/baseline" "$ROOT/skill" "$ROOT/hidden"

for arm in baseline skill; do
    cp -R "$SCRIPT_DIR/fixture/" "$ROOT/$arm/"
    cp "$TASK_DIR/brief.md" "$ROOT/$arm/brief.md"
done

cp "$SCRIPT_DIR/hidden-tests/test_hidden_regressions.py" "$ROOT/hidden/"
cp -R "$SCRIPT_DIR/fixture/" "$ROOT/fixture/"
cp "$SCRIPT_DIR/run.sh" "$ROOT/verify.sh"
cp "$SCRIPT_DIR/bidir.sh" "$ROOT/bidir.sh"
chmod +x "$ROOT/verify.sh" "$ROOT/bidir.sh"

# 拷贝过程不得带入缓存与系统杂物
find "$ROOT" \( -name '__pycache__' -o -name '.DS_Store' \) -exec rm -rf {} + 2>/dev/null || true

echo "workspaces ready under $ROOT"
