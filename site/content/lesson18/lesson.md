# Lesson 18 · Linear algebra and regression

**Goal:** solve linear systems, fit a regression by least squares, and read a covariance matrix's eigenvectors. This is Math 54 in code. You'll estimate a stock's **beta** to the market and hedge it out.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: Ax = b, least squares, why not invert XᵀX, eigenvectors of covariance | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: beta to SPY by OLS, then hedge it | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 5/8 and 7/16 as decimals?
2. √200 to 1 decimal?
3. 260 × 1.05 and 260 × 0.95?

**Expected value (4 min).**

1. 10 people put their hats in a pile and each takes one at random. What is the expected number who get their own hat?
2. You flip a fair coin until you get heads. You win $2 for every tail before the first head. What is the expected payout?

**Hidden-card market (2 min).** Play 5 rounds with a friend as in Lesson 17, but this time the friend draws **two** cards from 1–10 (without replacement) and the market is on their **sum**. What's your round-1 market?

**Confidence intervals (1 min).** Give a 90% range for each.

1. What is the speed of light in a vacuum, in kilometers per second?
2. In what year did the Flash Crash drop the Dow nearly 1,000 points in minutes?

:::drill

## Concept

### 1. Solving Ax = b

A system of linear equations is one matrix equation. Two assets, and you want quantities `x` so the portfolio has a given value and a given market exposure:

```
  100 x₁ +  50 x₂ = 10,000      (total value)
  1.2 x₁ + 0.8 x₂ = 130         (beta-weighted exposure)
```

```pycon
>>> import numpy as np
>>> A = np.array([[100.0, 50.0], [1.2, 0.8]])
>>> b = np.array([10_000.0, 130.0])
>>> np.linalg.solve(A, b)
array([ 75., 50.])
```

`np.linalg.solve` needs a square matrix with an exact solution. Use it; don't compute `np.linalg.inv(A) @ b`, which is slower and less accurate.

### 2. Least squares and regression

With more equations than unknowns (500 days, 2 coefficients), there's usually no exact solution. **Least squares** picks the `x` that makes `‖Ax − b‖²` (the sum of squared errors) as small as possible. A regression of a stock's returns `y` on the market's returns `m` is exactly this:

y = α + β·m + noise

Build the **design matrix** `X` with a column of ones (for α) and a column of market returns (for β), then:

```python
X = np.column_stack([np.ones(len(m)), m])
(alpha, beta), *_ = np.linalg.lstsq(X, y, rcond=None)
```

**Beta** measures how much the stock moves per 1% market move. Beta 1.3 means a 1% market move goes with a 1.3% stock move on average. `*_` collects lstsq's other return values, which you don't need here.

### 3. Why you never invert XᵀX

The textbook formula is β̂ = (XᵀX)⁻¹Xᵀy. It's correct on paper but fragile in floats: forming XᵀX **squares** the matrix's **condition number** (a measure of how much rounding errors get amplified). When two columns are nearly the same (two highly correlated signals), XᵀX is nearly singular and the inverse amplifies rounding noise into garbage. `lstsq` uses a stable method (the SVD) that never forms XᵀX. **Rule:** `lstsq` or `solve`, never `inv`.

### 4. Eigenvectors of a covariance matrix

For a covariance matrix C, an **eigenvector** v satisfies Cv = λv: a direction that C only stretches, by the **eigenvalue** λ. For returns, eigenvectors are portfolios that don't move together, and each λ is that portfolio's variance. The one with the largest λ is the **first principal component (PC1)**: the single direction that explains the most variance.

```python
C = np.cov(R, rowvar=False)        # R is (days, stocks)
vals, vecs = np.linalg.eigh(C)     # eigh: for symmetric matrices; ascending order
pc1 = vecs[:, -1]                  # the last column goes with the largest value
share = vals[-1] / vals.sum()      # fraction of total variance explained
```

For stocks, PC1 usually has every weight with the **same sign**: it's "the market", everything moving together. It often explains 30–50% of the variance of a group of stocks.

**Common mistakes today:** forgetting the column of ones (forces α = 0); `np.linalg.inv`; reading `eigh`'s first column instead of the last; treating an eigenvector's overall sign as meaningful (−v is just as valid).

## Worked example

Type this into `lessons/lesson18/worked.py`. With noise-free data, regression recovers the line exactly.

```python
# Lesson 18 worked example: lstsq recovers alpha and beta.
import numpy as np

m = np.array([-0.02, -0.01, 0.0, 0.01, 0.03])     # market returns
y = 0.001 + 1.5 * m                               # a stock with alpha 0.001, beta 1.5

X = np.column_stack([np.ones(len(m)), m])
(alpha, beta), *_ = np.linalg.lstsq(X, y, rcond=None)
print(f"alpha {alpha:.4f}  beta {beta:.4f}")

A = np.array([[100.0, 50.0], [1.2, 0.8]])
b = np.array([10_000.0, 130.0])
print(np.linalg.solve(A, b))

C = np.array([[4.0, 2.0], [2.0, 3.0]])
vals, vecs = np.linalg.eigh(C)
print(vals.round(3), f"PC1 explains {vals[-1] / vals.sum():.1%}")
```

Expected output:

```
alpha 0.0010  beta 1.5000
[75. 50.]
[1.438 5.562] PC1 explains 79.5%
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson18/beta.py
**Estimate beta, then hedge it out.** You'll use synthetic returns with a known beta of 1.3 so you can check the estimate. (To try real data later: `uv add yfinance`, and download daily closes for a stock and SPY. Use adjusted prices.)

First add statsmodels, the standard statistics package:

```bash
uv add statsmodels
```

Starter code:

```python
"""Lesson 18 lab: beta by OLS, checked with statsmodels, then hedged."""
import numpy as np
import statsmodels.api as sm

rng = np.random.default_rng(18)
days = 500
spy = rng.normal(0.0004, 0.011, size=days)
stock = 0.0002 + 1.3 * spy + rng.normal(0, 0.012, size=days)   # true alpha 0.0002, beta 1.3

# TODO 1: design matrix X (ones and spy), then alpha, beta from np.linalg.lstsq
print(f"lstsq:       alpha {alpha:.6f}  beta {beta:.4f}")

model = sm.OLS(stock, sm.add_constant(spy)).fit()
# TODO 2: print the same line from model.params[0], model.params[1], and model.bse[1]
#         (bse = the standard error of each coefficient)
print(f"R-squared: {model.rsquared:.3f}")

# TODO 3: hedged = stock minus beta times spy (short beta dollars of SPY per dollar of stock)
vol = lambda r: r.std(ddof=1) * np.sqrt(252)
print(f"annualized vol: stock {vol(stock):.3f}  hedged {vol(hedged):.3f}  spy {vol(spy):.3f}")
print(f"correlation with SPY: stock {np.corrcoef(stock, spy)[0, 1]:.3f}  hedged {np.corrcoef(hedged, spy)[0, 1]:.3f}")
```

Expected output when every TODO is done:

```
lstsq:       alpha -0.000208  beta 1.3046
statsmodels: alpha -0.000208  beta 1.3046  (std err 0.0471)
R-squared: 0.606
annualized vol: stock 0.306  hedged 0.192  spy 0.182
correlation with SPY: stock 0.779  hedged -0.000
```

Three things to notice:

- The beta estimate (1.3046) is within one standard error (0.047) of the true 1.3. The **alpha estimate is negative** even though the true alpha is positive: 500 days of noise swamp a 0.02%-a-day edge. Alpha is much harder to measure than beta.
- Hedging cut the volatility from 30.6% to 19.2%. What remains is the stock's own risk.
- The hedged returns have exactly zero correlation with SPY (−0.000 is rounding). That's a property of least squares: the leftover errors are always uncorrelated with the regressors.

:::hint
TODO 1: `X = np.column_stack([np.ones(days), spy])`, then `coef, *_ = np.linalg.lstsq(X, stock, rcond=None)` and `alpha, beta = coef`.
:::

:::hint
TODO 2: `print(f"statsmodels: alpha {model.params[0]:.6f}  beta {model.params[1]:.4f}  (std err {model.bse[1]:.4f})")`.
:::

:::hint
If `beta` comes out near 0.8, your X columns are the wrong way around or you regressed spy on stock. The **stock** is the `y`.
:::
:::

```bash
git add lessons/lesson18 pyproject.toml uv.lock
git commit -m "Lesson 18: linear algebra; beta and hedging lab"
git push
```

## Check yourself

1. Why does the design matrix need a column of ones?
2. Why is `np.linalg.lstsq` preferred to computing (XᵀX)⁻¹Xᵀy?
3. PC1 of 10 stocks' returns has all positive weights and explains 45% of variance. What is it, economically?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 5/8 = **0.625**, 7/16 = **0.4375**.
2. √200 = 10√2 ≈ **14.1**.
3. 260 + 13 = **273**; 260 − 13 = **247**.

**Expected value**

1. Linearity: each person gets their own hat with probability 1/10, so the expected number is 10 × 1/10 = **1**. The same holds for any number of people.
2. The number of tails before the first head averages 1 (P(k tails) = (1/2)^(k+1), mean 1). So the expected payout is **$2**.

**Hidden-card market**

The sum of two different cards from 1–10 averages 2 × 5.5 = **11**. Something like **9.5 @ 12.5**, wider than for one card because the range is 3–19, and your friend still knows the answer.

**Confidence intervals**

1. **299,792 km/s** (about 300,000 km/s).
2. **2010** (May 6, 2010).
:::

:::reveal Check-yourself answers
1. Without it the line is forced through the origin (α = 0), which biases β whenever the true intercept isn't zero.
2. Forming XᵀX squares the condition number, so rounding errors are amplified much more, especially with correlated columns. lstsq solves the problem stably without forming it.
3. The market factor: every stock moving together. Its eigenvalue is the variance of that common move, and 45% of the total variance is shared, systematic risk that diversifying across these 10 stocks can't remove.
:::
