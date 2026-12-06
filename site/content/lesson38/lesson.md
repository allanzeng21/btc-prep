# Lesson 38 · Mock research challenge 2

**Goal:** a second research rehearsal, **tighter** than Checkpoint 3: 2 hours on a fresh dataset. Deliver a short answer: **the signal, its out-of-sample strength, its costs, and the risk that it's spurious.** Then review your workflow against Checkpoint 3.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (Green Book set, 3 min each) | 10 |
| Concept: the 2-hour plan and the answer format | 5 |
| Worked example | 5 |
| Practice problems (warm-up helpers) | 15 |
| Challenge (lab) | 120 |
| Review | 15 |

## Drill

1. (3 min) A signal's daily correlation with next-day returns is 0.1. Roughly how many days of data do you need for a t-stat of 3? (t ≈ corr × √n.)
2. (3 min) Train-period Sharpe 2.5, test-period Sharpe 1.0. Give two reasons the test number is lower.
3. (3 min) Market-making round: hidden card with an informed partner. Record P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. What is Earth's mean radius, in kilometers?
2. In what year did GameStop's short squeeze peak above $480 intraday?

:::drill

## Concept

### The 2-hour plan

| Minutes | Step |
|---|---|
| 0–15 | Load, look, plot. Find the format, the date range, the problems. |
| 15–35 | Clean and log every fix. |
| 35–85 | Search for signals: lead-lag across assets, and any extra columns (they're there for a reason). |
| 85–105 | Test the best candidate honestly: train on the first half, test on the second, with costs. |
| 105–120 | Write the answer. |

Have your helpers ready, from Lessons 24, 36 and 37: cleaning, a lead-lag table, a backtester with costs, a Sharpe function, and a time split. That's what today's practice problems warm up.

### The answer format (half a page)

1. **Signal**: what predicts what, with the rule you'd trade.
2. **Out-of-sample strength**: correlation, Sharpe and hit rate on the **test** half, with the number of days.
3. **Costs**: the Sharpe after a realistic cost (5 bps per trade), and the number of trades.
4. **Risk it's spurious**: how many things you tested, whether it held in both halves, whether there's a reason for it.
5. **Data problems** found and fixed.

## Worked example

Long format to wide, and a first stale-price check. Type this into `lessons/lesson38/worked.py`.

```python
# Lesson 38 worked example: pivot a long table, then count zero returns.
import pandas as pd

long = pd.DataFrame({"date": ["2024-01-03", "2024-01-02", "2024-01-02", "2024-01-03", "2024-01-04", "2024-01-04"],
                     "symbol": ["A", "B", "A", "B", "A", "B"],
                     "close": [10.5, 20.0, 10.0, 20.0, 10.2, 20.0]})
wide = long.pivot(index="date", columns="symbol", values="close").sort_index()
print(wide)
print((wide.pct_change() == 0).sum().to_dict())
```

Expected output:

```
symbol         A     B
date                  
2024-01-02  10.0  20.0
2024-01-03  10.5  20.0
2024-01-04  10.2  20.0
{'A': 0, 'B': 2}
```

B never moves: in real data that's a stale feed until proven otherwise.

## Practice problems

Warm-ups: 3 minutes each, then start the clock.

:::problems practice

## Lab

:::lab lessons/lesson38/research2.py
**Mock research challenge 2.** Set a **2-hour** timer before you open the data.

**Data.** `research2.csv` has about four years of daily data for five made-up assets (PAX, QRY, RHO, SIG, TAU) and a daily **sentiment** index. Copy it next to your work:

```bash
mkdir -p lessons/lesson38
cp site/content/lesson38/research2.csv lessons/lesson38/
```

The columns are `date`, `symbol`, `close` and `sentiment` (the same sentiment value appears on every symbol's row for a date).

**Deliver** the half-page answer in the format above, at the top of `research2.py` (or a notebook), backed by code that reruns from scratch. Use 5 bps per trade as the cost.

There's no expected output: this is your research. The answer key lists what was planted. **Don't open it until your 2 hours are up.**

:::hint
The file is in **long** format (one row per date and symbol) and in random order. `df.pivot(index="date", columns="symbol", values="close")` makes the wide price table, after you've dealt with duplicates.
:::

:::hint
Plot every price series. One of them has a flat stretch, which isn't a calm market.
:::

:::hint
Two candidates stand out. Test each in **both halves** of the sample before you believe it.
:::
:::

```bash
git add lessons/lesson38
git commit -m "Mock research challenge 2"
git push
```

### Review (15 minutes)

Compare with Checkpoint 3, and write the answers in your notes:

1. Where did the time go? Which step ran over?
2. Which helper did you wish you'd had ready? Write it now and save it in `lessons/helpers.py`.
3. Did your answer state out-of-sample numbers, costs and the risk of a false discovery?

## Check yourself

1. Why report the test-half Sharpe rather than the full-sample one?
2. A relationship is strong in the first half and absent in the second. What do you report?
3. What's the danger of a data feed that repeats the same price for days?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
1. 3 = 0.1 × √n, so √n = 30 and n ≈ **900** days.
2. Selection (you picked the rule that looked best on the training data), and the edge itself decaying or the regime changing. Also plain noise: Sharpe ratios estimated from a couple of years carry an SE of about 0.7 per half-sample.
3. Compare with your Lesson 27 game.

**Confidence intervals**

1. **6,371 km** (about 6,371 km).
2. **2021** (January 28, 2021).
:::

:::reveal Mock challenge 2 answer key (open only after your 2 hours)
**Planted data problems**

- Long format, rows in **random order**: sort by date after pivoting.
- One **duplicated** row: PAX on 2023-05-02.
- **TAU missing** on 2024-01-10, 01-11 and 01-12 (3 NaNs after pivoting).
- **SIG stale feed**: its price is stuck at the 2024-06-17 value from 2024-06-18 to 2024-07-01 (10 days of zero returns, then a catch-up jump). Drop those days from SIG's returns, or at least don't trust them.

**Planted relationships**

- **The real signal: yesterday's sentiment predicts RHO's return today.** Correlation ≈ 0.16 in the first half and ≈ 0.12 in the second (about 500 days each). Trading the sign of yesterday's sentiment on RHO: Sharpe ≈ 2.5 in the first half and **≈ 1.0 in the second**, ≈ 0.7 after 5 bps per trade (about 130 trades per half). Real, but much weaker out of sample than in sample: report the test number.
- **The trap: PAX leads QRY.** The lag-1 correlation is 0.17 in the first half and **0.01** in the second: the relationship broke around September 2023. Full-sample it shows t ≈ 2.9, which looks convincing until you split the sample. Flag it as unreliable.
- TAU is pure noise; SIG and the others share a market factor.
:::

:::reveal Check-yourself answers
1. The full sample includes the period you used to choose the rule, so it's biased upward. The test half is the only honest estimate of what you'd get trading it.
2. That it isn't reliable: it may have existed and stopped, or never been real. Don't trade it without a reason to believe it's come back.
3. Zero returns for days, then one big catch-up return: volatility looks lower than it is, correlations get distorted, and a backtest can "trade" prices that didn't exist.
:::
