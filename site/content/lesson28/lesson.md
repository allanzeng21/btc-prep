# Lesson 28 · Betting, sizing, game theory, auctions

**Goal:** turn an edge into money without going broke. Use the **Kelly criterion** to size bets and learn why traders bet a fraction of it. Find a mixed strategy in a simple game. Spot the **winner's curse** in auctions, and know when to pass.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (timed mixed set) | 10 |
| Concept: EV vs utility, Kelly, fractional Kelly, mixed strategies, auctions and the winner's curse | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: Kelly vs half-Kelly vs fixed betting over 1,000 bets | 15 |
| Game: sealed-bid jar auction | 5+ |

## Drill

Timed mixed set, with music or a podcast on.

**Mental math (4 min).** One round of Zetamac. Then by hand, 20 seconds each:

1. 1.1 × 0.9?
2. ln(1.1) ≈ 0.0953 and ln(0.9) ≈ −0.1054. What's 0.55 × 0.0953 + 0.45 × (−0.1054)?
3. 2 × 0.55 − 1?

**Green Book-style (4 min).** You can play a game once: a fair coin, heads you win $3, tails you lose $1. Would you bet your whole savings on it? What about 25% of them, played every day for a year?

**Market-making round (2 min).** Your partner quotes you a market on the sum of 2 dice, as 6 @ 8. What do you do, and how many would you trade if you could trade up to 10?

**Confidence intervals (1 min).** Give a 90% range for each.

1. In what year did John Kelly publish his paper on the Kelly criterion?
2. How many minutes does sunlight take to reach Earth?

:::drill

## Concept

### 1. Expected value vs utility

A bet with positive EV isn't automatically a good bet: losing everything ends the game. People and firms behave as if they maximize **expected utility**, and a common choice is **log utility**: maximizing E[log wealth] is the same as maximizing your long-run **growth rate**. Going broke has log utility of −∞, so log-utility bettors never risk it.

### 2. The Kelly criterion

For a bet that pays b-to-1 (win b per $1 staked) with win probability p, the fraction of wealth that maximizes the growth rate is

f* = p − (1 − p) / b

For an even-money bet (b = 1), f* = 2p − 1: a 55% coin means betting **10%** of wealth. The growth rate per bet is

g(f) = p · ln(1 + b·f) + (1 − p) · ln(1 − f)

Over N bets, typical (median) wealth grows like e^(N·g).

### 3. Why traders bet less than Kelly

- Your p is an **estimate**. If you overestimate your edge, you overbet, and **overbetting is far worse than underbetting**: at 2× Kelly the growth rate drops to about zero, and beyond it you shrink.
- Full Kelly has brutal swings: big drawdowns are normal.
- **Half Kelly** keeps about 75% of the growth with far less volatility. Most professionals bet half Kelly or less.

### 4. Game theory: mixed strategies

In some games any predictable strategy can be exploited (rock-paper-scissors, bluffing). The answer is a **mixed strategy**: randomize so that your opponent is **indifferent** between their choices. In a 2×2 zero-sum game where you get a, b in row 1 and c, d in row 2 (columns are the opponent's choices), playing row 1 with probability

p = (d − c) / (a − b − c + d)

makes your expected payoff the same whatever they do (when there's no pure-strategy solution).

### 5. Auctions and the winner's curse

In a common-value auction (everyone's bidding on the same thing, like a jar of coins), each bidder has a noisy estimate. **The winner is whoever overestimated most**, so bidding your estimate means overpaying on average. With n bidders whose estimates have uniform errors on [−e, e], the winning estimate's error averages e·(n − 1)/(n + 1). The fix is to **shade** your bid down, more so with more bidders.

**When to pass:** if you can't name your edge, the EV of trading is negative after costs. In competitions, a pass is often the best trade.

**Common mistakes today:** confusing the bet fraction with the probability; using full Kelly on an estimated edge; bidding your estimate in a common-value auction; playing a predictable strategy against a thinking opponent.

## Worked example

Type this into `lessons/lesson28/worked.py`.

```python
# Lesson 28 worked example: growth rate vs bet size on a 55% even-money coin.
import math

p = 0.55
for f in [0.0, 0.05, 0.10, 0.15, 0.20, 0.25]:
    g = p * math.log(1 + f) + (1 - p) * math.log(1 - f)
    print(f"bet {f:.0%} of wealth: growth per bet {g:+.5f}, median after 1,000 bets x{math.exp(1000 * g):,.1f}")
```

Expected output:

```
bet 0% of wealth: growth per bet +0.00000, median after 1,000 bets x1.0
bet 5% of wealth: growth per bet +0.00375, median after 1,000 bets x42.6
bet 10% of wealth: growth per bet +0.00501, median after 1,000 bets x149.7
bet 15% of wealth: growth per bet +0.00374, median after 1,000 bets x41.9
bet 20% of wealth: growth per bet -0.00014, median after 1,000 bets x0.9
bet 25% of wealth: growth per bet -0.00673, median after 1,000 bets x0.0
```

The curve peaks at 10% (Kelly). Half Kelly (5%) earns about 75% of the peak growth rate, and 2× Kelly (20%) slightly **loses**: the typical path shrinks.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson28/kelly.py
**Kelly vs half-Kelly vs fixed betting.** Start with $1,000 and bet 1,000 times on a coin that wins 55% of the time at even money. Simulate 2,000 paths for each strategy and compare the **median**, the **5th percentile** (a bad but plausible outcome), the **mean**, and the chance of ending with less than you started.

Starter code:

```python
"""Lesson 28 lab: Kelly vs half-Kelly vs fixed betting on a 55% coin."""
import random
import statistics

P_WIN = 0.55
N_BETS = 1000
N_PATHS = 2000
START = 1000.0


def final_wealth(rng, strategy):
    """Play N_BETS bets; strategy(wealth) gives the stake (capped at wealth).
    Return the final wealth, or 0.0 as soon as wealth falls to 0.01 or less."""
    wealth = START
    # TODO 1: loop N_BETS times; win (rng.random() < P_WIN) adds the stake, a loss subtracts it
    ...
    return wealth


kelly = 2 * P_WIN - 1
strategies = {
    "fixed $10": lambda w: 10.0,
    # TODO 2: "half Kelly", "Kelly" and "double Kelly", each a fraction of current wealth w
}

print(f"Kelly fraction for a {P_WIN:.0%} even-money bet: {kelly:.2f}")
print(f"{'strategy':<13} {'median':>12} {'5th pct':>10} {'mean':>14} {'P(lose money)':>14}")
for name, strat in strategies.items():
    rng = random.Random(28)
    finals = sorted(final_wealth(rng, strat) for _ in range(N_PATHS))
    # TODO 3: p5 = the value at index int(0.05 * N_PATHS); lose = the fraction below START
    ...
    print(f"{name:<13} {statistics.median(finals):>12,.0f} {p5:>10,.0f} {statistics.mean(finals):>14,.0f} {lose:>14.1%}")
```

```bash
uv run python lessons/lesson28/kelly.py
```

Expected output when every TODO is done (it takes a couple of seconds):

```
Kelly fraction for a 55% even-money bet: 0.10
strategy            median    5th pct           mean  P(lose money)
fixed $10            2,000      1,500          2,001           0.2%
half Kelly          42,632      3,492        139,172           1.3%
Kelly              149,660        992     13,116,621           6.2%
double Kelly           871          0    342,006,275          52.3%
```

Read it carefully:

- **Kelly** has the best median, matching the worked example's ×149.7. But in 1 path in 20 it ends roughly where it started, after a thousand bets with an edge.
- **Half Kelly** gives up most of the median but almost never loses: the 5th percentile is still 3.5× the start.
- **Double Kelly** has an enormous **mean** (a few lucky paths) but **loses money more than half the time**, and the 5th percentile is ruin. The mean is the wrong thing to maximize when you live only one path.
- Fixed $10 bets are safe but don't compound.

:::hint
TODO 1: inside the loop, `stake = min(strategy(wealth), wealth)`, then add or subtract it, and `return 0.0` if `wealth <= 0.01`.
:::

:::hint
TODO 2: `"half Kelly": lambda w: 0.5 * kelly * w`, and similarly for the others. Keep this order in the dict so the output lines match.
:::

:::hint
TODO 3: `p5 = finals[int(0.05 * N_PATHS)]` and `lose = sum(f < START for f in finals) / N_PATHS`.
:::
:::

```bash
git add lessons/lesson28
git commit -m "Lesson 28: Kelly sizing simulation"
git push
```

### Game: sealed-bid jar auction (with 2+ partners)

Fill a jar with coins (or a bag with paper clips) and count them secretly. Everyone looks for 15 seconds and writes a **sealed bid**: the highest bid wins and "pays" their bid for a prize worth the true count. Profit = count − bid. Play 5 rounds with different jars.

Record every bid and every count. Afterwards: was the winner's estimate usually **too high**? By how much? That's your winner's curse. In the last rounds, try shading your bid below your estimate.

## Check yourself

1. Kelly fraction for a 60% even-money bet? For a 40% bet that pays 2-to-1?
2. Why is half Kelly more popular than full Kelly among traders?
3. Why does the winner of a common-value auction tend to overpay?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. **0.99**.
2. 0.0524 − 0.0474 = **0.0050**. That's Kelly's growth per bet at a 10% stake.
3. **0.10**.

**Green Book-style**

EV per $1 is 0.5 × 3 − 0.5 × 1 = +$1, but betting everything loses it all half the time, and **once** is enough to end the game. Kelly with b = 3: f* = 0.5 − 0.5/3 = **1/3**, so 25% is under Kelly and compounds well over a year. (Full savings: no.)

**Market-making round**

The sum of 2 dice has fair value 7, so 6 @ 8 is centered and you have no edge: **pass**. If they had quoted 7.5 @ 9, you'd sell at 7.5 (edge 0.5 per unit), and sizing would depend on the variance (σ ≈ 2.4 per unit).

**Confidence intervals**

1. **1956** (Bell System Technical Journal, 1956).
2. **8.3 minutes** (about 8 minutes 20 seconds).
:::

:::reveal Check-yourself answers
1. 60% even money: 2(0.6) − 1 = **0.2**. 40% at 2-to-1: 0.4 − 0.6/2 = **0.1**.
2. Your edge is an estimate: overbetting is much worse than underbetting, and half Kelly keeps about 75% of the growth with much smaller drawdowns.
3. Everyone's estimate is noisy, and the highest bid comes from the bidder whose estimate was most **too high**. Winning is itself evidence you overestimated.
:::
