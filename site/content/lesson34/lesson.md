# Lesson 34 · Market-making bot v1

**Goal:** your first automated market maker. Quote around a fair-value estimate (the microprice), respect a size limit, cancel and replace quotes when fair value moves, and print a P&L and position dashboard. Then judge it the honest way: **20 seeds, report the mean and the spread of results, never your best run.**

## Today's plan

| Part | Minutes |
|---|---|
| Drill (Green Book set, 3 min each) | 10 |
| Concept: the quoting loop, cancel/replace, limits, evaluating across seeds | 10 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: bot v1 against noise traders, four widths × 20 seeds | 25 |

## Drill

1. (3 min) A drawer has 10 black and 10 white socks. You pull socks out in the dark. How many must you take to be sure of a matching pair? Of a **black** pair?
2. (3 min) What's the expected number of rolls of a die until every face has appeared, given that you've already seen 5 different faces?
3. (3 min) Market-making round: 3-dice sum, revealed one at a time (Lesson 26). Record your P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. What is the surface temperature of the Sun, in degrees Celsius?
2. In what year was the first permanent transatlantic telegraph cable laid?

:::drill

## Concept

### 1. The quoting loop

On every book update:

1. **Estimate fair value.** v1 uses the microprice; an EMA of the mid is the usual alternative.
2. **Decide the quotes**: fair ± half-width, rounded to ticks.
3. **Respect the size limit**: if one more fill on a side could push |position| past the limit, don't quote that side.
4. **Cancel and replace** only if the quotes changed. Requoting on every event when nothing changed wastes messages and loses your queue position.

### 2. A dashboard

Every N events, print time, position, P&L and fills. When something goes wrong at event 3,000, you want to see it coming at event 2,000. Also track **max drawdown**: the largest drop from a previous P&L peak. It measures how painful the strategy is to run, which the final P&L hides.

### 3. Evaluating honestly

One run is one draw from a distribution. Run **20 seeds** and report:

- the **mean** P&L (is there an edge?),
- the **standard deviation** and the **worst** seed (how bad can it get?),
- the mean max drawdown.

Never tune parameters on one seed and report that seed. It's the multiple-testing trap from Lesson 23 in a new form.

**Common mistakes today:** quoting both sides when at the limit; forgetting to cancel the old quotes (you end up with dozens of live orders); a fair value that's just the last trade price; reporting the best seed.

## Worked example

Max drawdown from a P&L series. Type this into `lessons/lesson34/worked.py`.

```python
# Lesson 34 worked example: peak, drawdown and max drawdown.
pnl = [0, 50, 120, 80, 150, 60, 90, 200, 170]
peak = max_dd = 0
for x in pnl:
    peak = max(peak, x)
    max_dd = max(max_dd, peak - x)
print(f"final {pnl[-1]}, peak {peak}, max drawdown {max_dd}")
```

Expected output:

```
final 170, peak 200, max drawdown 90
```

The worst stretch was from 150 down to 60, even though the strategy ended near its peak.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson34/mm_bot.py
**Market-making bot v1.** Subclass `Bot` from Lesson 33. On each book update, compute the microprice, quote `size` units at `round(fair) ± half`, and cancel/replace only when the prices change. Stop quoting a side when one more fill there could take you past `max_pos`. Track max drawdown in `on_timer`. Then run one verbose game and the 20-seed comparison of widths, against **pure noise traders**.

Starter code:

```python
"""Lesson 34: market-making bot v1."""
import statistics
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "lesson33"))
from exchange import Bot, Exchange


class MarketMaker(Bot):
    name = "mm"

    def __init__(self, half=3, size=5, max_pos=20, verbose=False):
        super().__init__()
        self.half, self.size, self.max_pos, self.verbose = half, size, max_pos, verbose
        self.quotes = (None, None)       # live (bid id, ask id)
        self.quoted = (None, None)       # the prices behind them
        self.fills = 0
        self.peak = 0.0
        self.max_drawdown = 0.0

    def fair_value(self, bid, ask, bid_qty, ask_qty):
        # TODO 1: the microprice (Lesson 25)
        ...

    def desired_quotes(self, fair):
        # TODO 2: bid = round(fair) - half, ask = round(fair) + half; but use None for a side
        #         if one more fill on it could take |position| past max_pos
        ...

    def on_book(self, bid, ask, bid_qty, ask_qty):
        want = self.desired_quotes(self.fair_value(bid, ask, bid_qty, ask_qty))
        if want == self.quoted:
            return
        # TODO 3: cancel both live quotes (skip None ids); set self.quoted = want and
        #         self.quotes = (None, None); then place the new bid and ask (skip None
        #         prices) with self.buy / self.sell and store their ids in self.quotes
        ...

    def on_fill(self, side, price, qty):
        self.fills += 1

    def on_timer(self, t):
        pnl = self.pnl()
        # TODO 4: update self.peak (the highest P&L so far) and self.max_drawdown
        #         (the largest drop from the peak so far)
        if self.verbose and t % 1000 == 0:
            print(f"t={t:>5}  pos {self.position:>4}  P&L {pnl:>8.1f}  fills {self.fills}")


def run(seed, n_events=5000, bot_class=MarketMaker, exchange_kw=None, **kw):
    bot = bot_class(**kw)
    Exchange(seed=seed, bots=[bot], **(exchange_kw or {})).run(n_events)
    return bot


if __name__ == "__main__":
    run(1, verbose=True)
    print()
    print(" half   mean P&L    sd P&L     worst   mean max DD   fills")
    for half in [2, 3, 4, 6]:
        bots = [run(seed, half=half) for seed in range(20)]
        pnls = [b.pnl() for b in bots]
        print(f"{half:>5} {statistics.mean(pnls):>10.1f} {statistics.stdev(pnls):>9.1f} {min(pnls):>9.1f} "
              f"{statistics.mean(b.max_drawdown for b in bots):>13.1f} {statistics.mean(b.fills for b in bots):>7.0f}")
```

```bash
uv run python lessons/lesson34/mm_bot.py
```

Expected output when every TODO is done (about 20 seconds):

```
t=    0  pos    0  P&L      0.0  fills 0
t= 1000  pos   -5  P&L     56.5  fills 15
t= 2000  pos  -20  P&L   -257.6  fills 30
t= 3000  pos  -20  P&L   -317.4  fills 32
t= 4000  pos   10  P&L     89.4  fills 60

 half   mean P&L    sd P&L     worst   mean max DD   fills
    2       82.1     433.2    -505.7         623.0     164
    3      270.7     465.9    -641.8         633.1      99
    4      384.9     581.8    -746.8         570.8      72
    6      442.6     621.2    -836.8         562.3      43
```

Read it the honest way:

- Every width makes money **on average** against noise traders: the Lesson 34 check passes.
- But the **sd** is larger than the mean, and the **worst seed loses** at every width. With 20 seeds the edge is real (mean/SE ≈ 270 / (466/√20) ≈ 2.6 for half 3), but any single run can lose.
- Wider quotes earn more per fill and fill less. Around half 3–4 is a reasonable default here; half 6 earns a little more on average but with fewer fills, so the result rests on fewer trades.
- In the verbose run the bot hits the position limit (−20) and sits there losing as the price rises. That's the problem Lesson 35 fixes with inventory skew.

:::hint
TODO 2: `self.position + self.size <= self.max_pos` decides whether a bid is allowed; `self.position - self.size >= -self.max_pos` for the ask.
:::

:::hint
TODO 3: placing a quote can fill **immediately** (if it crosses), which calls `on_fill` before `buy` returns. That's why `self.quotes` is reset to `(None, None)` first.
:::

:::hint
TODO 4: `self.peak = max(self.peak, pnl)` then `self.max_drawdown = max(self.max_drawdown, self.peak - pnl)`.
:::
:::

```bash
git add lessons/lesson34
git commit -m "Lesson 34: market-making bot v1"
git push
```

## Check yourself

1. Why cancel/replace only when the quote prices change?
2. Your bot made +900 on seed 1. What else do you need before believing it works?
3. What does max drawdown tell you that final P&L doesn't?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
1. **3** socks for a matching pair (two colors). **12** for a sure black pair (in the worst case you draw all 10 white first).
2. Only one face is missing, and each roll finds it with probability 1/6: **6** rolls.
3. Compare with your Lesson 26 game: tighter as dice are revealed, centered on the updated fair value.

**Confidence intervals**

1. **5,500 °C** (photosphere, about 5,500 °C).
2. **1866**.
:::

:::reveal Check-yourself answers
1. Each cancel/replace costs messages and **queue position**. If nothing changed, the old orders are better than new ones at the back of the queue.
2. Many seeds (the mean and spread across 20 or more), and a check that the parameters weren't tuned on the same seeds you're reporting.
3. How far it fell from a peak along the way: how much pain, and how close to a loss limit, the strategy came, even if it ended up.
:::
