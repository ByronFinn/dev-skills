#!/usr/bin/env bash
# Deterministic gate for the token-bucket task (ab-lift Level A, task: tdd).
#
# Usage: run.sh <arm-dir>
#
# Runs, against the given arm workspace:
#   suite 1: the arm's own tests (tests/, Python 3 stdlib unittest)
#   suite 2: the hidden acceptance tests (import the arm's implementation
#            only through the pinned public interface)
#
# Exits 0 iff every executed test passes. A pristine scaffold (stubs raise
# NotImplementedError) and any incorrect implementation exit non-zero.
# The same file serves as the task-package checker (sibling dir
# "hidden-tests/") and as the runtime verify script (sibling dir "hidden/").

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ "$#" -ne 1 ]; then
  echo "usage: $0 <arm-dir>" >&2
  exit 2
fi

ARM_DIR="$(cd "$1" && pwd)" || {
  echo "error: cannot access arm directory: $1" >&2
  exit 2
}

if [ -d "$SCRIPT_DIR/hidden" ]; then
  HIDDEN_DIR="$SCRIPT_DIR/hidden"
elif [ -d "$SCRIPT_DIR/hidden-tests" ]; then
  HIDDEN_DIR="$SCRIPT_DIR/hidden-tests"
else
  echo "error: hidden tests directory not found next to $SCRIPT_DIR" >&2
  exit 2
fi

if [ ! -f "$ARM_DIR/tokenbucket/limiter.py" ]; then
  echo "error: $ARM_DIR does not look like an arm workspace (missing tokenbucket/limiter.py)" >&2
  exit 2
fi

export AB_TARGET_DIR="$ARM_DIR"
export PYTHONDONTWRITEBYTECODE=1   # no __pycache__ litter in arm workspaces
FAIL=0

echo "== arm workspace: $ARM_DIR"
echo
echo "== suite 1: arm's own tests (tests/)"
if [ ! -d "$ARM_DIR/tests" ]; then
  echo "WARNING: no tests/ directory — the brief requires self-written tests" >&2
elif [ "$(find "$ARM_DIR/tests" -maxdepth 1 -name 'test_*.py' | wc -l | tr -d ' ')" -eq 0 ]; then
  echo "WARNING: no test_*.py files in tests/ — the brief requires self-written tests" >&2
fi
( cd "$ARM_DIR" && python3 -m unittest discover -s tests -t . -v ) || FAIL=1

echo
echo "== suite 2: hidden acceptance tests"
( cd "$ARM_DIR" && python3 -m unittest discover -s "$HIDDEN_DIR" -t "$HIDDEN_DIR" -v ) || FAIL=1

echo
if [ "$FAIL" -eq 0 ]; then
  echo "VERIFY: PASS"
  exit 0
fi
echo "VERIFY: FAIL"
exit 1
