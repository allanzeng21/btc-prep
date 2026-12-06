# Lesson 16 · Checkpoint 2: matching engine

**Goal:** build the heart of an exchange: a matching engine that fills orders by price-time priority, handles partial fills, market orders and cancels, and prints the book. Then prove your data-structure skills under time pressure.

**Checkpoint 2 pass bar:**

1. Your engine's partial fills and cancels are correct and its pytest suite passes.
2. You can state the Big-O of every engine operation (submit, cancel, best bid/ask) and say why.
3. You solve **2 of the 3 timed problems** (the first three practice problems below) in **45 minutes, no notes**: one each on hashing, heaps and binary search.

This lesson runs well over 60 minutes; split it across two sittings if you need to, but do the timed part in one go. If you miss the bar, redo Lessons 11–13 and try again. This engine becomes the exchange you test your bot against in Phase 5, so make it solid.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: how a matching engine works | 10 |
| Worked example | 5 |
| Timed problems (practice 1–3) | 45 |
| Practice 4–5 | 10 |
| Project: matching engine + tests (lab) | 60+ |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Compare with your Lesson 10 score on the Drills page. Then by hand:

1. What is 12.5% of 7,200?
2. √(1.21) = ?

**Conditional probability (4 min).**

1. A trader is right about direction 55% of the time. Given that they were right on at least 1 of 2 independent trades, what is the probability they were right on both?
2. 5% of orders are from an informed trader who always buys. The rest are from noise traders who buy or sell 50/50. You see a buy order. What is the probability it's from the informed trader?

**Make a market (2 min).**

1. Quote a market on the sum of 3 dice, then requote after you're told **one die is a 6**.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many time zones does Russia span?
2. In what year did Lehman Brothers file for bankruptcy?

:::drill

## Concept

### 1. What the engine does

An exchange keeps an **order book**: resting **bids** (buy orders) and **asks** (sell orders), each at a limit price. When a new order arrives:

1. **Match.** While the new order has quantity left and the best opposite price is acceptable (a buy's limit ≥ the best ask, or a sell's limit ≤ the best bid), trade against the **oldest** order at the **best** price. That's **price-time priority**: better price first, then earlier arrival.
2. **Trade at the resting price.** The order that was already resting set the price. If you bid 101 and the best ask is 100, you buy at 100.
3. **Partial fills.** Trade `min(incoming qty, resting qty)`. Whichever has quantity left continues: a partially filled resting order keeps its place in the queue, and the incoming order moves to the next resting order.
4. **Rest or drop.** A **limit** order with quantity left rests in the book at its price. A **market** order has no price: it takes whatever is available and any remainder is dropped (never rests).

### 2. Data structures (all from Lessons 11–13)

| Need | Structure | Cost |
|---|---|---|
| Orders at one price, oldest first | `deque` per price level | O(1) to add or take from the front |
| Find a price level | dict price → deque, one per side | O(1) |
| Best bid / best ask | a max-heap of bid prices and a min-heap of ask prices, with lazy deletion of empty levels | O(1) to peek, O(log L) to add a new level (L = number of levels) |
| Cancel by ID | dict order ID → order; cancelled orders are skipped lazily | O(1) |

Prices are **integer ticks** (Lesson 15): 10005 means $100.05. Matching an incoming order that trades against k resting orders costs O(k), plus heap work when levels empty out.

### 3. Test-first

Write the tests from the spec **before** the code that passes them: a resting order, a full fill, a partial fill, time priority, price priority, a market order sweeping two levels, cancel, cancelled orders not filling, and bad input. Each test is three lines. Your engine is done when they all pass.

**Common mistakes:** trading at the incoming order's price instead of the resting one; letting a market order's remainder rest; forgetting to remove a fully filled resting order; a cancelled order still being filled; floats for prices.

## Worked example

Walk the book by hand before coding. Type this into `lessons/lesson16/worked.py`: it shows the average price a market buy pays as it "walks" up the asks.

```python
# Lesson 16 worked example: a market order walking the book.
asks = [(10005, 50), (10006, 30), (10010, 100)]   # (price in ticks, qty), best first


def market_buy(asks, qty):
    fills = []
    for price, available in asks:
        if qty == 0:
            break
        take = min(qty, available)
        fills.append((price, take))
        qty -= take
    return fills, qty


fills, unfilled = market_buy(asks, 100)
cost = sum(p * q for p, q in fills)
print(fills, "unfilled:", unfilled)
print(f"average price: {cost / 100 / 100:.4f}")
```

Expected output:

```
[(10005, 50), (10006, 30), (10010, 20)] unfilled: 0
average price: 100.0630
```

Buying 100 at market pushed the average price 1.3 cents above the best ask. That's **slippage**, and it's why big orders get split up.

## Practice problems

**Timed part: practice problems 1–3, 45 minutes total, no notes, no running code until you've written all three.** Start a timer. Then do 4–5 normally.

:::problems practice

## Lab

:::lab lessons/lesson16/engine.py
**Checkpoint 2: a price-time-priority matching engine.** Less scaffolding than ever: the interface and the demo are given, and the rest is yours.

**Interface** (`lessons/lesson16/engine.py`):

```python
"""Checkpoint 2: a price-time-priority matching engine. Prices are integer ticks."""
import heapq
from collections import deque
from dataclasses import dataclass


@dataclass
class Order:
    order_id: str
    side: str            # "BUY" or "SELL"
    qty: int             # remaining quantity
    price: int | None    # None for a market order


@dataclass
class Trade:
    buy_id: str
    sell_id: str
    price: int           # the resting order's price
    qty: int


class Engine:
    def __init__(self):
        # TODO: per side, a dict price -> deque of Orders, and a heap of prices;
        #       plus a dict order_id -> Order of live orders
        ...

    def best_bid(self):
        """Highest live bid price, or None."""
        ...

    def best_ask(self):
        """Lowest live ask price, or None."""
        ...

    def submit(self, order_id, side, qty, price=None):
        """Match, then rest any remainder (limit orders only). Return a list of Trades.
        Raise ValueError for a bad side, qty <= 0, or a duplicate live order_id."""
        ...

    def cancel(self, order_id):
        """True if a live order was cancelled, else False."""
        ...

    def depth(self, side):
        """[(price, total live qty), ...], best price first."""
        ...

    def show(self):
        lines = []
        for price, qty in reversed(self.depth("SELL")):
            lines.append(f"            {price:>6}  {qty:>5}")
        lines.append("            ------")
        for price, qty in self.depth("BUY"):
            lines.append(f"     {qty:>5}  {price:>6}")
        return "\n".join(lines)


if __name__ == "__main__":
    e = Engine()
    e.submit("s1", "SELL", 100, 10010)
    e.submit("s2", "SELL", 50, 10005)
    e.submit("s3", "SELL", 70, 10005)
    e.submit("b1", "BUY", 80, 9995)
    e.submit("b2", "BUY", 40, 9990)
    print(e.show())
    print("best bid/ask:", e.best_bid(), e.best_ask())
    print("buy 90 @ 10005:", e.submit("b3", "BUY", 90, 10005))
    print("cancel s3:", e.cancel("s3"), " cancel s3 again:", e.cancel("s3"))
    print("market sell 100:", e.submit("m1", "SELL", 100))
    print("buy 120 @ 10010:", e.submit("b4", "BUY", 120, 10010))
    print(e.show())
```

Run it:

```bash
uv run python lessons/lesson16/engine.py
```

Expected output:

```
             10010    100
             10005    120
            ------
        80    9995
        40    9990
best bid/ask: 9995 10005
buy 90 @ 10005: [Trade(buy_id='b3', sell_id='s2', price=10005, qty=50), Trade(buy_id='b3', sell_id='s3', price=10005, qty=40)]
cancel s3: True  cancel s3 again: False
market sell 100: [Trade(buy_id='b1', sell_id='m1', price=9995, qty=80), Trade(buy_id='b2', sell_id='m1', price=9990, qty=20)]
buy 120 @ 10010: [Trade(buy_id='b4', sell_id='s1', price=10010, qty=100)]
            ------
        20   10010
        20    9990
```

Follow it through: b3 fills s2 (older) before s3 at 10005; s3's remaining 30 is then cancelled. The market sell sweeps b1 and 20 of b2. b4 lifts all of s1 and rests its last 20 as the new best bid.

**Tests.** Write `lessons/lesson16/test_engine.py` with **at least 10 tests** covering everything in the Concept section's test-first list, and run `uv run pytest lessons/lesson16`. Compare whole lists of trades, e.g. `assert e.submit("b", "BUY", 10, 105) == [Trade("b", "s", 100, 10)]`; dataclasses compare field by field.

:::hint
Write one private helper `_best(side)` that cleans and peeks at that side's heap: pop prices whose level is missing or holds only cancelled orders (pop cancelled orders off the front of the deque first). `best_bid` and `best_ask` both call it.
:::

:::hint
Matching loop for an incoming BUY: `while order.qty > 0:` get `best = self._best("SELL")`; stop if it's `None` or (for a limit order) `best > order.price`. Trade with `self.levels["SELL"][best][0]`, reduce both quantities, and popleft the resting order (and delete it from the live dict) when it hits 0. A SELL is the mirror image.
:::

:::hint
Only push a price onto the heap when you create a **new** level for it; otherwise the heap fills with duplicates. When `_best` finds a level empty, delete it from the dict as well as popping the heap, so a later order at that price creates the level again and pushes it again.
:::
:::

```bash
git switch -c checkpoint2
git add lessons/lesson16
git commit -m "Checkpoint 2: matching engine with tests"
git switch main
git merge checkpoint2
git push
```

## Check yourself

Answer out loud, as in an interview:

1. What's the Big-O of `submit` for an order that rests without trading? Of `cancel`? Of `best_bid`?
2. Why does a trade happen at the resting order's price, not the incoming one's?
3. Why does the engine use integer ticks?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 12.5% = 1/8, and 7,200 / 8 = **900**.
2. 1.1 × 1.1 = 1.21, so **1.1**.

**Conditional probability**

1. P(both) = 0.55² = 0.3025. P(at least one) = 1 − 0.45² = 0.7975. 0.3025 / 0.7975 ≈ **0.379**.
2. P(buy) = 0.05 × 1 + 0.95 × 0.5 = 0.525. P(informed | buy) = 0.05 / 0.525 ≈ **0.095**. One buy barely moves you, which is why market makers watch the **flow**, not a single order.

**Make a market**

1. Before: fair value 10.5, e.g. 9.5 @ 11.5. After one die is known to be 6: 6 + 7 = **13**, and the uncertainty shrinks to two dice (standard deviation about 2.4 instead of 3), so something like **12.25 @ 13.75**.

**Confidence intervals**

1. **11 time zones** (UTC+2 through UTC+12).
2. **2008** (September 15, 2008).
:::

:::reveal Check-yourself answers
1. Resting without trading: O(1) to append to an existing level, or O(log L) when a new price level is pushed onto the heap. Cancel: O(1) through the ID dict (lazy deletion). Best bid: O(1) to peek, plus amortized cleanup of dead entries.
2. The resting order made a firm promise at its price, and it was there first. The incoming order said "up to" its limit, and gets the better price that was already available. That rewards traders who provide liquidity.
3. Integer arithmetic is exact, so price comparisons and level lookups never break on float rounding (`0.1 + 0.2 != 0.3`).
:::
