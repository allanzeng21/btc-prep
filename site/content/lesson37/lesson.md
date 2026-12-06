# Lesson 37 · Regression and ML for research rounds

**Goal:** predict next-period returns from related assets with lagged features, and evaluate the models honestly with **time-series cross-validation**. Compare OLS, ridge and a gradient-boosted model. Expect small, unstable edges, and learn to tell when a simple model wins.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (Green Book set, 3 min each) | 10 |
| Concept: lagged features, OLS, ridge and lasso, time-series CV, leakage | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: OLS vs ridge vs boosted trees, out of sample | 20 |

## Drill

1. (3 min) A model predicts the sign of tomorrow's return correctly 52% of the time over 1,000 days. Is that significantly better than 50%? (Use the normal approximation: sd of the hit rate ≈ √(0.25/n).)
2. (3 min) You regress y on x and get slope 0.5, with sd(x) = 2 and sd(y) = 4. What's the correlation of x and y? The R²?
3. (3 min) Market-making round: 3-dice sum. Record P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many bits are in a standard IPv4 address?
2. In what year did Harry Markowitz publish his Modern Portfolio Theory paper?

:::drill

## Concept

### 1. Lagged features

To predict tomorrow, use only what you know today: **lags**. For each related asset and each lag L = 1, 2, 3, make a column `r[k].shift(L)`. Then drop the first rows, which have missing lags. Every feature must be computable **before** the target's period starts; otherwise it's look-ahead (Lesson 36).

### 2. OLS, ridge and lasso

- **OLS** (ordinary least squares) finds coefficients that minimize squared error: what you did with `lstsq` in Lessons 18 and 24.
- **Ridge** adds a penalty α·Σβ² that shrinks coefficients toward zero. With many noisy features and a weak signal, shrinking reduces variance and usually predicts better out of sample.
- **Lasso** penalizes α·Σ|β|, which sets some coefficients exactly to zero: it selects features.

In scikit-learn they share one interface: `model.fit(X_train, y_train)`, then `model.predict(X_test)`.

### 3. Time-series cross-validation

Regular k-fold CV shuffles rows, which leaks the future into training. **Walk-forward** CV (`TimeSeriesSplit`) trains on everything up to a point and tests on the next block, then moves forward. Report the score **for each fold**: you'll see how unstable small edges are.

### 4. Leakage

Leakage is any way information from the test period reaches the model: features computed with future data, normalizing with the full-sample mean, tuning hyperparameters on the test folds, or overlapping targets. It produces great backtests and bad live results.

### 5. What a good result looks like

For daily returns, an out-of-sample **R² of 1–2%** is a strong result, and a hit rate of 53% can be worth trading. A flexible model (boosted trees) with a high in-sample R² and a negative out-of-sample R² has **memorized noise**. When the signal is weak, simple linear models with shrinkage often win.

**Common mistakes today:** shuffled CV on time series; standardizing with statistics from the whole sample; reporting in-sample R²; trusting one fold.

## Worked example

R² and the hit rate, by hand. Type this into `lessons/lesson37/worked.py`.

```python
# Lesson 37 worked example: out-of-sample R^2 and hit rate.
y = [0.010, -0.004, 0.003, -0.008, 0.006]
pred = [0.002, 0.001, 0.001, -0.002, 0.001]
mean_y = sum(y) / len(y)
ss_res = sum((a - b) ** 2 for a, b in zip(y, pred))
ss_tot = sum((a - mean_y) ** 2 for a in y)
hits = sum((a > 0) == (b > 0) for a, b in zip(y, pred)) / len(y)
print(f"R^2 {1 - ss_res / ss_tot:.3f}, hit rate {hits:.2f}")
```

Expected output:

```
R^2 0.284, hit rate 0.80
```

R² compares your errors with the errors of always predicting the mean. A negative R² means you'd have done better predicting the mean.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson37/models.py
**OLS vs ridge vs boosted trees, out of sample.** Six related assets share a market factor. The target Y depends a little on yesterday's A and B, and is otherwise noise. Build 21 lagged features (A–F and Y, lags 1–3), then compare three models with 5-fold walk-forward cross-validation.

Install scikit-learn first:

```bash
uv add --dev scikit-learn
```

Starter code:

```python
"""Lesson 37 lab: OLS vs ridge vs gradient boosting, out of sample."""
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import r2_score
from sklearn.model_selection import TimeSeriesSplit

rng = np.random.default_rng(37)
n = 3000
names = ["A", "B", "C", "D", "E", "F"]
market = rng.normal(0, 0.01, n)
r = pd.DataFrame({k: 0.7 * market + rng.normal(0, 0.01, n) for k in names})
# the target: a small real dependence on yesterday's A and B, and lots of noise
r["Y"] = 0.15 * r["A"].shift(1).fillna(0) - 0.10 * r["B"].shift(1).fillna(0) + rng.normal(0, 0.01, n)

# TODO 1: features = one column per asset in names + ["Y"] and lag L in (1, 2, 3), named
#         f"{k}_lag{L}", holding r[k].shift(L)  (a dict comprehension inside pd.concat(..., axis=1))
...
data = pd.concat([features, r["Y"].rename("target")], axis=1).dropna()
X, y = data.drop(columns="target").to_numpy(), data["target"].to_numpy()
print(f"{X.shape[0]} days, {X.shape[1]} lagged features")

models = {
    "OLS": LinearRegression(),
    "ridge": Ridge(alpha=0.05),
    "boosted trees": GradientBoostingRegressor(n_estimators=200, max_depth=3, random_state=0),
}
cv = TimeSeriesSplit(n_splits=5)
for name, model in models.items():
    scores, hits = [], []
    for train, test in cv.split(X):
        # TODO 2: fit on the training rows, predict the test rows; append the R^2 to
        #         scores and the share of matching signs (np.sign) to hits
        ...
    print(f"{name:<14} out-of-sample R^2 by fold {np.round(scores, 3)}  mean {np.mean(scores):+.4f}  hit rate {np.mean(hits):.3f}")

train_r2 = r2_score(y[:2000], models["boosted trees"].fit(X[:2000], y[:2000]).predict(X[:2000]))
print(f"boosted trees in-sample R^2 on its own training data: {train_r2:.3f}")
```

```bash
uv run python lessons/lesson37/models.py
```

Expected output when every TODO is done:

```
2997 days, 21 lagged features
OLS            out-of-sample R^2 by fold [-0.006 -0.009  0.03   0.028  0.024]  mean +0.0135  hit rate 0.532
ridge          out-of-sample R^2 by fold [0.015 0.004 0.029 0.028 0.026]  mean +0.0206  hit rate 0.536
boosted trees  out-of-sample R^2 by fold [-0.206 -0.115 -0.004 -0.007 -0.05 ]  mean -0.0764  hit rate 0.520
boosted trees in-sample R^2 on its own training data: 0.471
```

Read it the research-round way:

- **Ridge wins**: positive R² in every fold, about 2% on average, and a 53.6% hit rate. OLS is close but negative in the early folds, where it had less data to fit 21 coefficients.
- The edge is **small and unstable**: fold R² ranges from 0.4% to 2.9%.
- **Boosted trees** reach an R² of 0.47 on their own training data and are negative in every test fold. They memorized noise. A flexible model needs a strong signal and lots of data; neither is present here.

:::hint
TODO 1: `features = pd.concat({f"{k}_lag{L}": r[k].shift(L) for k in names + ["Y"] for L in (1, 2, 3)}, axis=1)`.
:::

:::hint
TODO 2: `model.fit(X[train], y[train])`, then `pred = model.predict(X[test])`, `scores.append(r2_score(y[test], pred))` and `hits.append(np.mean(np.sign(pred) == np.sign(y[test])))`.
:::

:::hint
If your numbers differ slightly, check your scikit-learn version, or whether you changed the feature order: the boosted-trees results depend on the column order.
:::
:::

```bash
git add lessons/lesson37 pyproject.toml uv.lock
git commit -m "Lesson 37: regression and ML out of sample"
git push
```

## Check yourself

1. Why is shuffled k-fold CV wrong for return prediction?
2. What does ridge's penalty do, and why does it help with weak signals?
3. A model has in-sample R² 0.4 and out-of-sample R² −0.05. What happened?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
1. sd ≈ √(0.25/1000) ≈ 0.0158, so 52% is 0.02/0.0158 ≈ **1.26 sd** above 50%: not significant on its own.
2. slope = corr × sd(y)/sd(x), so corr = 0.5 × 2/4 = **0.25**, and R² = **0.0625**.
3. Compare with your Lesson 26 game.

**Confidence intervals**

1. **32 bits** (32 bits (four octets)).
2. **1952** (Portfolio Selection, 1952).
:::

:::reveal Check-yourself answers
1. It puts future days into training and past days into testing, so the model uses information it wouldn't have had. Scores come out inflated.
2. It shrinks coefficients toward zero, trading a little bias for much less variance. With weak signals, the noise in OLS estimates is the bigger problem.
3. Overfitting: it learned noise in the training data that doesn't repeat.
:::
