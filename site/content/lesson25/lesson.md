# Lesson 25 · Market microstructure

**Goal:** know how an exchange actually works: limit and market orders, bid, ask, spread and depth, price-time priority, makers and takers, and why the **microprice** is a better fair value than the mid. Then replay a recorded order-book stream through the engine you built in Lesson 16.

Phase 4 starts here. Each lesson ends with a short **manual game** with a partner. Reading for this phase: the Headlands "Quantitative Trading Summary" on Traders at Berkeley's resources page.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (timed mixed set) | 10 |
| Concept: orders, the book, priority, makers and takers, mid vs microprice, what moves prices | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: replay a book stream; spread, depth and microprice | 15 |
| Game: jar-of-coins market | 5+ |

## Drill

From now on the drill is a **timed mixed set under distraction**: put on music or a podcast and keep going.

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand, 20 seconds each:

1. 0.95 × 340?
2. 1/16 and 3/40 as decimals?
3. 12% of 2,350?

**Green Book-style (4 min, one problem).** You roll two dice. What's the probability the larger is exactly 4?

**Market-making round (2 min).** A friend thinks of a number of coins in a jar (say they've counted 230). You quote a two-sided market for the count, size 1. They trade only if your quote is wrong by their count. Record the trade and its P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many miles long is the Amazon River?
2. In what year did the NYSE finish switching stock prices from fractions to decimals?

:::drill

## Concept

### 1. Orders and the book

- A **limit order** says "buy up to q at price p or better". If it can't trade now, it **rests** in the book.
- A **market order** says "buy q now at whatever price". It never rests; it takes liquidity from the book.
- The **bid** is the highest resting buy price; the **ask** (or offer) is the lowest resting sell price. The **spread** is ask − bid. **Depth** is how much quantity rests at each price.

Traders write a market as "**99 @ 101, 50 × 30**": bid 99, ask 101, 50 to buy at the bid and 30 for sale at the ask.

### 2. Price-time priority

Better prices trade first. At the same price, the **earlier** order trades first: it's a queue (a `deque`, as you built in Lesson 11). Your **queue position** is the quantity ahead of you at your price, and it matters: at the back of a long queue you only get filled when the price is about to move through you, often when you'd rather not be.

### 3. Makers and takers

A **maker** adds a resting order (provides liquidity); a **taker** trades against one (removes it). The taker pays the spread: buying at the ask and immediately selling at the bid loses the spread. Many exchanges pay makers a small **rebate** and charge takers a **fee**. Market makers earn the spread, and their risk is that the people who trade with them know something.

### 4. Mid vs microprice

The **mid** is (bid + ask) / 2. It ignores size. The **microprice** weights each side by the size on the **other** side:

microprice = (bid × ask_qty + ask × bid_qty) / (bid_qty + ask_qty)

If 500 want to buy at the bid and only 10 are selling at the ask, the ask is about to be taken, so the next price is likely **up**. The microprice leans toward the ask. Example: 99 @ 101, 500 × 10 → microprice = (99·10 + 101·500)/510 ≈ **100.96**, not 100.

### 5. What moves prices

Prices move when a level is **used up** (by market orders) or **pulled** (cancels), and when new orders arrive inside the spread. Order-flow **imbalance** (more aggressive buying than selling) predicts short-term moves. News moves fair value; the book catches up as traders requote.

**Common mistakes today:** confusing bid and ask (you **sell** at the bid); thinking a tight spread is always cheap (check the depth: a 1-tick spread with 5 units isn't liquid); forgetting queue position when estimating whether you'll be filled.

## Worked example

Type this into `lessons/lesson25/worked.py`.

```python
# Lesson 25 worked example: mid, microprice and the cost of walking the book.
bids = [(99, 500), (98, 200)]       # (price, qty), best first
asks = [(101, 10), (102, 300)]

bid, bid_qty = bids[0]
ask, ask_qty = asks[0]
mid = (bid + ask) / 2
micro = (bid * ask_qty + ask * bid_qty) / (bid_qty + ask_qty)
print(f"spread {ask - bid}, mid {mid}, microprice {micro:.2f}")

need, cost = 50, 0
for price, qty in asks:
    take = min(need, qty)
    cost += take * price
    need -= take
    if need == 0:
        break
print(f"market buy 50: average price {cost / 50:.2f}, paid {cost / 50 - mid:.2f} over mid")
```

Expected output:

```
spread 2, mid 100.0, microprice 100.96
market buy 50: average price 101.80, paid 1.80 over mid
```

The microprice says the "real" price is close to 101, so paying 101.80 is less bad than it looks against the mid.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson25/replay.py
**Replay a recorded order-book stream through your Lesson 16 engine.** `book_stream.csv` has 2,000 events from a simulated market: new limit orders, cancels and market orders. Feed them to your `Engine`, and after every event measure the spread, the top-of-book depth, the mid and the microprice.

Copy the data in first:

```bash
mkdir -p lessons/lesson25
cp site/content/lesson25/book_stream.csv lessons/lesson25/
```

The columns are `type` (`LIMIT`, `MARKET` or `CANCEL`), `order_id`, `side`, `qty` and `price` (the last three are blank where they don't apply).

Starter code:

```python
"""Lesson 25 lab: replay a recorded order-book stream through the Lesson 16 engine."""
import csv
import statistics
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "lesson16"))   # so we can import your engine
from engine import Engine


def microprice(bid, bid_qty, ask, ask_qty):
    # TODO 1
    ...


engine = Engine()
spreads, depths, mids, micros = [], [], [], []
n_trades = volume = 0
with open(HERE / "book_stream.csv") as f:
    for row in csv.DictReader(f):
        # TODO 2: CANCEL -> engine.cancel(id) and trades = [];
        #         MARKET -> engine.submit(id, side, qty);
        #         LIMIT  -> engine.submit(id, side, qty, price)   (convert with int())
        ...
        n_trades += len(trades)
        volume += sum(t.qty for t in trades)
        bid, ask = engine.best_bid(), engine.best_ask()
        if bid is None or ask is None:
            continue
        # TODO 3: bid_qty and ask_qty from engine.depth(...)[0][1];
        #         append to spreads, depths (bid_qty + ask_qty), mids and micros
        ...

print(f"events with a two-sided book: {len(spreads)}")
print(f"trades {n_trades}, volume {volume}")
print(f"spread: mean {statistics.mean(spreads):.2f} ticks, median {statistics.median(spreads)}, max {max(spreads)}")
print(f"top-of-book depth: mean {statistics.mean(depths):.1f}")
print(f"mid moved {mids[-1] - mids[0]:+.1f} ticks; mean |microprice - mid| {statistics.mean(abs(m - p) for m, p in zip(micros, mids)):.2f} ticks")
print(f"last book: bid {engine.best_bid()} / ask {engine.best_ask()}, microprice {micros[-1]:.2f}")

imbalance = [m - p for m, p in zip(micros, mids)]
next_move = [b - a for a, b in zip(mids, mids[1:])]
print(f"corr(microprice - mid, next mid change) = {statistics.correlation(imbalance[:-1], next_move):.3f}")
```

```bash
uv run python lessons/lesson25/replay.py
```

Expected output when every TODO is done (and your Lesson 16 engine is correct):

```
events with a two-sided book: 1999
trades 842, volume 17450
spread: mean 3.93 ticks, median 3, max 25
top-of-book depth: mean 252.8
mid moved +26.5 ticks; mean |microprice - mid| 0.91 ticks
last book: bid 10010 / ask 10035, microprice 10032.22
corr(microprice - mid, next mid change) = 0.071
```

If your trade count or volume differs, your engine has a bug the Lesson 16 demo didn't catch: replay events one at a time and compare against a hand-worked book. The last line says the microprice's lean predicts the next mid move a little (0.07 over about 2,000 events gives t ≈ 3). That's small, but in market making a small, reliable edge used thousands of times is the whole business.

:::hint
TODO 1: `return (bid * ask_qty + ask * bid_qty) / (bid_qty + ask_qty)`.
:::

:::hint
TODO 2: `if row["type"] == "CANCEL": ...` / `elif row["type"] == "MARKET": ...` / `else: ...`. Every branch must set `trades`.
:::

:::hint
If `import engine` fails, check that `lessons/lesson16/engine.py` exists and that the `if __name__ == "__main__":` demo is guarded (otherwise it runs on import).
:::
:::

```bash
git add lessons/lesson25
git commit -m "Lesson 25: order book replay; spread, depth, microprice"
git push
```

### Game: jar-of-coins market (with a partner)

Your partner fills a jar (or a bag) with coins and counts them secretly. You get 20 seconds to look. Quote a two-sided market for the count, size 1 (e.g. "180 @ 220"). Your partner trades against you **only if your quote is wrong**: they buy at your ask if the count is above it, and sell at your bid if it's below. P&L per round = the distance between the count and the price they traded at. Play 5 rounds, then swap roles.

Track two things: how often you got hit, and how much you lost when you did. Too tight and you're hit often; too wide and you never trade (in a real market, you'd get no business).

## Check yourself

1. You see 99 @ 101, 20 × 400. Is the microprice above or below 100? Why?
2. You place a buy limit at the bid behind 900 units of queue. What has to happen before you're filled?
3. What does a taker pay that a maker earns?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. **323**.
2. 1/16 = **0.0625**; 3/40 = **0.075**.
3. **282**.

**Green Book-style**

P(max ≤ 4) − P(max ≤ 3) = (4/6)² − (3/6)² = 16/36 − 9/36 = **7/36 ≈ 0.194**.

**Market-making round**

With a count of 230: if you quoted 200 @ 240 you weren't wrong, and no trade happened. If you quoted 180 @ 220, they buy at 220 and you lose 10. Center your quote on your best estimate and set the width from how unsure you are.

**Confidence intervals**

1. **4,000 miles** (about 4,000 miles (6,400 km)).
2. **2001** (April 9, 2001).
:::

:::reveal Check-yourself answers
1. **Below** 100 (≈ 99.1): 400 for sale at the ask and only 20 bid, so the bid is the side about to be used up.
2. All 900 units ahead of you at that price must trade or be cancelled, and then sellers must keep coming.
3. The **spread** (half of it on each side, relative to the mid), plus any taker fee, which the maker may receive as a rebate.
:::
