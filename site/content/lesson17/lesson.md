# Lesson 17 · NumPy and vectorization

**Goal:** work with whole arrays of numbers at once instead of looping, which is 10–100× faster and shorter, and simulate a million random games in a fraction of a second.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: ndarray and dtypes, vectorized ops, broadcasting, masks, seeded random numbers | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: a million dice games, loop vs vectorized; a 10-stock covariance matrix | 18 |

## Drill

Phase 3 drills: fraction and root arithmetic, expected value, and a card-market game.

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 3/16 as a decimal? 1/7 as a decimal (3 places)?
2. √50 to 2 decimals?
3. 84 × 0.95 and 84 × 1.05?

*Methods:* learn the eighths (1/8 = 0.125) and sevenths (1/7 = 0.142857…) by heart. For square roots, start from the nearest perfect square: √50 = √49 × √(50/49) ≈ 7 × (1 + 1/98) ≈ 7.07. For × 0.95, subtract 5%: 84 − 4.2. For × 1.05, add it.

**Expected value (4 min).** *Method: linearity of expectation.* The expected value of a sum is the sum of the expected values, **even when the parts depend on each other**. Break a hard count into small yes/no pieces, find each piece's probability, and add them.

1. On average, how many rolls of a die does it take to get a 6?
2. You roll a die 6 times. What is the expected number of distinct faces you see?

**Hidden-card market (2 min, needs a friend; otherwise answer on paper).** *How to play:* your friend draws a card from ten cards numbered 1–10 and looks at it. You quote a two-sided market on its value; they may buy at your ask or sell at your bid, 1 unit, or pass. Then reveal and settle: if they bought at A, they pay you A and you pay them the card value. Play 5 rounds and track your P&L. What market do you quote in round 1, and how should their trades change your quote?

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many feet are in one mile?
2. In what year was the Chicago Mercantile Exchange founded (as the Butter and Egg Board)?

:::drill

## Concept

### 1. The ndarray

`numpy` (imported as `np`) gives you the **ndarray**: a grid of numbers, all of the same **dtype** (data type), stored side by side in memory like a C array.

```pycon
>>> import numpy as np
>>> a = np.array([1.0, 2.5, 4.0])
>>> a.dtype, a.shape
(dtype('float64'), (3,))
>>> m = np.array([[1, 2, 3], [4, 5, 6]])
>>> m.shape, m.dtype
((2, 3), dtype('int64'))
>>> m[1, 2], m[:, 0]
(np.int64(6), array([1, 4]))
```

`shape` lists the size of each **axis**: `(2, 3)` is 2 rows by 3 columns. Index with `m[row, col]`; `:` means "all". `axis=0` runs down the rows (one result per column) and `axis=1` across the columns (one result per row): `m.sum(axis=0)` is `[5, 7, 9]`.

### 2. Vectorized operations

Arithmetic on arrays applies **element by element**, in compiled C code, with no Python loop:

```pycon
>>> prices = np.array([100.0, 102.0, 99.0, 105.0])
>>> prices[1:] / prices[:-1] - 1          # all the returns at once
array([ 0.02      , -0.02941176,  0.06060606])
>>> prices.mean(), prices.std(), prices.max()
(np.float64(101.5), np.float64(2.29...), np.float64(105.0))
```

A Python loop pays interpreter overhead for every item; NumPy pays it once per operation. That's the whole speedup.

### 3. Broadcasting

When two arrays have different shapes, NumPy **broadcasts**: it compares shapes from the **right**. Two sizes are compatible if they're equal or one of them is 1; a size-1 axis stretches to match. A missing axis counts as size 1.

| Shapes | Result | Why |
|---|---|---|
| `(3, 4)` and `(4,)` | `(3, 4)` | the row of 4 is reused for each of 3 rows |
| `(3, 1)` and `(1, 4)` | `(3, 4)` | both stretch |
| `(3, 4)` and `(3,)` | error | 4 vs 3, neither is 1 |

That's how you subtract each column's mean from a `(days, stocks)` matrix in one line: `X - X.mean(axis=0)`, which is `(days, stocks) − (stocks,)`.

### 4. Boolean masks and seeded randomness

Comparisons give arrays of `True`/`False`, and you can index with them:

```pycon
>>> r = np.array([0.01, -0.03, 0.002, 0.04])
>>> r > 0
array([ True, False,  True,  True])
>>> r[r > 0]                 # keep only the up days
array([0.01 , 0.002, 0.04 ])
>>> (r > 0).mean()           # True counts as 1: the fraction of up days
np.float64(0.75)
```

For random numbers, create a **generator** with a seed so results repeat exactly:

```python
rng = np.random.default_rng(17)
rolls = rng.integers(1, 7, size=(1_000_000, 2))   # 1..6; the upper bound is excluded
normals = rng.normal(0.0, 0.01, size=252)          # mean 0, standard deviation 0.01
```

**Common mistakes today:** `np.random.randint` (the old global API: use a seeded `rng`); `rng.integers(1, 6)` (that never gives 6); mixing up `axis=0` and `axis=1`; a shape mismatch error you can read but didn't print `.shape` to diagnose.

### 5. From Python loops to arrays: the same pattern, new tool

Before using a vectorized operation, write down the input shape and the desired output shape. For example, with five prices the returns array has four elements. Slicing the current prices and previous prices produces two arrays of exactly equal length.

| Task | Plain Python tool | NumPy tool |
|---|---|---|
| Pair adjacent prices | slices + zip | two shifted array slices |
| Add daily P&L | sum | array.sum() |
| Keep positive returns | loop + if | boolean mask |
| Average a numeric list | sum / len | array.mean() |
| Weighted portfolio return | pair, multiply, accumulate | dot product or elementwise multiply + sum |

Try this small experiment, then change the numbers:

```python
import numpy as np
p = np.array([50., 55., 52.25, 57.475])
previous = p[:-1]
current = p[1:]
print(previous)
print(current)
print((current / previous - 1).round(3))
```

Predict the three returns first. Use the shape and the output to debug any off-by-one error. Avoid rounding the real values until display.

**Research checkpoint:** make a new array for simulated daily P&L with positive and negative entries. Compute the total, sample standard deviation (use ddof=1), proportion of winning days and all losing observations. Then reproduce the total and win rate using only Python loops. Compare the outputs. Note which operations use all observations and which filter.

:::hint
To count winning observations in NumPy, create a boolean mask. True is represented as 1 during numeric reduction; a mean of the mask gives a fraction.
:::

## Worked example

Type this into `lessons/lesson17/worked.py` and run it with `uv run python lessons/lesson17/worked.py`.

```python
# Lesson 17 worked example: z-scores and masks without loops.
import numpy as np

prices = np.array([[100.0, 50.0], [102.0, 49.0], [101.0, 52.0], [105.0, 51.0]])  # 4 days, 2 stocks
returns = prices[1:] / prices[:-1] - 1
print(returns.round(4))

z = (returns - returns.mean(axis=0)) / returns.std(axis=0)
print(z.round(2))

up = returns > 0
print("up days per stock:", up.sum(axis=0))
print("days both went up:", (up[:, 0] & up[:, 1]).sum())
```

`&` is "and" for boolean arrays; Python's `and` doesn't work on arrays.

Expected output:

```
[[ 0.02   -0.02  ]
 [-0.0098  0.0612]
 [ 0.0396 -0.0192]]
[[ 0.17 -0.72]
 [-1.3   1.41]
 [ 1.13 -0.7 ]]
up days per stock: [2 1]
days both went up: 0
```

## Practice problems

These problems load NumPy on first Run, which takes a few seconds.

:::problems practice

## Lab

:::lab lessons/lesson17/vectorize.py
**A million dice games, and a covariance matrix.** Part 1 plays a game a million times: roll two dice and win if the sum is 10 or more. Time it as a Python loop and vectorized. Part 2 builds a year of synthetic prices for 10 stocks that share a market factor, then computes returns, volatilities and correlations without a single loop.

Starter code:

```python
"""Lesson 17 lab: loops vs vectorized NumPy."""
import random
import time

import numpy as np

N = 1_000_000

t0 = time.perf_counter()
random.seed(17)
wins = 0
# TODO 1: loop N times; roll two dice with random.randint(1, 6); count sums >= 10
...
loop_s = time.perf_counter() - t0

t0 = time.perf_counter()
rng = np.random.default_rng(17)
# TODO 2: rolls = rng.integers(...) with shape (N, 2); sum across axis 1;
#         count the sums >= 10 with a mask, and store it as an int in vec_wins
...
vec_s = time.perf_counter() - t0

print(f"loop:       {wins / N:.4f} win rate in {loop_s:.2f} s")
print(f"vectorized: {vec_wins / N:.4f} win rate in {vec_s:.3f} s")
print(f"exact:      {6 / 36:.4f}")

rng = np.random.default_rng(42)
days, stocks = 252, 10
market = rng.normal(0.0004, 0.01, size=(days, 1))     # one market return per day
betas = np.linspace(0.5, 1.5, stocks)                 # how much each stock follows the market
noise = rng.normal(0, 0.015, size=(days, stocks))     # each stock's own moves
daily = market * betas + noise                        # broadcasting: (252, 1) * (10,) -> (252, 10)
prices = 100 * np.cumprod(1 + daily, axis=0)          # compound the returns into prices
print("prices shape:", prices.shape)

# TODO 3: returns = simple returns from prices (one fewer row)
print("returns shape:", returns.shape)
# TODO 4: cov = np.cov(returns, rowvar=False)   (rowvar=False: columns are the variables)
print("cov shape:", cov.shape)
# TODO 5: annualized volatility = sqrt(diagonal of cov * 252)
print("annualized vols:", np.round(vols, 3))
corr = np.corrcoef(returns, rowvar=False)
off = corr[~np.eye(stocks, dtype=bool)]               # every entry except the diagonal of 1s
print(f"average correlation: {off.mean():.3f}, max: {off.max():.3f}")
```

Expected output (the timings depend on your laptop; everything else should match exactly):

```
loop:       0.1660 win rate in 0.62 s
vectorized: 0.1662 win rate in 0.037 s
exact:      0.1667
prices shape: (252, 10)
returns shape: (251, 10)
cov shape: (10, 10)
annualized vols: [0.243 0.268 0.248 0.266 0.29  0.286 0.315 0.296 0.305 0.348]
average correlation: 0.264, max: 0.509
```

The vols rise from left to right because higher-beta stocks pick up more of the market's moves. The correlations are positive because every stock shares the market factor. Annualizing with √252 assumes the days are independent; you'll question that in Lesson 23.

:::hint
TODO 2: `rolls = rng.integers(1, 7, size=(N, 2))`, then `vec_wins = int((rolls.sum(axis=1) >= 10).sum())`.
:::

:::hint
TODO 3: `returns = prices[1:] / prices[:-1] - 1`. The slices line up day t+1 against day t for every stock at once.
:::

:::hint
TODO 5: `vols = np.sqrt(np.diag(cov) * 252)`. `np.diag` pulls out the diagonal: each stock's variance.
:::
:::

```bash
git add lessons/lesson17
git commit -m "Lesson 17: NumPy vectorization lab"
git push
```

## Check yourself

1. Why is a NumPy operation so much faster than the same Python loop?
2. Will shapes `(5, 3)` and `(5,)` broadcast? What about `(5, 3)` and `(5, 1)`?
3. Why use `np.random.default_rng(seed)` instead of unseeded random numbers in research?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 3/16 = 3 × 0.0625 = **0.1875**. 1/7 ≈ **0.143**.
2. **7.07** (7.0711).
3. 84 − 4.2 = **79.8**, and 84 + 4.2 = **88.2**.

**Expected value**

1. Each roll succeeds with probability 1/6, so on average it takes **6** rolls. (For a success chance p, the expected wait is 1/p.)
2. Linearity: for each face, P(it appears at least once in 6 rolls) = 1 − (5/6)⁶ ≈ 0.665. Six faces: 6 × 0.665 ≈ **3.99**.

**Hidden-card market**

Round 1 fair value is 5.5 (the average of 1–10), so quote something like **4.5 @ 6.5**. Your friend **knows** the card, so a trade is information: if they buy at your ask, the card is probably high. You can't requote within a round here, but over 5 rounds expect to lose against a perfectly informed friend unless your width covers it. That's the adverse selection from Lesson 11. Widen it, or don't trade.

**Confidence intervals**

1. **5,280 feet** (5,280 ft).
2. **1898** (1898; renamed CME in 1919).
:::

:::reveal Check-yourself answers
1. The loop runs in compiled C over a contiguous block of same-typed numbers, so Python's per-item overhead (type checks, object creation) is paid once per operation instead of once per number.
2. `(5, 3)` and `(5,)`: no. Aligning from the right compares 3 with 5. `(5, 3)` and `(5, 1)`: yes, giving `(5, 3)`: the 1 stretches to 3.
3. A seed makes every run identical, so you (or a reviewer) can reproduce a result exactly, and differences between runs come from your code changes, not luck.
:::
