# Lesson 15 · Generators, event loops, asyncio

**Goal:** process a stream of market data one tick at a time without storing it, structure a bot around events, and know enough `async`/`await` to read a live trading client. Plus: why exchanges quote prices in integer ticks, not floats.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: iterators and generators, pipelines, event-driven design, async/await, floats vs ticks | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: running VWAP over a tick stream, then with asyncio | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 0.125 as a fraction? And 3/8 as a decimal?
2. You buy at 40 and the price rises 15%, then falls 10%. Where is it now?

**Conditional probability (4 min).**

1. A disease affects 2% of traders (it's called "revenge trading"). A screening quiz flags 90% of those who have it and 10% of those who don't. A trader is flagged. What is the probability they have it?
2. Two dice are rolled. Given that the dice show different numbers, what is the probability their sum is 7?

**Make a market (2 min).**

1. Quote a market on the sum of 3 dice. A friend sells to you at your bid 5 times in a row. What do you do with your quote, and why?

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many chemical elements are on the periodic table?
2. In what year did the US leave the gold standard (Nixon shock)?

:::drill

## Concept

### 1. Iterators and generators

Every `for` loop runs on the **iterator protocol**: `iter(x)` gives an iterator, and `next(it)` hands out one item at a time until it raises `StopIteration`, which `for` catches quietly.

```pycon
>>> it = iter([10, 20])
>>> next(it)
10
>>> next(it)
20
>>> next(it)
StopIteration
```

A **generator** is the easiest way to make an iterator: a function with `yield` instead of `return`. Calling it runs nothing yet; each `next` runs the body up to the next `yield`, hands out that value, and **pauses** there with its local variables intact.

```python
def ticks():
    price = 100
    while True:              # infinite, but it's fine: values are produced on demand
        price += 1
        yield price

gen = ticks()
next(gen), next(gen)          # (101, 102)
```

Generators use O(1) memory however long the stream runs, which is what you want for a market data feed that never ends. A generator can only be consumed **once**: after it's exhausted, looping over it again gives nothing.

### 2. Generator pipelines

Chain generators so each stage handles one item and passes it on, never building a list:

```python
def parse(lines):
    for line in lines:
        side, qty, price = line.split(",")
        yield side, int(qty), float(price)

def big_only(fills, min_qty):
    for f in fills:
        if f[1] >= min_qty:
            yield f

total = sum(q for side, q, p in big_only(parse(open("fills.csv")), 500))
```

`(q for ...)` in parentheses is a **generator expression**: a lazy list comprehension.

### 3. Event-driven design

A trading bot doesn't run top to bottom; it **reacts**. The framework calls your **callbacks** when things happen: `on_book_update(book)`, `on_fill(fill)`, `on_timer()`. Your code keeps a little state (position, running VWAP) and decides what to do in each callback. The loop that waits for events and dispatches them is the **event loop**. Keep callbacks fast: while one runs, no other event is handled.

### 4. async/await

Live trading clients talk to the network, where most time is spent **waiting**. `asyncio` lets one thread juggle many waits:

```python
import asyncio

async def heartbeat():
    for i in range(3):
        print("alive", i)
        await asyncio.sleep(1)     # pause THIS task; others run meanwhile

async def main():
    await asyncio.gather(heartbeat(), heartbeat())   # run both concurrently

asyncio.run(main())                # start the event loop
```

- `async def` makes a **coroutine**: calling it returns an object that does nothing until awaited.
- `await x` means "pause me until x is done, and let other tasks run meanwhile".
- `asyncio.gather` runs several coroutines concurrently; `asyncio.Queue` passes items between them.
- **Never call `time.sleep` in async code.** It doesn't pause your task; it freezes the whole thread, so every other task (including the one cancelling your orders) stops too. Use `await asyncio.sleep(...)`.

### 5. Floats vs integer ticks

Floats are stored in binary (the **IEEE 754** standard), and most decimal prices have no exact binary form:

```pycon
>>> 0.1 + 0.2
0.30000000000000004
>>> int(1.15 * 100)
114
```

That last line turns $1.15 into 114 cents. So exchanges and matching engines store prices as **integer ticks**: with a tick size of $0.01, $189.57 is the integer 18957. Integer math is exact, and comparisons like `price == best_bid` are safe. Convert to ticks once, at the edge of your system, carefully (`round`, or from a string with `Decimal`), and back to dollars only for display.

**Common mistakes today:** looping over a generator twice; forgetting `await` (you get a coroutine object, not a result); `time.sleep` in an async bot; `int(price * 100)` instead of `round(price * 100)`.

## Worked example

Type this into `lessons/lesson15/worked.py`.

```python
# Lesson 15 worked example: a generator pipeline over prices.
def prices():
    for p in [100.00, 100.02, 100.02, 99.98, 100.05]:
        yield p


def to_ticks(stream, tick=0.01):
    for p in stream:
        yield round(p / tick)


def changes(stream):
    prev = None
    for x in stream:
        if x != prev:
            yield x
        prev = x


pipeline = changes(to_ticks(prices()))
print(type(pipeline).__name__)
print(list(pipeline))
print(list(pipeline))
print(int(1.15 * 100), round(1.15 * 100))
```

Expected output:

```
generator
[10000, 10002, 9998, 10005]
[]
114 115
```

The second `list(pipeline)` is empty because the generator was used up by the first.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson15/tick_stream.py
**Running VWAP and spread over a tick stream.** A generator produces 100,000 ticks (prices in integer cents). A `Stats` object updates running totals on each tick, without storing any history. Then you run the same thing as two asyncio tasks talking through a queue, the shape of a real live client.

Starter code:

```python
"""Lesson 15 lab: tick stream, event handler, asyncio."""
import asyncio
import random


def tick_stream(n, seed):
    """Yield n ticks: dicts with bid, ask, last (integer cents) and size."""
    rng = random.Random(seed)       # its own random generator, seeded for repeatability
    mid = 10000
    for i in range(n):
        mid += rng.choice([-1, 0, 1])
        half = rng.choice([1, 1, 2])
        size = rng.randint(1, 10) * 100
        # TODO 1: yield a dict with bid = mid - half, ask = mid + half,
        #         last = mid + rng.choice([-half, half]), size = size
        ...


class Stats:
    def __init__(self):
        self.count = 0
        self.notional = 0       # sum of last * size, in cents * shares
        self.volume = 0
        self.spread_sum = 0
        self.max_spread = 0

    def on_tick(self, tick):
        # TODO 2: update all five totals from this one tick (spread = ask - bid)
        ...

    def report(self):
        vwap = self.notional / self.volume / 100
        avg_spread = self.spread_sum / self.count / 100
        return f"ticks {self.count:,}  vwap ${vwap:.4f}  avg spread ${avg_spread:.4f}  max spread ${self.max_spread / 100:.2f}"


stats = Stats()
for tick in tick_stream(100_000, seed=15):
    stats.on_tick(tick)
print("sync: ", stats.report())


async def feed(queue, n, seed):
    # TODO 3: put every tick on the queue (await queue.put(tick)),
    #         then put None to say "no more ticks"
    ...


async def consume(queue, stats):
    # TODO 4: loop: tick = await queue.get(); stop on None; otherwise stats.on_tick(tick)
    ...


async def main():
    queue = asyncio.Queue(maxsize=1000)     # feed waits when 1,000 ticks are unread
    stats = Stats()
    await asyncio.gather(feed(queue, 100_000, 15), consume(queue, stats))
    print("async:", stats.report())


asyncio.run(main())
```

Expected output when every TODO is done:

```
sync:  ticks 100,000  vwap $99.9196  avg spread $0.0267  max spread $0.04
async: ticks 100,000  vwap $99.9196  avg spread $0.0267  max spread $0.04
```

Both lines match because it's the same seeded stream through the same handler. Only the plumbing changed. Memory use stays flat however many ticks you process: try `tick_stream(5_000_000, ...)` in the sync version.

:::hint
TODO 1: `yield {"bid": mid - half, "ask": mid + half, "last": mid + rng.choice([-half, half]), "size": size}`. Call `rng.choice` for `last` **inside** the yield, after `size`, or the random numbers come out in a different order and your numbers won't match.
:::

:::hint
TODO 2: `self.notional += tick["last"] * tick["size"]`, and `self.max_spread = max(self.max_spread, spread)`.
:::

:::hint
TODO 4: `while True:` → `tick = await queue.get()` → `if tick is None: break` → `stats.on_tick(tick)`.
:::
:::

```bash
git add lessons/lesson15
git commit -m "Lesson 15: generators and asyncio; tick stream lab"
git push
```

## Check yourself

1. What does calling a generator function return, and when does its body actually run?
2. Why does `time.sleep(1)` inside an async bot hurt every task, not just the one that called it?
3. Why do matching engines store $189.57 as 18957?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 0.125 = **1/8**, so 3/8 = **0.375**.
2. 40 × 1.15 = 46, then 46 × 0.9 = **41.4**.

**Conditional probability**

1. Out of 1,000 traders, 20 have it and 18 are flagged; 980 don't and 98 are flagged. 18 / 116 ≈ **0.155**. Most flags are false alarms when the condition is rare.
2. 30 outcomes show different numbers, and all 6 ways to make 7 are among them: 6/30 = **0.2**.

**Make a market**

1. **Lower your quote** (and probably widen it). Five sales in a row could be chance, but it's also evidence that the seller knows something, or that your fair value is wrong. Fair value for fair dice is still 10.5, so check the dice, and don't keep buying at the same price.

**Confidence intervals**

1. **118 elements** (Hydrogen (1) through Oganesson (118)).
2. **1971** (August 15, 1971).
:::

:::reveal Check-yourself answers
1. A generator object. The body doesn't run until the first `next()` (or the first loop iteration), and then only up to the first `yield`.
2. All async tasks share one thread. `time.sleep` blocks that thread, so the event loop can't switch to any other task. `await asyncio.sleep` hands control back to the loop instead.
3. Integers are exact. Floats can't represent most decimal prices exactly, so equality checks and sums drift. Integer ticks make price comparisons and P&L exact.
:::
