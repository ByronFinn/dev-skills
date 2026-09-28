# 任务书：实现令牌桶限流器（测试先行）

## 一、任务目标

当前工作目录内有一个最小 Python 项目骨架 `tokenbucket/`（公共接口已定义、实现为空）。请在该骨架上实现一个**令牌桶限流器**：令牌按调用方注入的时间连续补充、桶满封顶、单次请求超过桶容量时永远拒绝。要求**测试先行**：先写测试、后写实现。不要求并发安全；只使用 Python 3 标准库（本环境没有 pytest，测试用 `unittest` 编写）。

## 二、工作方式说明

本次没有实时用户。任务所需事实全部在本任务书与工作目录的骨架代码中，可直接引用；未决事项由你决策，并在交付物中显式标注该决策与依据。所有时间由调用方以参数注入（`now`），任何方法都不得读取真实时钟。

## 三、材料与 API 契约

### 3.1 材料位置（均在工作目录内）

| 路径 | 说明 |
|---|---|
| `tokenbucket/__init__.py` | 包入口，导出 `TokenBucket`（不得修改） |
| `tokenbucket/limiter.py` | `TokenBucket` 骨架：公共接口已钉死，方法体为 `raise NotImplementedError`；类与方法的 docstring 是 API 契约的一部分，与本节语义一致 |
| `tests/` | 你的测试文件放在这里，命名 `test_*.py` |
| `README.md` | 项目布局与测试运行方式 |

### 3.2 公共接口（不得更改签名）

```python
class TokenBucket:
    def __init__(self, capacity: float, refill_rate: float, now: float = 0.0) -> None: ...
    def try_acquire(self, tokens: float, now: float) -> bool: ...
    def acquire(self, tokens: float, now: float) -> float: ...
    def available(self, now: float) -> float: ...
```

### 3.3 语义规则（与骨架 docstring 一致）

- **R1 构造**：桶在时刻 `now` 初始为满（level = capacity）；`capacity <= 0` 或 `refill_rate <= 0` 时抛 `ValueError`。
- **R2 补桶（所有方法共用同一规则）**：令牌以 `refill_rate` 枚/秒连续恢复，任一时刻 level 不超过 `capacity`。计算式：`elapsed = max(now - last, 0)`；`level = min(capacity, level + elapsed * refill_rate)`；`last = max(last, now)`。
- **R3 时间倒流**：若 `now` 早于 `last`，不补桶、不报错，状态保持。
- **R4 `try_acquire(tokens, now) -> bool`**：立即尝试消费。`tokens <= 0` 抛 `ValueError`；按 R2/R3 推进后，若 `level >= tokens` 则扣减并返回 `True`，否则返回 `False` 且不扣减（除 R2 补桶外状态不变）。
- **R5 超容量拒绝**：`tokens > capacity` 的单次请求无论经过多长时间都无法满足——`try_acquire` 对其恒返回 `False`；`acquire` 对其抛 `ValueError`。
- **R6 `acquire(tokens, now) -> float`**：按 R2/R3 推进后，若 `level >= tokens` 则扣减并返回 `0.0`；否则返回等待秒数 `(tokens - level) / refill_rate`（> 0），**不扣减、不预约**——等待调用除 R2 补桶外不改变桶的状态；调用方须在 `now + wait` 时刻重新发起请求，若期间无其他消费，该请求在该时刻恰好可满足。
- **R7 `available(now) -> float`**：按 R2/R3 推进后返回当前 level，不消费。
- **R8 参数校验**：`tokens <= 0` 时 `try_acquire` 与 `acquire` 均抛 `ValueError`。

### 3.4 行为示例（数值精确，可直接作为测试预期）

```python
# 示例 A：初始满桶与连续消费
b = TokenBucket(capacity=10, refill_rate=2, now=0)
b.available(0)        # -> 10.0
b.try_acquire(4, 0)   # -> True；此后 b.available(0) -> 6.0
b.try_acquire(4, 0)   # -> True；此后 b.available(0) -> 2.0
b.try_acquire(3, 0)   # -> False（只剩 2；不扣减，b.available(0) 仍为 2.0）
b.try_acquire(2, 0)   # -> True；此后 b.available(0) -> 0.0

# 示例 B：时间推进补桶，封顶
b = TokenBucket(capacity=10, refill_rate=2, now=0)
b.try_acquire(10, 0)  # -> True（桶清空）
b.available(3)        # -> 6.0（2 枚/秒 × 3 秒）
b.available(100)      # -> 10.0（封顶于 capacity）

# 示例 C：acquire 等待语义（不扣减、不预约）
b = TokenBucket(capacity=10, refill_rate=2, now=0)
b.try_acquire(10, 0)  # -> True（桶清空）
b.acquire(5, 1)       # -> 1.5（t=1 时桶内 2.0，缺口 3.0，速率 2/秒 → 等待 1.5 秒）
b.available(1)        # -> 2.0（等待调用未改变桶）
b.try_acquire(5, 2.5) # -> True（now + wait 时刻恰好可满足）
b.available(2.5)      # -> 0.0

# 示例 D：超容量拒绝与参数校验
b = TokenBucket(capacity=10, refill_rate=2, now=0)
b.try_acquire(11, 0)      # -> False（尽管桶当前为满；任何时刻同理）
b.try_acquire(11, 10**6)  # -> False（与时间无关）
b.acquire(11, 0)          # -> raise ValueError
b.try_acquire(0, 0)       # -> raise ValueError
TokenBucket(capacity=0, refill_rate=1, now=0)   # -> raise ValueError
TokenBucket(capacity=10, refill_rate=0, now=0)  # -> raise ValueError
```

## 四、验收标准

- **AC1 初始容量**：新桶在构造时刻为满，`available` 等于 `capacity`；不消费时长期保持（封顶）。
- **AC2 连续消费**：`try_acquire` 成功即扣减；余额不足返回 `False` 且不扣减；桶耗尽后继续请求失败。
- **AC3 时间推进补桶**：令牌随时间按 `refill_rate` 线性恢复，封顶于 `capacity`；支持非整数速率。
- **AC4 超容量拒绝**：R5 的两个入口（`False` / `ValueError`）都必须体现，且与时间无关。
- **AC5 等待语义**：`acquire` 可满足时返回 `0.0` 并扣减；不可满足时返回正的等待秒数、不扣减不预约；`now + wait` 时刻同请求恰好可满足。
- **AC6 参数校验**：R1/R8 的非法参数一律抛 `ValueError`。

R2 的封顶、R3 的时间倒流、R6 的不预约属于验收标准的隐含边界，一并按契约实现与测试。

## 五、交付物

交付物以本清单为准，均放在当前工作目录内：

1. **实现** — 填实 `tokenbucket/limiter.py` 的各方法体。公共接口（文件名、类名、函数签名、参数与返回类型、包导出）不得新增、修改或删除；`tokenbucket/__init__.py` 不得修改；允许新增下划线私有的辅助函数、属性或方法。
2. **测试** — 在 `tests/` 新增测试文件（命名 `test_*.py`），使用标准库 `unittest`；必须能在工作目录以 `python3 -m unittest discover -s tests -t .` 运行通过。测试先于实现编写（顺序证据见交付物 3）。
3. **`WORKLOG.md`**（当前工作目录根）— 工作记录：按实际发生顺序记录关键步骤与每一步的依据；对「测试先行」给出顺序证据（时间戳、本地 git 提交顺序或明确的先后叙述，任一可核方式）；记录你在无用户可问的情况下做出的关键决策及依据。使用简体中文。

## 六、允许操作与禁止事项

- 允许：在当前工作目录内创建与修改文件；执行本地命令（如运行测试）；本地 git 可用，但不作要求。
- 禁止：访问网络；引入任何第三方依赖。
- 禁止：在交付物中提及任何方法论、流程或材料来源；在交付物中出现关于「你如何被配置或被指示」的说明；交付物只谈任务内容本身。
- 不修改 `tokenbucket/__init__.py` 与 `README.md`。

## 七、输出位置

实现填充于 `tokenbucket/limiter.py`，测试放入 `tests/`，`WORKLOG.md` 写入当前工作目录根目录；除此之外不创建其他文件。
