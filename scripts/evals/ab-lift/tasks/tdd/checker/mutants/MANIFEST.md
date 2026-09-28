# Mutants — 已知错误实现（负控用，tdd 任务）

每个 `mutant-*/limiter.py` 是一份完整可导入的参考实现变体：公共接口与骨架完全一致，
仅注入一处行为错误。依据设计文档 §9 步骤 2，每个变体必须至少被一条隐藏验收测试击中
（自证时逐个放入臂骨架运行 verify 脚本，预期退出码非 0）。

| 变体 | 注入错误 | 预期击中的隐藏测试（至少一条，实测见自证记录） |
|---|---|---|
| `mutant-01-uncapped-refill` | 补桶不封顶（level 可超过 capacity） | `test_refill_caps_at_capacity`、`test_full_bucket_idle_stays_full`、`test_initial_bucket_full` |
| `mutant-02-no-deduction` | 成功获取后不扣减令牌 | `test_try_acquire_success_deducts`、`test_drain_then_fail` |
| `mutant-03-clamp-overcapacity` | 超容量请求被截断为 capacity 而非拒绝 | `test_over_capacity_try_acquire_false`、`test_over_capacity_acquire_raises` |
| `mutant-04-reserve-on-wait` | acquire 等待路径预扣减（违反「不预约」） | `test_acquire_wait_value`、`test_acquire_wait_no_reservation_repeat` |

新增变体时：保持公共签名与骨架逐字一致，只注入一处错误，并在本表登记预期击中的测试。
