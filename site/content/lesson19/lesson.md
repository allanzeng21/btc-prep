# Lesson 19 · pandas I

**Goal:** load, clean and slice time series with pandas: label-based indexing, dates as the index, missing data, resampling to weekly and monthly, and returns. Then point it at your own drill history.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: Series and DataFrame, loc vs iloc, DatetimeIndex, missing data, resample, pct_change | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: clean five years of prices; returns at three frequencies; your drills.csv | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 0.0625 as a fraction? 5/6 as a decimal (3 places)?
2. √0.09 and √0.9 (2 places)?
3. 1,240 × 0.95?

**Expected value (4 min).**

1. A die is rolled until the first 6. What is the expected **sum of all the rolls before** the 6 (not counting it)?
2. You draw cards from a shuffled deck without replacement. What is the expected number of cards drawn before the first ace?

**Hidden-card market (2 min).** Play 5 rounds with a friend: one card from 1–10, but now you may **change your quote** after seeing whether they want to buy or sell, once per round. How does that change your opening width?

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many counties are in California?
2. In what year was the US Securities and Exchange Commission (SEC) established?

:::drill

## Concept

### 1. Series and DataFrame

`pandas` (imported as `pd`) is NumPy with **labels**. A **Series** is one column of values plus an **index** (the row labels). A **DataFrame** is a table of Series sharing one index.

```pycon
>>> import pandas as pd
>>> s = pd.Series([189.5, 190.1, 188.7], index=["mon", "tue", "wed"])
>>> s["tue"]
np.float64(190.1)
>>> df = pd.DataFrame({"AAPL": [189.5, 190.1], "MSFT": [410.0, 412.5]}, index=["mon", "tue"])
>>> df["MSFT"]          # one column: a Series
>>> df.shape
(2, 2)
```

Operations between two Series **align on the index**: rows are matched by label, not position. That's pandas's superpower and its most common surprise.

### 2. loc vs iloc

- `.loc[...]` selects by **label**: `df.loc["tue", "AAPL"]`, `df.loc["mon":"tue"]`. Label slices **include** the end.
- `.iloc[...]` selects by **position**: `df.iloc[0]`, `df.iloc[-1]`, `df.iloc[:, 1]`. Position slices exclude the end, like lists.

A boolean mask works in `.loc`: `df.loc[df["AAPL"] > 190]`.

### 3. Dates as the index

Convert date strings with `pd.to_datetime`, and make them the index. A **DatetimeIndex** unlocks date slicing and resampling:

```python
df = pd.read_csv("prices.csv", parse_dates=["date"]).set_index("date").sort_index()
df.loc["2024-03"]                  # every row in March 2024
df.loc["2024-01-01":"2024-06-30"]  # a date range
```

### 4. Missing data, resample, pct_change

Missing values are `NaN`. Find them with `.isna()`, drop them with `.dropna()`, or fill them: `.ffill()` (**forward fill**, carry the last known value forward) or `.bfill()` (**backfill**, pull the *next* value back). **Backfill uses the future**: on a backtest it's a bug that makes results look better than they could have been. Forward fill is safe only if the value was actually **known** at the date it's carried from, which comes up in the practice problems.

**Resampling** changes the frequency: `s.resample("W-FRI").last()` takes the last price of each week ending Friday; `"ME"` is month end. `.pct_change()` gives the simple return from each row to the next (the first is `NaN`).

```pycon
>>> s = pd.Series([100.0, 110.0, 99.0], index=pd.to_datetime(["2024-01-31", "2024-02-29", "2024-03-29"]))
>>> s.pct_change()
2024-01-31    NaN
2024-02-29    0.1
2024-03-29   -0.1
dtype: float64
```

**Common mistakes today:** `df.loc[0]` on a date index (use `iloc`); assuming rows line up by position across two Series; `bfill` in a backtest; resampling before sorting the index; `SettingWithCopyWarning` (or silently unchanged data) from changing a slice: take a `.copy()` first.

### 5. From arrays and dictionaries to labeled tables

In Python you used dictionaries to match weights and returns by a stock symbol. pandas Series use the same idea: **labels** protect you when rows arrive in a different order.

```python
import pandas as pd
w = pd.Series({"X": 0.6, "Y": 0.4})
r = pd.Series({"Y": -0.05, "X": 0.10})
print((w * r).round(3))
print(round(float((w * r).sum()), 3))
```

The output has one product per label, then a weighted total of 0.04. This only works as intended if the symbols match: inspect both indexes before multiplying. Missing symbols can produce NaN, and sum normally skips NaN; don't silently treat missing positions as zero.

**Choosing the right tool:**

| I need to… | Reach for… |
|---|---|
| Look up a ticker by name | dict[key] or Series.loc[key] |
| Get the first row regardless of its label | .iloc[0] |
| Pick observations by a condition | .loc[mask] |
| Turn prices into returns | .pct_change() |
| Find missing data | .isna() |
| Aggregate by week or month | .resample() after sorting dated data |

**Research checkpoint:** create a DataFrame of five dates and two fictional stock prices. Include one missing price. Inspect the columns, shape, and missing values; sort by date; compute one-day returns for each asset without inventing future values. Explain why you chose to drop, retain or forward-fill the missing observation. Use an explicit data policy; `pct_change(fill_method=None)` avoids implicitly filling missing prices.

:::hint
A DataFrame column is a Series. The first price has no previous observation, so the first simple return is missing by definition. Do not replace it with a real zero return unless the task explicitly requires that convention.
:::

## Worked example

Type this into `lessons/lesson19/worked.py`.

```python
# Lesson 19 worked example: alignment, loc/iloc, resample.
import pandas as pd

idx = pd.to_datetime(["2024-01-02", "2024-01-03", "2024-01-04", "2024-01-08", "2024-02-01"])
spy = pd.Series([470.0, 468.0, 467.0, 474.0, 482.0], index=idx)
qqq = pd.Series([405.0, 401.0, 396.0], index=idx[[0, 1, 3]])

both = pd.DataFrame({"spy": spy, "qqq": qqq})
print(both)
print(both.dropna().pct_change().round(4))
print(spy.iloc[-1], spy.loc["2024-01-03"])
print(spy.resample("ME").last())
```

Expected output:

```
              spy    qqq
2024-01-02  470.0  405.0
2024-01-03  468.0  401.0
2024-01-04  467.0    NaN
2024-01-08  474.0  396.0
2024-02-01  482.0    NaN
               spy     qqq
2024-01-02     NaN     NaN
2024-01-03 -0.0043 -0.0099
2024-01-08  0.0128 -0.0125
482.0 468.0
2024-01-31    474.0
2024-02-29    482.0
Freq: ME, dtype: float64
```

Building the DataFrame aligned the two Series by date and put `NaN` where QQQ had no price. `dropna` then kept only the shared dates.

## Practice problems

These load pandas on first Run, which takes several seconds.

:::problems practice

## Lab

:::lab lessons/lesson19/prices.py
**Clean five years of prices, compute returns, and analyze your drills.** First generate the messy data file. It has duplicate rows, a missing price, a bad price and gaps, as real downloads do. Create `lessons/lesson19/make_prices.py`:

```python
"""Write a messy five-year daily price file to lessons/lesson19/prices_raw.csv."""
import numpy as np
import pandas as pd

rng = np.random.default_rng(19)
days = pd.bdate_range("2021-01-04", "2025-12-31")        # business days
close = 100 * np.cumprod(1 + rng.normal(0.0004, 0.012, len(days)))
df = pd.DataFrame({"date": days.strftime("%Y-%m-%d"), "close": close.round(2)})
df = df.drop(index=[50, 51, 300, 777]).reset_index(drop=True)
df.loc[100, "close"] = np.nan
df.loc[400, "close"] = -1.0
df = pd.concat([df, df.iloc[[10, 200]]]).sort_values("date").reset_index(drop=True)
df.to_csv("lessons/lesson19/prices_raw.csv", index=False)
print("wrote", len(df), "rows")
```

```bash
uv run python lessons/lesson19/make_prices.py
```

Then the starter for `lessons/lesson19/prices.py`:

```python
"""Lesson 19 lab: clean prices, returns at three frequencies, drills.csv."""
import pandas as pd

raw = pd.read_csv("lessons/lesson19/prices_raw.csv")
print("raw rows:", len(raw))
# TODO 1: print the number of duplicate dates, missing closes, and non-positive closes
#         (.duplicated().sum(), .isna().sum(), (raw["close"] <= 0).sum())

# TODO 2: drop duplicate dates, drop rows with close <= 0, convert "date" with
#         pd.to_datetime, make it the index, sort it, take the "close" column as a
#         Series s, and drop the NaN
print("clean rows:", len(s), "from", s.index[0].date(), "to", s.index[-1].date())

# TODO 3: daily = s.pct_change().dropna(); weekly with resample("W-FRI").last();
#         monthly with resample("ME").last()
for name, r in [("daily", daily), ("weekly", weekly), ("monthly", monthly)]:
    print(f"{name:<8} n={len(r):>5}  mean {r.mean():+.4%}  std {r.std():.4%}")
print("best month:", monthly.idxmax().strftime("%Y-%m"), f"{monthly.max():+.2%}")

d = pd.read_csv("drills.csv", parse_dates=["date"]).set_index("date")
# TODO 4: add a column zetamac_best = the larger of zetamac1 and zetamac2
#         (d[["zetamac1", "zetamac2"]].max(axis=1)), then print describe() for
#         zetamac_best, prob_correct and ci_hits, keeping the count, mean and max rows
```

Run it from the repo root:

```bash
uv run python lessons/lesson19/prices.py
```

Expected output (the drills table at the end comes from **your** `drills.csv`, so yours will differ; this one is from four days of data):

```
raw rows: 1301
duplicate dates: 2
missing closes: 1
non-positive closes: 1
clean rows: 1297 from 2021-01-04 to 2025-12-31
daily    n= 1296  mean +0.0270%  std 1.1723%
weekly   n=  260  mean +0.1309%  std 2.7457%
monthly  n=   59  mean +0.5517%  std 5.6460%
best month: 2022-04 +13.69%
       zetamac_best  prob_correct  ci_hits
count          4.00           4.0      4.0
mean          41.25           2.0      1.5
max           47.00           2.0      3.0
```

Look at the std column: weekly is about √5 ≈ 2.2 times daily and monthly about √21 times. That "volatility grows with the square root of time" rule holds when returns are independent from day to day.

:::hint
TODO 2, step by step: `df = raw.drop_duplicates(subset="date")`, then `df = df[~(df["close"] <= 0)]`. Writing `~(... <= 0)` instead of `> 0` keeps the NaN row for now. Then `df["date"] = pd.to_datetime(df["date"])` and `s = df.set_index("date")["close"].sort_index().dropna()`.
:::

:::hint
TODO 3: `weekly = s.resample("W-FRI").last().pct_change().dropna()`.
:::

:::hint
If pandas warns about `SettingWithCopyWarning` in TODO 2, put `.copy()` after the filtering line: `df = df[~(df["close"] <= 0)].copy()`.
:::
:::

```bash
git add lessons/lesson19
git commit -m "Lesson 19: pandas I; cleaning and resampling lab"
git push
```

## Check yourself

1. What's the difference between `df.loc["2024-01-03"]` and `df.iloc[1]`?
2. You add two Series with different date indexes. What happens on dates only one of them has?
3. Why is `bfill` dangerous in a backtest?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 0.0625 = **1/16**. 5/6 ≈ **0.833**.
2. √0.09 = **0.3**; √0.9 ≈ **0.95** (0.9487).
3. 1,240 − 62 = **1,178**.

**Expected value**

1. The number of rolls before the 6 averages 5 (6 rolls in all, minus the 6 itself), and each of those rolls is a non-6, averaging 3. So 5 × 3 = **15**.
2. Each of the 48 non-aces comes before all 4 aces with probability 1/5 (it's equally likely to be in any of 5 positions relative to the aces). By linearity: 48 / 5 = **9.6**.

**Hidden-card market**

If you can requote after seeing their side, you're less exposed to adverse selection, so you can open **tighter** (say 5 @ 6 around 5.5), then move away when they show interest. Real market makers do exactly this: they quote tight and update fast.

**Confidence intervals**

1. **58 counties**.
2. **1934** (Securities Exchange Act of 1934).
:::

:::reveal Check-yourself answers
1. `.loc["2024-01-03"]` finds the row **labeled** that date; `.iloc[1]` takes the second row by **position**, whatever its label.
2. pandas aligns on the index first, so those dates appear in the result with `NaN`.
3. It fills a missing value with a **later** observation, so on that date your strategy "knows" a price it couldn't have seen yet. Results look better than anything you could have actually traded.
:::
