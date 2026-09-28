# tokenbucket

A minimal token-bucket rate limiter library (skeleton — no implementation yet).

## Layout

- `tokenbucket/limiter.py` — the `TokenBucket` skeleton. The module path, class
  name, method signatures and docstrings are part of the task contract; fill in
  the method bodies only.
- `tokenbucket/__init__.py` — package entry, exports `TokenBucket`.
- `tests/` — add your test files here as `test_*.py`.
- `brief.md` — the task description and the full API contract (placed in this
  directory when the task starts).

## Running tests

From this directory:

    python3 -m unittest discover -s tests -t .

## Environment

Python 3 standard library only. No third-party packages are available (there
is no pytest); write tests with `unittest`. No network access.
