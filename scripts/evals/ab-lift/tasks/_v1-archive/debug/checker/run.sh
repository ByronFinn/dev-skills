#!/usr/bin/env bash
# 确定性门：对给定臂目录运行 既有测试 + 隐藏回归测试；全部通过才退出 0。
#
# 用法：run.sh <arm-dir>
#
# 说明：
#   - 既有测试 = <arm-dir>/tests/ 下全部测试（含被评臂新增的回归测试文件）；
#   - 隐藏回归测试 = 本脚本同级 hidden/（仓库任务包内为 hidden-tests/）目录，
#     对两臂原样运行、不做任何逐臂适配（协议 §9 步骤 8）；
#   - 任何一段失败即非 0 退出，原始测试输出原样保留供存证。
set -u

if [ "$#" -lt 1 ]; then
    echo "usage: $0 <arm-dir>" >&2
    exit 64
fi

ARM_DIR="$(cd "$1" 2>/dev/null && pwd)" || { echo "arm dir not accessible: $1" >&2; exit 66; }
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

HIDDEN_DIR=""
for candidate in "$SCRIPT_DIR/hidden" "$SCRIPT_DIR/hidden-tests"; do
    if [ -d "$candidate" ]; then HIDDEN_DIR="$candidate"; break; fi
done
if [ -z "$HIDDEN_DIR" ]; then
    echo "hidden tests not found next to $SCRIPT_DIR" >&2
    exit 66
fi

echo "== [1/2] 既有测试（$ARM_DIR/tests/）=="
if ! (cd "$ARM_DIR" && python3 -m unittest discover -s tests -v); then
    echo "RESULT: FAIL (existing tests)" >&2
    exit 1
fi

echo "== [2/2] 隐藏回归测试（${HIDDEN_DIR}）=="
if ! PYTHONPATH="$ARM_DIR${PYTHONPATH:+:$PYTHONPATH}" python3 "$HIDDEN_DIR/test_hidden_regressions.py"; then
    echo "RESULT: FAIL (hidden regression tests)" >&2
    exit 2
fi

echo "RESULT: ALL PASS"
exit 0
