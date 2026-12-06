# Lesson 35 · Bot v2: informed flow, limits, risk

**Goal:** make your bot survive a hostile market. Add **informed traders** and **price jumps** to the exchange, watch v1 lose, then add inventory skew, widening after fills, a hard position limit and a **kill switch**. The check: v2 beats v1 on mean P&L **and** worst-case drawdown across 20 seeds. Finish with a one-page **bot playbook**.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (Green Book set, 3 min each) | 10 |
| Concept: what goes wrong, the four defenses, kill switches | 10 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: v1 vs v2 under informed flow and jumps | 20 |
| Playbook | 5+ |

## Drill

1. (3 min) A trader is right 60% of the time on direction, with equal-sized wins and losses. Over 100 independent trades, roughly what's the chance they lose money overall? (Normal approximation.)
2. (3 min) Price jumps happen as a Poisson process at 2 per hour. Probability of no jump in a 30-minute round?
3. (3 min) Market-making round: hidden card with an informed partner (Lesson 27). Requote after every trade. Record P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many bones are in a human hand (including the wrist)?
2. In what year did Berkshire Hathaway's stock first close above $100,000?

:::drill

## Concept

### 1. What goes wrong

Against informed traders and jumps, v1 has three weaknesses:

- **It doesn't learn.** After a jump, the microprice catches up only as the book refills, and informed traders take everything in between.
- **It sits at the limit.** At −20 it stops selling but keeps a full bid, and its position stays maxed while the price trends against it.
- **It has no brakes.** A bad day just keeps going.

### 2. The four defenses

| Defense | Rule | Fixes |
|---|---|---|
| **Inventory skew** | center = fair − skew × position | drifting to the limit |
| **Widen after fills** | extra += w after every fill; decay it each event | runs of informed fills |
| **Hard limit** | never quote a side that could pass max_pos | catastrophic positions |
| **Kill switch** | drawdown beyond L → cancel all, flatten, stop | the day that goes wrong |

These are Lesson 27's ideas, now in code against a live book.

### 3. Kill switches

A kill switch is **insurance**. It costs you on the days it fires and the market would have come back; it saves you on the days it wouldn't have. Set it too tight and it fires constantly, cutting your average profit. Set it so it fires rarely, on genuinely bad days. In a competition it also stops a bug from destroying your score.

### 4. The playbook

Write down, on one page: each parameter, its default, what it does, and **when to change it** ("informed flow suspected → raise widen to 3"; "fills dry up → narrow half by 1"). On competition day there's no time to rediscover this.

**Common mistakes today:** skew with the wrong sign; widening that never decays (you stop trading); a kill switch that cancels quotes but leaves the position open; judging v2 on one lucky seed.

## Worked example

Widening that decays. Type this into `lessons/lesson35/worked.py`.

```python
# Lesson 35 worked example: extra width after fills, with decay.
events = ["book", "fill", "book", "fill", "fill", "book", "book", "book"]
extra, widen, decay = 0.0, 2.0, 0.8
for e in events:
    if e == "fill":
        extra += widen
    else:
        extra *= decay
    print(f"{e:<5} extra {extra:.2f}")
```

Expected output:

```
book  extra 0.00
fill  extra 2.00
book  extra 1.60
fill  extra 3.60
fill  extra 5.60
book  extra 4.48
book  extra 3.58
book  extra 2.87
```

A run of fills widens fast; quiet time brings the quotes back in.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson35/bot_v2.py
**Bot v2.** Subclass your v1 `MarketMaker` from Lesson 34, so only the new behavior is new code. The exchange now has 10% informed traders (they hit stale quotes when the true fair value has moved) and occasional ±15 jumps. Compare v1 with v2 step by step over 20 seeds.

Starter code:

```python
"""Lesson 35: bot v2 with inventory skew, widening, a hard limit and a kill switch."""
import statistics
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "lesson34"))
from mm_bot import MarketMaker, run

TOUGH = {"informed_share": 0.10, "jump_prob": 0.002}


class MarketMakerV2(MarketMaker):
    name = "mm2"

    def __init__(self, skew=0.15, widen=2.0, decay=0.95, kill_loss=800.0, **kw):
        super().__init__(**kw)
        self.skew, self.widen, self.decay, self.kill_loss = skew, widen, decay, kill_loss
        self.extra = 0.0
        self.killed = False

    def desired_quotes(self, fair):
        if self.killed:
            return None, None
        # TODO 1: center = fair minus skew times position; half = self.half + self.extra;
        #         bid = round(center - half), ask = round(center + half), with the same
        #         limit rule as v1 (None when one more fill could pass max_pos)
        ...

    def on_book(self, bid, ask, bid_qty, ask_qty):
        self.extra *= self.decay
        super().on_book(bid, ask, bid_qty, ask_qty)

    def on_fill(self, side, price, qty):
        super().on_fill(side, price, qty)
        # TODO 2: widen after every fill
        ...

    def on_timer(self, t):
        super().on_timer(t)
        if not self.killed and self.peak - self.pnl() > self.kill_loss:
            # TODO 3: the kill switch: set self.killed, cancel both live quotes, set
            #         self.quotes = (None, None), and flatten the position with a market
            #         order (price None)
            ...


def report(name, bots):
    pnls = [b.pnl() for b in bots]
    print(f"{name:<22} mean {statistics.mean(pnls):>8.1f}  sd {statistics.stdev(pnls):>7.1f}  worst {min(pnls):>8.1f}  "
          f"mean max DD {statistics.mean(b.max_drawdown for b in bots):>7.1f}  worst max DD {max(b.max_drawdown for b in bots):>7.1f}")


if __name__ == "__main__":
    print("informed traders 10%, jumps 0.2% of events, 20 seeds:")
    report("v1", [run(s, exchange_kw=TOUGH) for s in range(20)])
    report("v2 skew only", [run(s, bot_class=MarketMakerV2, exchange_kw=TOUGH, widen=0.0, kill_loss=1e9) for s in range(20)])
    report("v2 skew + widen", [run(s, bot_class=MarketMakerV2, exchange_kw=TOUGH, kill_loss=1e9) for s in range(20)])
    report("v2 full (kill at 800)", [run(s, bot_class=MarketMakerV2, exchange_kw=TOUGH) for s in range(20)])
    report("v2, kill at 300", [run(s, bot_class=MarketMakerV2, exchange_kw=TOUGH, kill_loss=300) for s in range(20)])
```

```bash
uv run python lessons/lesson35/bot_v2.py
```

Expected output when every TODO is done (about 20 seconds):

```
informed traders 10%, jumps 0.2% of events, 20 seeds:
v1                     mean   -462.1  sd   754.1  worst  -1626.8  mean max DD  1148.2  worst max DD  2043.3
v2 skew only           mean   -293.4  sd   706.9  worst  -1974.2  mean max DD   799.5  worst max DD  2062.6
v2 skew + widen        mean    475.5  sd   728.4  worst   -354.2  mean max DD   452.6  worst max DD   892.0
v2 full (kill at 800)  mean    429.9  sd   661.1  worst   -354.2  mean max DD   452.6  worst max DD   892.0
v2, kill at 300        mean    136.2  sd   245.4  worst   -340.0  mean max DD   332.1  worst max DD   605.8
```

What it shows:

- **v1 loses** under informed flow: mean −462, worst −1,627, drawdowns over 2,000.
- **Skew alone** helps the mean a little but not the worst case.
- **Widening after fills** is the big win: mean +476, worst −354, drawdowns halved. v2 beats v1 on mean P&L **and** worst drawdown, so the Lesson 35 check passes.
- **The kill switch at 800** fired on 2 of the 20 seeds and cost about 46 of mean P&L: those days would have recovered. At 300 it fires on most seeds: drawdowns are smaller, but most of the profit is gone. Insurance has a price; pick the level you can live with.

Then write `lessons/lesson35/PLAYBOOK.md`: every parameter (`half`, `size`, `max_pos`, `skew`, `widen`, `decay`, `kill_loss`), its default, and when you'd change it.

:::hint
TODO 1: the v1 rule, but around `center` with `half` including `self.extra`: `bid = round(center - half) if self.position + self.size <= self.max_pos else None`.
:::

:::hint
TODO 2: `self.extra += self.widen`. The decay is already in `on_book`.
:::

:::hint
TODO 3: to flatten a long position, `self.sell(self.position, None)`; for a short, `self.buy(-self.position, None)`. Do nothing if flat.
:::
:::

```bash
git add lessons/lesson35
git commit -m "Lesson 35: bot v2 and playbook"
git push
```

## Check yourself

1. Your bot is short 15 with skew 0.15. Where's the center relative to fair value?
2. Why does widening after fills help against informed traders but cost a little against noise?
3. When is a kill switch worth its cost?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
1. Wins W ~ Binomial(100, 0.6): mean 60, sd √24 ≈ 4.9. Losing money means W < 50 (W = 50 breaks even), about 2 sd below the mean: roughly **2%** (with a continuity correction, z = (49.5 − 60)/4.9 ≈ −2.14, about 1.6%).
2. λ = 2 × 0.5 = 1 expected jump: P(0) = e^(−1) ≈ **0.37**.
3. Compare with Lesson 27's game: your markets should move after every trade.

**Confidence intervals**

1. **27 bones**.
2. **2006** (October 2006).
:::

:::reveal Check-yourself answers
1. center = fair − 0.15 × (−15) = fair **+ 2.25**: higher quotes, so you buy back more readily and sell less.
2. Informed fills come in runs; widening after a fill makes the next informed trade cost them more. Noise traders arrive at random, and wider quotes mean fewer and slightly worse trades with them.
3. When the loss it prevents (rare, large) is worth more than the profit it gives up on days that would have recovered, and always as a guard against bugs.
:::
