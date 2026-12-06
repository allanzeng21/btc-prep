# Lesson 26 · Market making I: fair value and quoting

**Goal:** quote a two-sided market like a professional: estimate fair value, set your width from your **uncertainty**, know your expected edge per trade, and understand why a tight market is only good when you're right.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (timed mixed set) | 10 |
| Concept: fair value, width from uncertainty, edge per trade, who trades with you | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: a quoting function, simulated against random takers | 15 |
| Game: market on the sum of 3 dice | 5+ |

## Drill

Timed mixed set, with music or a podcast on.

**Mental math (4 min).** One round of Zetamac. Then by hand, 20 seconds each:

1. 7 × 3.5 + 2 × 0.95?
2. √(35/12) to 2 places? (Hint: 35/12 ≈ 2.92.)
3. 1.05 × 1.05 × 0.9?

**Green Book-style (4 min).** A stick is broken at two uniformly random points. What's the expected length of the **shortest** piece (as a fraction of the stick)?

**Market-making round (2 min).** Make a market on the number of minutes until your next lesson's drill starts, in 5-minute ticks. Your partner, who has the schedule in front of them, trades only if you're wrong. Then reverse.

**Confidence intervals (1 min).** Give a 90% range for each.

1. What is the average diameter of Earth, in kilometers?
2. In what year was UC Berkeley founded?

:::drill

## Concept

### 1. Fair value

**Fair value** is your expected value of what the thing is worth, given what you know. For a game it's an expectation you can compute: the sum of 3 dice is worth 10.5 before any are rolled. After the first shows a 6, it's 6 + 7 = 13. Fair value changes **every time you learn something**, so update your quotes immediately.

### 2. Width from uncertainty

Quote **bid = fair − h** and **ask = fair + h**. The half-width h should scale with how unsure you are: h ≈ k × σ, where σ is the standard deviation of your fair-value error.

- **Too tight** (small k): you trade a lot, but anyone who knows better than you picks you off.
- **Too wide** (large k): when you do trade you make a lot, but you almost never trade.
- The best k is in between, and you'll find it by simulation in the lab.

For the 3-dice sum, the uncertainty before any rolls is σ = √(3 × 35/12) ≈ 2.96. After one die it's √(2 × 35/12) ≈ 2.42, so your market should get **tighter** as dice are revealed.

### 3. Expected edge per trade

When someone buys from you at your ask, your edge on that trade is **ask − true value**. You don't know the true value, so on average it's ask − fair = h, **if the people trading with you know no more than you do**. They often know more: then trades happen precisely when your quote is wrong, and your realized edge is smaller than h, or negative. That's **adverse selection**, and it's Lesson 27's topic.

### 4. Who trades with you

- **Noise traders** trade for reasons unrelated to value (they need cash, they're hedging, they're guessing). They pay you the spread.
- **Informed traders** trade when they know your quote is off. They take money from you.

Your P&L is roughly: (spread earned from noise traders) − (losses to informed traders). Width is your control over that balance.

**Common mistakes today:** forgetting to update after new information; one fixed width for every situation; quoting around the last trade price instead of your fair value; being proud of a tight market that keeps losing.

## Worked example

Type this into `lessons/lesson26/worked.py`.

```python
# Lesson 26 worked example: fair value and width for the 3-dice game.
import math

def dice_market(revealed, k=1.0):
    remaining = 3 - len(revealed)
    fair = sum(revealed) + 3.5 * remaining
    sd = math.sqrt(35 / 12 * remaining)
    return fair, sd, round(fair - k * sd, 1), round(fair + k * sd, 1)

for revealed in [[], [6], [6, 2], [6, 2, 5]]:
    fair, sd, bid, ask = dice_market(revealed)
    print(f"revealed {str(revealed):<10} fair {fair:>5}  sd {sd:.2f}  market {bid} @ {ask}")
```

Expected output:

```
revealed []         fair  10.5  sd 2.96  market 7.5 @ 13.5
revealed [6]        fair  13.0  sd 2.42  market 10.6 @ 15.4
revealed [6, 2]     fair  11.5  sd 1.71  market 9.8 @ 13.2
revealed [6, 2, 5]  fair  13.0  sd 0.00  market 13.0 @ 13.0
```

When everything is known, the width collapses to zero: there's nothing left to be wrong about.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson26/quoting.py
**A quoting function, tested by simulation.** Each round, an asset has a hidden true value. You get a noisy estimate of it (your fair value, off by σ = 2 on average) and quote around it. Ten takers arrive, each with their own noisy view (off by 3); a taker buys at your ask if they think the value is above it, and sells at your bid if they think it's below. At the end, the asset settles at its true value.

Find the width that makes the most money, then see how knowing more changes things.

Starter code:

```python
"""Lesson 26 lab: quote width vs P&L against random takers."""
import random
import statistics


def quote(fair, uncertainty, width_mult, tick=0.5):
    """Bid and ask around fair; half-width = width_mult * uncertainty,
    rounded to the tick, and never less than one tick."""
    # TODO 1
    ...


def play_round(rng, width_mult, uncertainty=2.0, n_takers=10, taker_noise=3.0):
    value = rng.gauss(100, 10)
    fair = value + rng.gauss(0, uncertainty)
    bid, ask = quote(fair, uncertainty, width_mult)
    pnl = trades = 0
    for _ in range(n_takers):
        view = value + rng.gauss(0, taker_noise)
        # TODO 2: if view > ask the taker buys from you: pnl += ask - value;
        #         elif view < bid they sell to you: pnl += value - bid; count trades
        ...
    return pnl, trades


rng = random.Random(26)
print("width  avg P&L/round  sd     trades/round  P&L/trade")
for k in [0.25, 0.5, 1.0, 1.5, 2.0, 3.0]:
    results = [play_round(rng, k) for _ in range(20_000)]
    pnls = [p for p, _ in results]
    trades = sum(t for _, t in results)
    print(f"{k:>5}  {statistics.mean(pnls):>13.2f}  {statistics.stdev(pnls):>5.1f}  {trades / len(results):>12.2f}  {sum(pnls) / max(trades, 1):>9.2f}")

print()
for u in [0.5, 2.0, 4.0]:
    # TODO 3: 20,000 rounds at width_mult 1.5 with uncertainty=u; print the
    #         average P&L per round and trades per round, as in the expected output
    ...
```

```bash
uv run python lessons/lesson26/quoting.py
```

Expected output when every TODO is done:

```
width  avg P&L/round  sd     trades/round  P&L/trade
 0.25          -4.29   11.4          8.90      -0.48
  0.5          -0.64   10.6          7.83      -0.08
  1.0           4.10    8.7          5.79       0.71
  1.5           5.99    6.4          4.06       1.48
  2.0           5.85    5.1          2.68       2.18
  3.0           3.53    3.9          0.96       3.67

uncertainty 0.5: avg P&L/round 6.80, trades/round 7.42
uncertainty 2.0: avg P&L/round 5.90, trades/round 4.06
uncertainty 4.0: avg P&L/round 1.33, trades/round 2.31
```

Read the table:

- At width 0.25σ you trade almost every time and **lose**: the takers' noisy views beat your noisy fair value often enough.
- Profit peaks around **1.5–2σ**. The P&L per trade keeps rising with width, but the number of trades falls faster.
- Wider quotes also make P&L **steadier** (the sd column), which matters when you have a loss limit.
- Knowing more (uncertainty 0.5) lets you quote tighter, trade more and earn more. Better fair values are worth more than clever widths.

:::hint
TODO 1: `half = max(tick, round(width_mult * uncertainty / tick) * tick)`, then return `fair - half, fair + half`.
:::

:::hint
TODO 2: use `if view > ask: ... elif view < bid: ...` and add 1 to `trades` in both branches.
:::

:::hint
TODO 3: `results = [play_round(rng, 1.5, uncertainty=u) for _ in range(20_000)]`, then the mean of the P&Ls and of the trade counts. Use the same `rng` (don't reseed), or your numbers won't match.
:::
:::

```bash
git add lessons/lesson26
git commit -m "Lesson 26: quoting function and width simulation"
git push
```

### Game: market on the sum of 3 dice (with a partner)

You make a market on the sum of 3 dice that your partner will roll **one at a time**. Before each roll and after each roll (4 quotes per game), quote a two-sided market, size 1. Your partner may buy, sell or pass each time. After the third die, settle every trade at the final sum.

Use the worked example's numbers as a guide: 7.5 @ 13.5 to start, tightening as dice appear. Play 5 games and track your P&L. Then try quoting at half the width and compare.

## Check yourself

1. Before any dice are rolled, what are fair value and σ for the sum of 3 dice?
2. Why should your market get tighter as dice are revealed?
3. Your quotes keep getting hit and you keep losing. Name two things to change.

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 24.5 + 1.9 = **26.4**.
2. √2.92 ≈ **1.71**.
3. 1.1025 × 0.9 = **0.992** (0.99225).

**Green Book-style**

**1/9 ≈ 0.111**. (The three pieces have expected lengths 1/9, 5/18 and 11/18, smallest to largest.)

**Market-making round**

Your partner knows the answer, so any quote that doesn't contain it gets traded against. You make money only if the true value lies inside your quote, and even then only if your partner chooses to trade, which an informed partner won't do. This is why you need a non-informed counterparty to make money: Lesson 27.

**Confidence intervals**

1. **12,742 km** (about 12,742 km).
2. **1868** (March 23, 1868).
:::

:::reveal Check-yourself answers
1. Fair value **10.5**; σ = √(3 × 35/12) ≈ **2.96**.
2. Each revealed die removes uncertainty: σ falls from 2.96 to 2.42 to 1.71 to 0, and a narrower range of outcomes needs a narrower market.
3. Widen (raise k), and improve your fair value: check whether you're updating on new information and whether the people trading with you know more than you do.
:::
