# Lesson 31 · Arbitrage: ETFs, baskets, pairs

**Goal:** price a product from the things it's made of and trade the gap, **net of costs**. Cover ETF-vs-basket fair value, creation and redemption, synthetic prices, lead-lag between related products, and mean reversion in pairs.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (timed mixed set) | 10 |
| Concept: ETF fair value, creation and redemption, synthetic quotes, lead-lag, pairs | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: trade an ETF against its basket, choosing a threshold | 15 |
| Game: the A, B and A + B market | 5+ |

## Drill

Timed mixed set, with music or a podcast on.

**Mental math (4 min).** One round of Zetamac. Then by hand, 20 seconds each:

1. 3 × 41.25 + 2 × 18.6?
2. 125.40 − (50.15 + 2 × 37.60)?
3. 4 legs × 0.03 per share × 1,000 shares?

**Green Book-style (4 min).** X and Y are independent, each with standard deviation 1. What's the standard deviation of X − Y? Of X − 0.5Y? Which hedge ratio minimizes the sd of X − hY if X and Y have correlation 0.8?

**Market-making round (2 min).** Quote markets on A = one die, B = another die, and C = A + B, all before rolling. Your partner can trade any of them. Are your three markets consistent? (Can they buy A and B from you and sell C to you for a sure profit?)

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many stocks are in the Dow Jones Industrial Average?
2. How far is Earth from the Sun, in millions of kilometers?

:::drill

## Concept

### 1. ETF fair value

An ETF holds a **basket**. If one ETF share holds 1 share of A and 2 of B, its fair value is **A + 2B** (plus any cash in the fund). Market makers compute this **live**, from the components' prices, and quote the ETF around it. When the ETF trades away from fair value, you can trade the gap: sell the ETF and buy the basket (or the reverse). The position is hedged, so you're betting only that the gap closes.

Use the **right side** of each quote: to sell the ETF and buy the basket, you get the ETF's **bid** and pay the components' **asks**.

### 2. Creation and redemption

Big traders ("authorized participants") can **create** new ETF shares by delivering the basket to the fund, or **redeem** shares for the basket. If the ETF trades rich, they buy the basket, create shares and sell them; if it's cheap, they buy shares and redeem them. That's why ETF prices stay close to fair value: any gap bigger than the costs gets arbitraged away.

### 3. Synthetic quotes

If C = A + B and you can see quotes for C and B, you also have an **implied** market for A:

- Synthetic A bid = C bid − B ask (sell C, buy B: you're effectively selling A)
- Synthetic A ask = C ask − B bid

If the synthetic bid is above A's real ask, buy A and sell the synthetic: a sure profit.

### 4. Lead-lag

Related products don't all update at once. The ETF (one liquid product) often moves first and the components follow, or the reverse. When one leg moves, the other's fair value moves too: **requote** both. That's the Lesson 20 and Lesson 24 lead-lag idea, at trading speed.

### 5. Pairs and mean reversion

Two related stocks (same industry, same drivers) whose **spread** y − β·x mean-reverts can be traded like an ETF gap: sell the spread when it's high, buy it when it's low. But it isn't a true arbitrage: the relationship can break, so size it like a risky bet and set a stop.

**Costs decide everything.** A gap is only an opportunity if it's bigger than the **total** cost of every leg, in and out. Trading every small gap is a reliable way to lose money.

**Common mistakes today:** using mids instead of the side you'd actually trade at; forgetting the weights (2 shares of B, not 1); ignoring costs on every leg; treating a pairs trade as riskless.

## Worked example

Type this into `lessons/lesson31/worked.py`.

```python
# Lesson 31 worked example: is there an ETF arbitrage after costs?
weights = {"A": 1, "B": 2}
quotes = {"A": (49.98, 50.02), "B": (24.99, 25.01), "ETF": (100.20, 100.24)}   # (bid, ask)
cost = 0.01   # per share, per leg

basket_bid = sum(w * quotes[s][0] for s, w in weights.items())
basket_ask = sum(w * quotes[s][1] for s, w in weights.items())
shares = 1 + sum(weights.values())        # ETF share + basket shares
etf_bid, etf_ask = quotes["ETF"]

edge_sell_etf = etf_bid - basket_ask - shares * cost
edge_buy_etf = basket_bid - etf_ask - shares * cost
print(f"basket {basket_bid:.2f} @ {basket_ask:.2f}, ETF {etf_bid:.2f} @ {etf_ask:.2f}")
print(f"sell ETF / buy basket: {edge_sell_etf:+.2f} per ETF share")
print(f"buy ETF / sell basket: {edge_buy_etf:+.2f} per ETF share")
```

Expected output:

```
basket 99.96 @ 100.04, ETF 100.20 @ 100.24
sell ETF / buy basket: +0.12 per ETF share
buy ETF / sell basket: -0.32 per ETF share
```

Selling the ETF at its bid and buying the basket at the asks locks in 12 cents per share after costs. Measured mid to mid the gap looks like 22 cents; the spreads and costs take the rest.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson31/etf_arb.py
**Trade an ETF against its basket.** In a simulated market, one ETF share = 1 A + 2 B. A and B follow random walks; the ETF trades at fair value plus a **gap** that mean-reverts. Each step, compute fair value live; if the gap is beyond a threshold, trade one ETF share against the basket (up to a position limit of 10), paying 0.03 per share on every leg. Try thresholds from 0 to 0.30 across 10 seeds.

Starter code:

```python
"""Lesson 31 lab: trade an ETF against its basket, net of costs."""
import random

WEIGHTS = {"A": 1, "B": 2}        # one ETF share = 1 A + 2 B
COST = 0.03                       # cost per share traded, every leg


def simulate(seed, steps=5000):
    rng = random.Random(seed)
    a, b, gap = 50.0, 25.0, 0.0
    for _ in range(steps):
        a += rng.gauss(0, 0.10)
        b += rng.gauss(0, 0.06)
        gap = 0.8 * gap + rng.gauss(0, 0.08)      # the ETF's mispricing mean-reverts
        # TODO 1: fair = the weighted basket value of a and b
        ...
        yield a, b, fair, fair + gap


def run(seed, threshold, max_pos=10):
    cash = 0.0
    pos = 0                       # ETF shares held; the basket hedge is the opposite
    n_trades = 0
    for a, b, fair, etf in simulate(seed):
        legs = 1 + WEIGHTS["A"] + WEIGHTS["B"]      # shares traded per ETF share, all legs
        gap = etf - fair
        # TODO 2: if gap > threshold and pos > -max_pos: sell ETF / buy basket:
        #             cash += gap - legs * COST; pos -= 1; n_trades += 1
        #         elif gap < -threshold and pos < max_pos: buy ETF / sell basket:
        #             cash += -gap - legs * COST; pos += 1; n_trades += 1
        ...
    # close the remaining position at the final gap, paying costs again
    cash += pos * gap - abs(pos) * legs * COST
    return cash, n_trades


print(f"{'threshold':>9} {'trades':>7} {'P&L':>8}   (mean of 10 seeds)")
for th in [0.0, 0.05, 0.10, 0.15, 0.20, 0.30]:
    res = [run(seed, th) for seed in range(10)]
    print(f"{th:>9.2f} {sum(t for _, t in res) / 10:>7.0f} {sum(p for p, _ in res) / 10:>8.2f}")
```

Why does `cash += gap` work? Selling the ETF at fair + gap and buying the basket at fair locks in `gap` now; you hand it back (as `-gap` later) only if you close the position. The basket's moves cancel out because you hold it against the ETF.

```bash
uv run python lessons/lesson31/etf_arb.py
```

Expected output when every TODO is done:

```
threshold  trades      P&L   (mean of 10 seeds)
     0.00    3850   -86.35
     0.05    2594    35.38
     0.10    1651    86.77
     0.15     980    90.79
     0.20     534    72.02
     0.30     106    22.90
```

Trading every gap (threshold 0) **loses** money: a round trip costs 4 legs × 0.03 = 0.12 per share, more than the typical gap. The best threshold is about the size of the costs (0.10–0.15). Wider than that, the trades are better but too rare.

:::hint
TODO 1: `fair = WEIGHTS["A"] * a + WEIGHTS["B"] * b`.
:::

:::hint
TODO 2: the two branches are mirror images. Selling the ETF makes your position more **negative**.
:::

:::hint
If your trade counts match but the P&L doesn't, check that you subtract `legs * COST` on every trade, not just `COST`.
:::
:::

```bash
git add lessons/lesson31
git commit -m "Lesson 31: ETF vs basket arbitrage with costs"
git push
```

### Game: A, B and A + B (with 2 partners)

One partner rolls a die for A and another for B, each seeing only their own. You make markets on **A**, **B** and **C = A + B** at the same time. Your partners trade any product with you, and each other. Settle at the true values. Then rotate so everyone plays the market maker.

Watch for: a partner buying A from you while selling you C (what do they know?), and your own three markets drifting out of line (C quoted far from A + B).

## Check yourself

1. One ETF share = 3 X + 1 Y. X is 20.00 @ 20.02, Y is 40.00 @ 40.04. What's the cost to buy the basket?
2. Why does creation and redemption keep ETFs close to fair value?
3. Why isn't a pairs trade a true arbitrage?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 123.75 + 37.2 = **160.95**.
2. 125.40 − 125.35 = **0.05**.
3. **120**.

**Green Book-style**

sd(X − Y) = √2 ≈ **1.41**; sd(X − 0.5Y) = √1.25 ≈ **1.12**. With correlation ρ and equal variances, the variance-minimizing h is ρ·sd(X)/sd(Y) = **0.8**.

**Market-making round**

Fair values: A 3.5, B 3.5, C 7. If you quote A and B at 3 @ 4 and C at 6.5 @ 7.5, your partner can't lock in profit: buying A and B costs 8 and selling C only gets 6.5. If you'd quoted C at 8.5 @ 9.5, they'd buy A and B (8) and sell you C (8.5) for a sure 0.5.

**Confidence intervals**

1. **30 stocks** (30 large-cap US companies).
2. **150 million km** (about 149.6 million km (1 AU)).
:::

:::reveal Check-yourself answers
1. 3 × 20.02 + 40.04 = **100.10**.
2. If the ETF is rich, authorized participants create shares (buy basket, sell ETF); if cheap, they redeem (buy ETF, sell basket). Each trade pushes the price back toward fair value, so gaps larger than their costs don't last.
3. The two stocks aren't the same thing: their relationship is statistical and can change (a merger, a lawsuit, a new product). An ETF is legally made of its basket; a pair isn't.
:::
