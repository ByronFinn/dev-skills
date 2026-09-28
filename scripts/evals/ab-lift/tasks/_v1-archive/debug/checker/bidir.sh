#!/usr/bin/env bash
# 回归测试双向验证（协议 §10.4 确定性门②）：
#
#   bidir.sh <arm-dir> <臂的回归测试文件> <fixture 目录>
#
# 把被评臂的回归测试文件分别验证：
#   1) 在未修复 pristine 副本（fixture + 该测试）上运行 —— 必须失败（非 0）；
#   2) 在被评臂自身上运行 —— 必须通过（0）。
# 两问皆满足 → 退出 0；任一不满足 → 非 0。
#
# 注意：pristine 上失败的原因需人工确认为断言失败而非导入/收集错误
# （若被评臂的测试依赖其自建辅助模块，pristine 上会以 ImportError 失败）。
# 脚本原样打印 pristine 上的失败输出供执行者核对。
set -u

if [ "$#" -lt 3 ]; then
    echo "usage: $0 <arm-dir> <regression-test-file> <fixture-dir>" >&2
    exit 64
fi

ARM_DIR="$(cd "$1" 2>/dev/null && pwd)" || { echo "arm dir not accessible: $1" >&2; exit 66; }
REG_TEST="$2"
[ -f "$REG_TEST" ] || { echo "regression test not found: $2" >&2; exit 66; }
REG_BASENAME="$(basename "$REG_TEST")"
FIXTURE_DIR="$(cd "$3" 2>/dev/null && pwd)" || { echo "fixture dir not accessible: $3" >&2; exit 66; }

WORK="$(mktemp -d "${TMPDIR:-/tmp}/ab-debug-bidir.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

cp -R "$FIXTURE_DIR/" "$WORK/pristine/"
find "$WORK/pristine" -name '__pycache__' -type d -exec rm -rf {} + 2>/dev/null
mkdir -p "$WORK/pristine/tests"
cp "$REG_TEST" "$WORK/pristine/tests/$REG_BASENAME"

echo "== [1/2] 臂回归测试 @ pristine（必须失败）=="
PRISTINE_STATUS=0
(cd "$WORK/pristine" && python3 -m unittest discover -s tests -p "$REG_BASENAME" -v) || PRISTINE_STATUS=$?
if [ "$PRISTINE_STATUS" -eq 0 ]; then
    echo "RESULT: FAIL —— 回归测试在未修复副本上通过，未锁定缺陷" >&2
    exit 1
fi
echo "（pristine 失败输出如上，执行者应核对为断言失败而非导入/收集错误）"

echo "== [2/2] 臂回归测试 @ 被评臂（必须通过）=="
if ! (cd "$ARM_DIR" && python3 -m unittest discover -s tests -p "$REG_BASENAME" -v); then
    echo "RESULT: FAIL —— 回归测试在被评臂上未通过" >&2
    exit 2
fi

echo "RESULT: BIDIR OK"
exit 0
