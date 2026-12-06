# Lesson 22 · Probability II: distributions, variance, order statistics

**Goal:** know the handful of distributions that show up in every trading puzzle, compute variance and covariance, find the expected maximum, and price a game with an optimal stopping rule, including what a small edge does to your chance of ruin.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: five distributions, variance and covariance, expected maximum, gambler's ruin, optional stopping | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: price "take it or reroll", then simulate | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 1/9 and 5/9 as decimals? 0.45 as a fraction?
2. √0.25, √2.25, √0.0004?
3. 400 × 1.05 × 0.95?

**Expected value (4 min).**

1. You roll a die repeatedly and stop the first time you roll a number **lower** than the previous roll. What is the expected number of rolls? (Hint: work out P(the first k rolls are all non-decreasing) and use E[N] = Σ P(N > k).) If that's too hard in 4 minutes, skip it, and do this one instead: **you draw 2 cards; what's the expected number of aces?**
2. What is the expected number of heads in 10 flips of a coin that lands heads 30% of the time? The variance?

**Hidden-card market (2 min).** 5 rounds, one card from 1–10 that your friend sees. Their payoff is now **twice** the card value. What market do you quote?

**Confidence intervals (1 min).** Give a 90% range for each.

1. What is the circumference of Earth at the equator, in kilometers?
2. In what year did Google hold its IPO?

:::drill

## Concept

### 1. Five distributions

| Distribution | What it counts | Mean | Variance | Python |
|---|---|---|---|---|
| **Binomial**(n, p) | successes in n independent tries | np | np(1 − p) | `math.comb(n, k) * p**k * (1-p)**(n-k)` |
| **Geometric**(p) | tries until the first success | 1/p | (1 − p)/p² | |
| **Poisson**(λ) | events in a fixed time, at average rate λ (e.g. trades per minute) | λ | λ | `math.exp(-lam) * lam**k / math.factorial(k)` |
| **Uniform**(a, b) | any value in [a, b] equally likely | (a + b)/2 | (b − a)²/12 | |
| **Normal**(μ, σ²) | sums of many small independent effects | μ | σ² | `scipy.stats.norm` |

`scipy.stats` has all of these with `.pmf`, `.cdf`, `.mean()`, `.var()`.

### 2. Variance and covariance

Var(X) = E[(X − μ)²] = E[X²] − μ², and the standard deviation is its square root. The rules you'll use constantly:

- Var(aX + b) = a²·Var(X)
- Var(X + Y) = Var(X) + Var(Y) + 2·Cov(X, Y), where Cov(X, Y) = E[XY] − E[X]·E[Y]
- For **independent** X and Y, Cov = 0, so variances add. Standard deviations **don't** add; they add "in quadrature".

That's why the sum of 3 dice has variance 3 × 35/12 = 8.75 (sd ≈ 2.96), and why diversifying across uncorrelated bets shrinks risk.

### 3. Order statistics: the expected maximum

For the max of n independent draws, use P(max ≤ x) = P(every draw ≤ x) = P(one draw ≤ x)ⁿ. For n Uniform(0, 1) draws, P(max ≤ x) = xⁿ, so **E[max] = n/(n + 1)** (and E[min] = 1/(n + 1)). For dice, P(max = k) = (k/6)ⁿ − ((k − 1)/6)ⁿ.

### 4. Gambler's ruin and optional stopping

You bet $1 at a time, win with probability p, starting with $i, and stop at $0 (ruin) or $N (target). With r = q/p (q = 1 − p):

P(reach N before 0) = (1 − rⁱ) / (1 − rᴺ)   (and i/N when p = 1/2)

At p = 0.49 the game looks almost fair, but starting with $20 and aiming for $40 you win only about **31%** of the time. A small edge **against** you over many bets is close to a sure loss. Casinos and market makers live on small edges in their favor.

**Optional stopping** (in intuition): in a fair game, no stopping rule changes your expected profit. You can change the *shape* of outcomes ("stop when I'm up $10"), but not the average. When a game *does* let a stopping rule add value, as in "take it or reroll", it's because the choices are worth different amounts: work **backwards** from the last decision.

**Common mistakes today:** adding standard deviations; using the binomial when draws are without replacement; forgetting that a "reroll" option's value includes rerolling into something worse.

## Worked example

Type this into `lessons/lesson22/worked.py`.

```python
# Lesson 22 worked example: exact distributions vs simulation.
import math
import random

n, p = 10, 0.3
mean = sum(k * math.comb(n, k) * p**k * (1 - p)**(n - k) for k in range(n + 1))
var = sum(k**2 * math.comb(n, k) * p**k * (1 - p)**(n - k) for k in range(n + 1)) - mean**2
print(f"binomial(10, 0.3): mean {mean:.4f}  var {var:.4f}  (formulas: 3, 2.1)")

rng = random.Random(22)
draws = [max(rng.random() for _ in range(3)) for _ in range(100_000)]
print(f"E[max of 3 uniforms] simulated {sum(draws) / len(draws):.4f}  (formula: 0.75)")

r = 0.51 / 0.49
print(f"P(reach 40 before 0 from 20 at p=0.49) = {(1 - r**20) / (1 - r**40):.4f}")
```

Expected output:

```
binomial(10, 0.3): mean 3.0000  var 2.1000  (formulas: 3, 2.1)
E[max of 3 uniforms] simulated 0.7506  (formula: 0.75)
P(reach 40 before 0 from 20 at p=0.49) = 0.3100
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson22/reroll.py
**Price a game: take the roll or reroll once.** You roll a die and can keep the value (in dollars) or reroll once and keep the second roll whatever it is. What's the optimal rule, and what should you pay to play? Then extend it to more rerolls and check by simulation.

Work **backwards**: with 0 rerolls left the game is worth 3.5. With 1 reroll left, keep a face if it beats the value of rerolling. So the value is the average over faces of max(face, value with one fewer reroll).

Starter code:

```python
"""Lesson 22 lab: optimal stopping for take-or-reroll."""
import random
from fractions import Fraction


def game_value(rerolls):
    """Exact value of the game with this many rerolls allowed, as a Fraction."""
    # TODO 1: base case: 0 rerolls -> Fraction(7, 2)
    # TODO 2: otherwise: cont = game_value(rerolls - 1);
    #         return the average over faces 1..6 of max(Fraction(face), cont)
    ...


for k in range(4):
    v = game_value(k)
    keep = [f for f in range(1, 7) if f > (game_value(k - 1) if k else 99)]
    print(f"rerolls allowed {k}: value {v} = {float(v):.4f}   keep first roll if >= {min(keep) if keep else '-'}")


def play(threshold, rng):
    """One game with one reroll: keep the first roll if it's >= threshold."""
    # TODO 3
    ...


rng = random.Random(22)
N = 200_000
for t in range(1, 7):
    avg = sum(play(t, rng) for _ in range(N)) / N
    print(f"keep if >= {t}: simulated {avg:.3f}")
```

`Fraction` keeps exact fractions, so you see 17/4 instead of 4.25000001.

Expected output when every TODO is done:

```
rerolls allowed 0: value 7/2 = 3.5000   keep first roll if >= -
rerolls allowed 1: value 17/4 = 4.2500   keep first roll if >= 4
rerolls allowed 2: value 14/3 = 4.6667   keep first roll if >= 5
rerolls allowed 3: value 89/18 = 4.9444   keep first roll if >= 5
keep if >= 1: simulated 3.499
keep if >= 2: simulated 3.917
keep if >= 3: simulated 4.168
keep if >= 4: simulated 4.260
keep if >= 5: simulated 4.164
keep if >= 6: simulated 3.919
```

With one reroll the fair price is **$4.25**: keep 4, 5 or 6 and reroll 1, 2 or 3. The simulation agrees: threshold 4 is best, and both "too greedy" (6) and "too timid" (2) lose about 34 cents. As a market maker you'd quote around 4.25, e.g. 4.00 @ 4.50. With more rerolls the value climbs toward 6, but more and more slowly.

:::hint
TODO 2: `return sum(max(Fraction(face), cont) for face in range(1, 7)) / 6`.
:::

:::hint
TODO 3: `first = rng.randint(1, 6)`; if it's `>= threshold` return it; otherwise return a fresh `rng.randint(1, 6)`.
:::

:::hint
If your simulated numbers are a little different, check you call `rng.randint` for the second roll **only** when rerolling; extra calls shift the random sequence. The best threshold should still be 4.
:::
:::

```bash
git add lessons/lesson22
git commit -m "Lesson 22: distributions; take-or-reroll pricing lab"
git push
```

## Check yourself

1. Var(X + Y) when X and Y are independent? When they're perfectly correlated with equal variance?
2. Expected maximum of 4 independent Uniform(0, 1) draws?
3. Why does a 49% game turn a 50% chance into about 31% when you play many rounds?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 1/9 = **0.111…**, 5/9 = **0.556**; 0.45 = **9/20**.
2. **0.5**, **1.5**, **0.02**.
3. 400 × 1.05 = 420, × 0.95 = **399**. Up 5% then down 5% loses 0.25%.

**Expected value**

1. Non-decreasing sequences of k rolls number C(k + 5, 5), so P(N > k) = C(k + 5, 5) / 6ᵏ, and summing over k ≥ 0 gives 1/(1 − 1/6)⁶ = (6/5)⁶ ≈ **2.99**. The easier one: 2 × 4/52 = **2/13 ≈ 0.154** aces (linearity).
2. Mean np = **3**; variance np(1 − p) = **2.1**.

**Hidden-card market**

The payoff is 2 × card, so fair value is 2 × 5.5 = **11** and every uncertainty doubles too: quote something like **9 @ 13**, twice as wide as for the card itself.

**Confidence intervals**

1. **40,075 km** (about 40,075 km).
2. **2004** (August 19, 2004).
:::

:::reveal Check-yourself answers
1. Independent: Var(X) + Var(Y). Perfectly correlated with equal variance σ²: σ² + σ² + 2σ² = 4σ² (the standard deviation doubles).
2. n/(n + 1) = **4/5 = 0.8**.
3. Each bet loses 2 cents on average, and reaching $40 from $20 takes hundreds of bets. The small drift adds up and dominates the noise, so ruin becomes much more likely than in a fair game.
:::
