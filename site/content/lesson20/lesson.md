# Lesson 20 · pandas II and plotting

**Goal:** summarize data by group, join tables, compute rolling statistics, and line series up across time with `shift`. Then make one clear chart with labeled axes and units.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: groupby, merge, pivot_table, rolling, shift, one good chart | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: rolling volatility for sector ETFs; lead-lag correlations | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 9/16 and 11/12 as decimals (3 places)?
2. √8 and √0.5 (3 places)?
3. A stock at 64 falls 5% two days running. Where is it?

**Expected value (4 min).**

1. You roll a die. You may stop and take the value in dollars, or roll once more and take the second value. What's the best strategy, and what is the game worth?
2. Three dice are rolled. What is the expected value of the **largest**? (You found this in Lesson 13. Now do it in under 3 minutes.)

**Hidden-card market (2 min).** 5 rounds with a friend, one card from 1–10. This time **you** look at the card and your friend makes the market. How do you decide whether to buy, sell or pass?

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many meters long is an Olympic swimming pool?
2. In what year did Amazon hold its IPO?

:::drill

## Concept

### 1. groupby: split, apply, combine

`df.groupby(key)` splits rows into groups, applies a summary to each, and combines the results:

```pycon
>>> trades = pd.DataFrame({"symbol": ["AAPL", "MSFT", "AAPL", "MSFT", "AAPL"],
...                        "qty": [100, 50, 200, 30, 10],
...                        "price": [189.5, 410.0, 190.0, 411.0, 191.0]})
>>> trades.groupby("symbol")["qty"].sum()
symbol
AAPL    310
MSFT     80
Name: qty, dtype: int64
>>> trades.groupby("symbol").agg(trades=("qty", "size"), volume=("qty", "sum"), high=("price", "max"))
```

You can group by anything with one value per row, including a computed Series like `returns.index.day_name()`.

### 2. merge and pivot_table

`pd.merge(left, right, on="date", how="left")` joins two tables like SQL: `how="inner"` keeps matching keys only, `"left"` keeps every row of the left table. `pivot_table` reshapes long data into a grid:

```python
trades.pivot_table(index="symbol", columns="side", values="qty", aggfunc="sum", fill_value=0)
```

For time series where keys don't match exactly ("the last quote at or before each trade"), use `pd.merge_asof`: the pandas version of `bisect_right(...) - 1` from Lesson 12.

### 3. rolling and shift

- `s.rolling(30).std()` computes the standard deviation over each trailing 30-row window (the first 29 are NaN). `.rolling(n).mean()` is a moving average.
- `s.shift(1)` moves values **down** one row: each row now holds **yesterday's** value. `s.shift(-1)` holds **tomorrow's**: a classic source of look-ahead bugs.

**Lead-lag:** does asset A today predict asset B tomorrow? Compare `a.shift(1)` (yesterday's A, lined up with today's B) with `b`: `a.shift(1).corr(b)`. A real effect shows up at one lag and not at the others.

### 4. One clear chart

A chart for a research write-up needs: a **title** that says what it shows, **axis labels with units**, a legend if there's more than one line, and nothing else. pandas plots straight to matplotlib:

```python
ax = df.plot(figsize=(9, 4))
ax.set_title("30-day rolling volatility, annualized")
ax.set_ylabel("volatility (fraction per year)")
plt.savefig("chart.png", dpi=120)
```

**Common mistakes today:** `shift(-1)` in a signal (it uses tomorrow); `rolling` on unsorted dates; `merge` creating duplicate rows because a key appears twice on both sides; charts without units.

### 5. Research workflow: joins, lagged features and rolling windows

You can study this lesson before advanced algorithms. The key idea behind an as-of join is simply: for every trade, find the most recent quote whose time is at or before the trade time. You do not need binary search yet; the algorithm comes later. For timed drills that refer to earlier algorithms or game-theory lessons, treat them as optional and revisit them later.

**Practice before the lab:** construct a dated price Series with eight observations. Create a two-period moving average, a one-period lag of that average, and daily returns. Write down the observation used on each row before looking at the output. Compare the lagged moving average with the current return without using a negative shift. This demonstrates why a strategy must not use information from the future.

:::hint
A trailing window at row t includes row t; if a trading signal must be known before row t, lag the calculated feature by one row. This is different from shifting prices backward to reveal tomorrow's close.
:::

## Worked example

Type this into `lessons/lesson20/worked.py`.

```python
# Lesson 20 worked example: groupby, pivot_table, shift, rolling.
import pandas as pd

trades = pd.DataFrame({
    "symbol": ["AAPL", "MSFT", "AAPL", "MSFT", "AAPL"],
    "side": ["BUY", "SELL", "SELL", "BUY", "BUY"],
    "qty": [100, 50, 200, 30, 10],
})
print(trades.groupby("symbol")["qty"].sum())
print(trades.pivot_table(index="symbol", columns="side", values="qty", aggfunc="sum", fill_value=0))

s = pd.Series([10.0, 11.0, 12.0, 11.0, 13.0])
print(pd.DataFrame({"s": s, "yesterday": s.shift(1), "avg3": s.rolling(3).mean()}))
```

Expected output:

```
symbol
AAPL    310
MSFT     80
Name: qty, dtype: int64
side    BUY  SELL
symbol           
AAPL    110   200
MSFT     30    50
      s  yesterday       avg3
0  10.0        NaN        NaN
1  11.0       10.0        NaN
2  12.0       11.0  11.000000
3  11.0       12.0  11.333333
4  13.0       11.0  12.000000
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson20/sectors.py
**Rolling volatility for sector ETFs, and a lead-lag hunt.** Synthetic daily returns for four sector ETFs (tech, energy, utilities, financials), with a calm first year and a wild second year. Then two series where one secretly follows the other by a day: find the lag.

Starter code:

```python
"""Lesson 20 lab: rolling volatility and lead-lag correlations."""
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

rng = np.random.default_rng(20)
days = pd.bdate_range("2024-01-02", periods=500)
vols = {"XLK": 0.016, "XLE": 0.020, "XLU": 0.009, "XLF": 0.013}
calm_then_wild = np.where(np.arange(500) < 250, 0.8, 1.4)    # volatility regime
rets = pd.DataFrame({k: rng.normal(0.0003, v, 500) * calm_then_wild for k, v in vols.items()}, index=days)

# TODO 1: roll = 30-day rolling std of rets, annualized with sqrt(252)
print(roll.iloc[[29, 249, 499]].round(3))
# TODO 2: print which ETF is most volatile on the last day (idxmax on the last row)

# TODO 3: plot roll with a title, y label with units, and x label; save it
#         to lessons/lesson20/rolling_vol.png (plt.tight_layout() first stops labels being cut off)
print("saved lessons/lesson20/rolling_vol.png")

a = pd.Series(rng.normal(0, 0.01, 500), index=days)
b = 0.6 * a.shift(1) + pd.Series(rng.normal(0, 0.008, 500), index=days)
# TODO 4: for lag in -2..2, print the correlation of a.shift(lag) with b
```

You already added matplotlib in Lesson 10. Run it:

```bash
uv run python lessons/lesson20/sectors.py
```

Expected output:

```
              XLK    XLE    XLU    XLF
2024-02-12  0.210  0.247  0.123  0.148
2024-12-16  0.173  0.277  0.103  0.153
2025-12-01  0.395  0.390  0.238  0.279
most volatile on the last day: XLK
saved lessons/lesson20/rolling_vol.png
corr(a shifted by -2, b) = -0.077
corr(a shifted by -1, b) = +0.034
corr(a shifted by +0, b) = -0.095
corr(a shifted by +1, b) = +0.602
corr(a shifted by +2, b) = +0.062
```

Open the PNG. The volatility regime change shows up as all four lines jumping in early 2025. Rolling volatility moves around a lot even within a regime: 30 days is a small sample. In the lead-lag table, only lag +1 stands out, so yesterday's `a` predicts today's `b`. The other correlations, around ±0.08, are what noise looks like with 500 days.

:::hint
TODO 1: `roll = rets.rolling(30).std() * np.sqrt(252)`.
:::

:::hint
TODO 3: `ax = roll.plot(figsize=(9, 4))`, then `ax.set_title(...)`, `ax.set_ylabel(...)`, `ax.set_xlabel(...)`, `plt.tight_layout()`, `plt.savefig("lessons/lesson20/rolling_vol.png", dpi=120)`.
:::

:::hint
TODO 4: `for lag in range(-2, 3): print(f"corr(a shifted by {lag:+d}, b) = {a.shift(lag).corr(b):+.3f}")`. `corr` skips the NaN rows that `shift` creates.
:::
:::

```bash
git add lessons/lesson20
git commit -m "Lesson 20: pandas II; rolling vol and lead-lag lab"
git push
```

## Check yourself

1. What does `s.shift(1)` do, and why is `s.shift(-1)` dangerous in a trading signal?
2. When would you use `merge_asof` instead of `merge`?
3. Name three things every research chart needs.

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 9/16 = **0.5625**; 11/12 ≈ **0.917**.
2. √8 = 2√2 ≈ **2.828**; √0.5 = 1/√2 ≈ **0.707**.
3. 64 × 0.95 = 60.8, then 60.8 × 0.95 = **57.76**.

**Expected value**

1. A reroll is worth 3.5 on average. So keep 4, 5 or 6 and reroll 1, 2 or 3. Value = (1/2)(average of 4, 5, 6) + (1/2)(3.5) = 0.5 × 5 + 0.5 × 3.5 = **4.25**. Lesson 22's lab builds on this.
2. 1071/216 ≈ **4.96**.

**Hidden-card market**

Now you're the informed one. Compare the card to their quote: **buy** if the card is above their ask, **sell** if it's below their bid, otherwise pass. Your expected profit per round is large unless their market is very wide, which is exactly why they should quote wide against you.

**Confidence intervals**

1. **50 m**.
2. **1997** (May 15, 1997).
:::

:::reveal Check-yourself answers
1. It moves each value down a row, so each date holds the previous date's value (yesterday's information). `shift(-1)` puts **tomorrow's** value on today's row, and a signal built from it trades on information you wouldn't have yet.
2. When keys don't match exactly and you want the most recent row at or before each key, e.g. the last quote before each trade.
3. A title saying what it shows, axis labels **with units**, and a legend when there's more than one series.
:::
