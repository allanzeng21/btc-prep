# Lesson 33 · Simulated exchange and bot framework

**Goal:** Phase 5 starts. Build the testbed for your trading bots: wrap your Lesson 16 matching engine as an **exchange** that runs scripted noise traders and sends **events** (book updates, fills, timer ticks) to connected bots. Make it **deterministic**: the same seed must always produce the same log.

From here to the competition, the goal is to have already done the likely tasks under time pressure: run a bot against a live book, answer a research question fast, and trade manually without freezing. If the organizers tell you no round uses code, swap Lessons 34–35 for extra manual game sessions.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (Green Book set, 3 min each) | 10 |
| Concept: events and callbacks, the Bot base class, determinism | 10 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: the exchange, and the 10,000-event check | 25 |

## Drill

Phase 5 drills: a **Green Book-style set at 3 minutes per problem**, then one market-making round with P&L.

1. (3 min) You flip a fair coin until you see two tails in a row. Expected number of flips?
2. (3 min) Two cards are drawn from a deck. What's the probability they're the same suit?
3. (3 min) Market-making round: a partner rolls 2 dice and tells you **only** the larger one (say 5). Quote the sum, trade, settle, record P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many voting seats are in the US House of Representatives?
2. In what year did Renaissance Technologies launch the Medallion Fund?

:::drill

## Concept

### 1. Events and callbacks

A trading bot doesn't run its own loop. The exchange runs the loop and **calls the bot** when something happens:

| Hook | Called when | Typical use |
|---|---|---|
| `on_book(bid, ask, bid_qty, ask_qty)` | the top of the book may have changed | update fair value, requote |
| `on_fill(side, price, qty)` | one of the bot's orders traded | update risk, widen |
| `on_timer(t)` | every N events | print a dashboard, check limits |

This is the event-driven style you met with generators and asyncio in Lesson 15. Each bot is a **subclass** of a `Bot` base class (Lesson 8) that overrides the hooks it cares about and calls `self.buy`, `self.sell` and `self.cancel` to act.

### 2. Who owns an order?

The engine only knows order ids. The exchange keeps a dict `order_id -> owner`, and when a trade happens it looks up both sides, updates the owner's **position** and **cash**, and calls its `on_fill`. P&L is then cash + position × fair value (marking to market).

### 3. Determinism

Every random choice comes from **one** `random.Random(seed)`. Then a run is a pure function of the seed and the bots' code. To check it, hash the trade log (SHA-256 of all the lines) and compare: same seed, same hash; a different seed, a different hash. When a bot does something strange on seed 17, you can replay seed 17 exactly.

Things that break determinism: a second random generator seeded from the clock, iterating over a `set` of strings, or depending on timing.

**Common mistakes today:** a bot that calls exchange internals instead of the Bot methods; forgetting to update cash on fills; signs flipped between BUY and SELL; a demo block in `engine.py` that isn't under `if __name__ == "__main__":` (it would run on import).

## Worked example

Hashing a log, the determinism check in miniature. Type this into `lessons/lesson33/worked.py`.

```python
# Lesson 33 worked example: same seed, same log, same hash.
import hashlib
import random

def fake_log(seed, n=5):
    rng = random.Random(seed)
    return [f"trade,{rng.randint(9990, 10010)},{rng.choice([10, 20])}" for _ in range(n)]

def digest(lines):
    return hashlib.sha256("\n".join(lines).encode()).hexdigest()[:12]

print(fake_log(1)[:2])
print(digest(fake_log(1)), digest(fake_log(1)), digest(fake_log(2)))
```

Expected output:

```
['trade,9994,10', 'trade,9998,10']
63fe11542e7c 63fe11542e7c 9fcf750ea645
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson33/exchange.py
**The exchange and the bot framework.** You'll reuse this file in Lessons 34 and 35, so get it right. Each event, the exchange moves a hidden fair value (a random walk), then a scripted trader acts: places a limit order near fair value, cancels one of its orders, or sends a market order. Optionally (for Lesson 35) some traders are **informed** and the fair value can **jump**. After each event, bots get `on_book`; every 100 events, `on_timer`.

Starter code:

```python
"""Lesson 33: a simulated exchange around the Lesson 16 engine, with a bot framework."""
import hashlib
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "lesson16"))
from engine import Engine


class Bot:
    """Base class. Override the on_* hooks; use buy/sell/cancel to trade."""
    name = "bot"

    def __init__(self):
        self.exchange = None
        self.position = 0
        self.cash = 0.0

    def on_book(self, bid, ask, bid_qty, ask_qty):
        pass

    def on_fill(self, side, price, qty):
        pass

    def on_timer(self, t):
        pass

    def buy(self, qty, price):
        return self.exchange.place(self, "BUY", qty, price)

    def sell(self, qty, price):
        return self.exchange.place(self, "SELL", qty, price)

    def cancel(self, order_id):
        return self.exchange.engine.cancel(order_id)

    def pnl(self):
        return self.cash + self.position * self.exchange.fair


class Exchange:
    def __init__(self, seed, bots, informed_share=0.0, jump_prob=0.0, timer_every=100):
        self.name = "noise"
        self.rng = random.Random(seed)
        self.engine = Engine()
        self.fair = 10000.0
        self.bots = bots
        self.owner = {}
        self.noise_live = []
        self.n_orders = 0
        self.log = []
        self.informed_share = informed_share
        self.jump_prob = jump_prob
        self.timer_every = timer_every
        for bot in bots:
            bot.exchange = self

    def place(self, owner, side, qty, price):
        self.n_orders += 1
        order_id = f"{owner.name}-{self.n_orders}"
        self.owner[order_id] = owner
        self.settle(self.engine.submit(order_id, side, qty, price))
        return order_id

    def settle(self, trades):
        for t in trades:
            self.log.append(f"{t.buy_id},{t.sell_id},{t.price},{t.qty}")
            for order_id, side in ((t.buy_id, "BUY"), (t.sell_id, "SELL")):
                bot = self.owner.get(order_id)
                # TODO 1: if bot is a Bot (isinstance), update its position (+qty for BUY,
                #         -qty for SELL) and cash (pay price * qty for BUY, receive it for SELL),
                #         then call bot.on_fill(side, t.price, t.qty)
                ...

    def step(self, t):
        self.fair += self.rng.gauss(0, 0.6)
        if self.rng.random() < self.jump_prob:
            self.fair += self.rng.choice([-1, 1]) * 15
        u = self.rng.random()
        if u < self.informed_share:
            bid, ask = self.engine.best_bid(), self.engine.best_ask()
            if ask is not None and ask < self.fair - 1:
                self.place(self, "BUY", 10, None)
            elif bid is not None and bid > self.fair + 1:
                self.place(self, "SELL", 10, None)
        elif u < 0.55 or len(self.noise_live) < 10:
            side = self.rng.choice(["BUY", "SELL"])
            off = max(1, int(abs(self.rng.gauss(0, 4))) + 1)
            price = round(self.fair) - off if side == "BUY" else round(self.fair) + off
            self.noise_live.append(self.place(self, side, self.rng.choice([10, 20, 30, 50]), price))
        elif u < 0.85:
            self.engine.cancel(self.noise_live.pop(self.rng.randrange(len(self.noise_live))))
        else:
            self.place(self, self.rng.choice(["BUY", "SELL"]), self.rng.choice([10, 20, 40]), None)
        bid, ask = self.engine.best_bid(), self.engine.best_ask()
        if bid is not None and ask is not None:
            # TODO 2: bid_qty and ask_qty from engine.depth(...)[0][1]; call on_book on every bot
            ...
        # TODO 3: every timer_every events (t % timer_every == 0), call on_timer(t) on every bot
        ...

    def run(self, n_events):
        for t in range(n_events):
            self.step(t)
        # TODO 4: return the first 12 hex characters of the SHA-256 of "\n".join(self.log)
        ...



class CountingBot(Bot):
    name = "counter"

    def __init__(self):
        super().__init__()
        self.books = self.timers = 0

    def on_book(self, bid, ask, bid_qty, ask_qty):
        self.books += 1

    def on_timer(self, t):
        self.timers += 1


if __name__ == "__main__":
    bot = CountingBot()
    ex = Exchange(seed=33, bots=[bot])
    digest = ex.run(10_000)
    print(f"events 10000, trades {len(ex.log)}, book updates {bot.books}, timers {bot.timers}")
    print(f"final book {ex.engine.best_bid()} @ {ex.engine.best_ask()}, fair {ex.fair:.1f}")
    print(f"log hash {digest}")
    print("same seed again:", Exchange(seed=33, bots=[CountingBot()]).run(10_000))
    print("seed 34:        ", Exchange(seed=34, bots=[CountingBot()]).run(10_000))
```

```bash
uv run python lessons/lesson33/exchange.py
```

Expected output when every TODO is done (and your Lesson 16 engine is correct):

```
events 10000, trades 4482, book updates 9997, timers 100
final book 9929 @ 9930, fair 9930.8
log hash 136738c47b08
same seed again: 136738c47b08
seed 34:         ca59ec181239
```

This is the Lesson 33 check: a bot that only listens runs through 10,000 events without errors, and the log replays **exactly** from its seed. The two hashes for seed 33 must match, and seed 34's must differ. If your trade count differs, compare your engine with the Lesson 16 demo and the Lesson 25 replay first.

:::hint
TODO 1: `if isinstance(bot, Bot):`, then `sign = 1 if side == "BUY" else -1`, `bot.position += sign * t.qty`, `bot.cash -= sign * t.price * t.qty` and `bot.on_fill(side, t.price, t.qty)`. The exchange owns the noise traders' orders, and it isn't a Bot, so it's skipped.
:::

:::hint
TODO 2 and 3: loop over `self.bots`. TODO 3 sits **outside** the `if bid is not None ...` block, so timers fire even when one side of the book is empty.
:::

:::hint
TODO 4: `hashlib.sha256("\n".join(self.log).encode()).hexdigest()[:12]`.
:::
:::

```bash
git add lessons/lesson33
git commit -m "Lesson 33: simulated exchange and bot framework"
git push
```

## Check yourself

1. Why does the exchange, not the bot, run the main loop?
2. What two things must change on a bot when one of its buy orders fills for 5 at 100?
3. Name one thing that would make two runs with the same seed differ.

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
1. First-step analysis as in Lesson 21 (HH and TT are symmetric): **6**.
2. Whatever the first card, 12 of the remaining 51 match its suit: **12/51 ≈ 0.235**.
3. Given max = 5, the other die is 1–5. The cases are (5, k) and (k, 5) for k < 5, plus (5, 5): 9 equally likely outcomes. The other die is 1, 2, 3 or 4 with probability 2/9 each and 5 with probability 1/9, so its mean is (2·10 + 5)/9 = 25/9 ≈ 2.78 and the sum's fair value is ≈ **7.78**.

**Confidence intervals**

1. **435 seats**.
2. **1988**.
:::

:::reveal Check-yourself answers
1. The exchange controls the order of events and the random seed, so many bots can share one consistent, replayable market. Bots only react.
2. Position +5, and cash −500.
3. A second random generator (or one seeded from the clock), iterating a `set` or dict built in a non-deterministic order, real time or threads, or reading a file that changed.
:::
