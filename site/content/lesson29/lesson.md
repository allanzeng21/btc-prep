# Lesson 29 · Options I: payoffs, parity, no-arbitrage bounds

**Goal:** read any combination of options as a payoff diagram, and spot prices that can't be right: put-call parity violations and broken bounds are **free money**, and competitions plant them. Reading: Hull, *Options, Futures, and Other Derivatives*, the chapters on option properties and trading strategies.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (timed mixed set) | 10 |
| Concept: calls and puts, payoffs, spreads and straddles, put-call parity, bounds | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: a payoff tool and an arbitrage scanner | 15 |
| Game: find the arbitrage in 2 minutes | 5+ |

## Drill

Timed mixed set, with music or a podcast on.

**Mental math (4 min).** One round of Zetamac. Then by hand, 20 seconds each:

1. 100 × e^(−0.05 × 0.25) to 2 places? (Use e^(−x) ≈ 1 − x + x²/2 for small x.)
2. 12.21 − 1.09?
3. 105 × 0.9876?

**Green Book-style (4 min).** A stock is at 100. At expiry it will be 80, 100 or 120, each with probability 1/3. What's the expected payoff of a call with strike 100? Of a put with strike 100? Their difference?

**Market-making round (2 min).** The "stock" is 10 × the sum of 2 dice (20 to 120, expected value 70). Make a market on a call with strike 100 on it, then on a call with strike 70. Which is harder to price, and why?

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many hours long is a regular NYSE trading day?
2. In what year was the first Nobel Memorial Prize in Economics awarded?

:::drill

## Concept

### 1. Calls and puts

- A **call** with strike K gives the right to **buy** at K at expiry. Payoff: max(S − K, 0), where S is the price at expiry.
- A **put** gives the right to **sell** at K. Payoff: max(K − S, 0).
- The buyer pays a **premium** up front; **profit** = payoff − premium. The seller (writer) has the opposite payoff.

An option is **in the money** if exercising now would pay (a call with S > K), **at the money** if S ≈ K, and **out of the money** otherwise.

### 2. Combinations

Stack options to shape a payoff:

| Strategy | Legs | Bet on |
|---|---|---|
| **Bull call spread** | long call K₁, short call K₂ > K₁ | a moderate rise, capped |
| **Straddle** | long call K, long put K | a big move either way |
| **Butterfly** | long K₁, short 2 × K₂, long K₃ (evenly spaced calls) | staying near K₂ |

### 3. Put-call parity

A long call plus a short put with the same strike and expiry pays S − K at expiry, whatever happens. So does owning the stock and borrowing the present value of K. Same payoff, so same price:

**C − P = S − K·e^(−rT)**

(r is the interest rate, T the time to expiry in years, and K·e^(−rT) is the present value of K.) If quotes break this by more than costs, there's an arbitrage:

- C − P **too high**: sell the call, buy the put, buy the stock (a "conversion").
- C − P **too low**: buy the call, sell the put, short the stock (a "reversal").

### 4. Bounds that must hold

- max(S − K·e^(−rT), 0) ≤ C ≤ S
- max(K·e^(−rT) − S, 0) ≤ P ≤ K·e^(−rT)
- Calls get **cheaper** as K rises; puts get **dearer**.
- **Convexity:** for evenly spaced strikes, C(K₁) − 2·C(K₂) + C(K₃) ≥ 0. That's the price of a butterfly, whose payoff is never negative, so the price can't be either.

**Common mistakes today:** mixing up payoff and profit; forgetting the short leg in a spread; checking parity with K instead of its present value; ignoring transaction costs (a 2-cent "arbitrage" across 4 legs isn't one).

## Worked example

Type this into `lessons/lesson29/worked.py`.

```python
# Lesson 29 worked example: payoff vs profit, and a parity check.
import math

def call(s, k): return max(s - k, 0)
def put(s, k): return max(k - s, 0)

premium = 5.60 + 4.36            # a 100-strike straddle
for s in [80, 90, 100, 110, 120]:
    pay = call(s, 100) + put(s, 100)
    print(f"S={s}: payoff {pay:>3}, profit {pay - premium:+.2f}")

S, K, r, T = 100, 100, 0.05, 0.25
print(f"C - P = {5.60 - 4.36:.2f}, S - PV(K) = {S - K * math.exp(-r * T):.2f}")
```

Expected output:

```
S=80: payoff  20, profit +10.04
S=90: payoff  10, profit +0.04
S=100: payoff   0, profit -9.96
S=110: payoff  10, profit +0.04
S=120: payoff  20, profit +10.04
C - P = 1.24, S - PV(K) = 1.24
```

The straddle breaks even about 10 away from the strike in either direction: it pays only for big moves. And these quotes satisfy parity.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson29/options.py
**A payoff tool and an arbitrage scanner.** Part 1: print payoff tables for any combination of options. Part 2: a quote sheet with the stock at 100, r = 5% and 3 months to expiry has **planted** mistakes. Write a scanner that finds them.

Starter code:

```python
"""Lesson 29 lab: payoff diagrams and a no-arbitrage scanner."""
import math

S = 100.0
R = 0.05
T = 0.25
QUOTES = [  # (strike, call price, put price), mid prices
    (90, 12.21, 1.09),
    (95, 8.53, 1.80),
    (100, 5.60, 4.36),
    (105, 4.20, 7.14),
    (110, 1.98, 10.61),
]


def leg_payoff(kind, strike, qty, price_at_expiry):
    """kind is "call", "put" or "stock" (strike ignored); qty < 0 means short."""
    # TODO 1
    ...


def payoff(legs, price_at_expiry):
    return sum(leg_payoff(kind, k, q, price_at_expiry) for kind, k, q in legs)


strategies = {
    "long straddle 100": [("call", 100, 1), ("put", 100, 1)],
    "bull call spread 95/105": [("call", 95, 1), ("call", 105, -1)],
    # TODO 2: "butterfly 95/100/105" with calls
}
prices = [80, 90, 95, 100, 105, 110, 120]
print(f"{'payoff at expiry':<24}" + "".join(f"{p:>6}" for p in prices))
for name, legs in strategies.items():
    print(f"{name:<24}" + "".join(f"{payoff(legs, p):>6.0f}" for p in prices))

print()
pv = lambda k: k * math.exp(-R * T)
for k, c, p in QUOTES:
    # TODO 3: gap = c - p - (S - pv(k)); if abs(gap) > 0.10, print a PARITY line as in the
    #         expected output, with the trade "sell call, buy put, buy stock" when gap > 0,
    #         else "buy call, sell put, short stock"
    ...
for (k1, c1, _), (k2, c2, _), (k3, c3, _) in zip(QUOTES, QUOTES[1:], QUOTES[2:]):
    # TODO 4: fly = c1 - 2 * c2 + c3; if it's negative print a CONVEX line
    ...
for k, c, p in QUOTES:
    if c < max(S - pv(k), 0) or c > S or p > pv(k):
        print(f"BOUNDS  K={k}")
```

```bash
uv run python lessons/lesson29/options.py
```

Expected output when every TODO is done:

```
payoff at expiry            80    90    95   100   105   110   120
long straddle 100           20    10     5     0     5    10    20
bull call spread 95/105      0     0     0     5    10    10    10
butterfly 95/100/105         0     0     0     5     0     0     0

PARITY  K=95: C - P = 6.73 but S - PV(K) = 6.18 (gap +0.55) -> sell call, buy put, buy stock
PARITY  K=105: C - P = -2.94 but S - PV(K) = -3.70 (gap +0.76) -> sell call, buy put, buy stock
CONVEX  calls 100/105/110: butterfly costs -0.82 < 0 -> buy the 100/105/110 butterfly
```

Two prices were planted wrong: the 95 put is too cheap and the 105 call is too expensive. The 105 call shows up twice, in parity and in convexity. In a game, buying the 100/105/110 butterfly means you're **paid** 0.82 up front for a position that can never lose money at expiry.

:::hint
TODO 1: `if kind == "call": return qty * max(price_at_expiry - strike, 0)`, the same pattern for `"put"`, and `qty * price_at_expiry` for stock.
:::

:::hint
TODO 3: `print(f"PARITY  K={k}: C - P = {c - p:.2f} but S - PV(K) = {S - pv(k):.2f} (gap {gap:+.2f}) -> {trade}")`.
:::

:::hint
TODO 4: `print(f"CONVEX  calls {k1}/{k2}/{k3}: butterfly costs {fly:.2f} < 0 -> buy the {k1}/{k2}/{k3} butterfly")`.
:::
:::

```bash
git add lessons/lesson29
git commit -m "Lesson 29: payoff tool and arbitrage scanner"
git push
```

### Game: find the arbitrage in 2 minutes (with a partner)

Your partner writes a quote sheet: a stock price, an interest rate of 0 (to keep the math easy, so parity is C − P = S − K), and calls and puts at 3–4 strikes. They plant **one** mistake: a parity break, a call price that rises with strike, or a negative butterfly. You have 2 minutes to find it **and** say the trade. Swap roles; play 4 sheets each.

## Check yourself

1. Write put-call parity. What trade do you make if C − P is above S − PV(K)?
2. Why must a butterfly's price be non-negative?
3. What's the payoff at expiry of a 95/105 bull call spread if the stock ends at 101?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. x = 0.0125: 1 − 0.0125 + 0.000078 ≈ 0.98758, so **98.76**.
2. **11.12**.
3. **103.70**.

**Green Book-style**

Call: (0 + 0 + 20)/3 = **6.67**. Put: (20 + 0 + 0)/3 = **6.67**. Difference **0** = E[S] − K = 100 − 100, which is put-call parity with r = 0.

**Market-making round**

The 100-strike call pays only when the dice sum to 11 or 12 (payoffs 10 and 20), so its value is (2·10 + 1·20)/36 ≈ 1.11: a rare payoff that's easy to compute exactly. The 70-strike call pays on sums 8–12 with more spread-out values, (5·10 + 4·20 + 3·30 + 2·40 + 1·50)/36 ≈ 9.72: more outcomes to add up, and a quote that matters more.

**Confidence intervals**

1. **6.5 hours** (9:30 a.m. to 4:00 p.m. ET).
2. **1969** (1969, to Ragnar Frisch and Jan Tinbergen).
:::

:::reveal Check-yourself answers
1. C − P = S − K·e^(−rT). If C − P is too high: sell the call, buy the put, buy the stock (and borrow PV(K)). You lock in the gap.
2. Its payoff at expiry is never negative (zero outside the wings, positive in between). If it cost less than zero, you'd be paid to hold something that can't lose.
3. Long 95 call pays 6, short 105 call pays 0: **6**.
:::
