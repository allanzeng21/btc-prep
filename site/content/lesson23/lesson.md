# Lesson 23 · Statistics: CLT, intervals, tests, bootstrap

**Goal:** tell a real edge from luck. Use the central limit theorem, confidence intervals, p-values and the bootstrap, and learn the two traps that sink most backtests: tiny samples and testing many ideas until one "works".

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: LLN and CLT, confidence intervals, tests and p-values, multiple testing, the bootstrap | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: bootstrap a strategy's mean P&L; 20 random signals | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 3/7 to 3 places? 0.0375 as a fraction?
2. √252 to 1 decimal? (You'll use it constantly: it annualizes daily volatility.)
3. 1,000 × 0.95⁴ (to the nearest whole number)?

**Expected value (4 min).**

1. A strategy makes +$1 or −$1 each day with equal chance. After 100 days, what is the expected P&L? Its standard deviation? Roughly what's the chance it's above +$20?
2. You see a strategy with a mean daily return of 0.1% and a daily standard deviation of 2%, over 100 days. Is the mean significantly different from 0?

**Hidden-card market (2 min).** 5 rounds, card from 1–10, friend sees it, you quote. After this phase you should be able to say, for any width, roughly how much an informed counterparty takes from you per round. Work it out for a width of 4 around 5.5 (quote 3.5 @ 7.5).

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many floors does the Empire State Building have?
2. In what year did Long-Term Capital Management (LTCM) collapse?

:::drill

## Concept

### 1. Law of large numbers and the CLT

The **law of large numbers**: the average of many independent draws gets close to the true mean. The **central limit theorem** says how close: the average of n draws is approximately **normal**, with standard deviation σ/√n, called the **standard error** (SE). It's √n, not n: to halve your uncertainty you need **four times** the data.

### 2. Confidence intervals

A 95% confidence interval for a mean is roughly

mean ± 1.96 × SE,  where SE = s / √n

(s is the sample standard deviation, `np.std(x, ddof=1)`). Interpret it as: the procedure that made this interval captures the true mean 95% of the time. Your Fermi drills were 90% intervals. Same idea, and the same overconfidence risk: intervals that miss more often than they say.

### 3. Hypothesis tests and p-values

To test "is the true mean 0?", compute t = mean / SE. The **p-value** is the probability of a result at least this extreme **if the true mean were 0**. Small p (by convention < 0.05) means "hard to explain as luck". It does **not** mean the probability the strategy works.

```python
from scipy import stats
t, p = stats.ttest_1samp(pnl, 0.0)
```

**Multiple testing.** Test 20 useless signals at p < 0.05 and you expect **one** to pass by chance, with a 64% chance that at least one does. If you tried many ideas, your threshold must get stricter: **Bonferroni** divides it by the number of tests (0.05 / 20 = 0.0025). Always report how many things you tried.

### 4. The bootstrap

When you don't trust a formula, **resample**: draw n values from your data **with replacement**, compute the statistic, repeat 10,000 times, and read the 2.5th and 97.5th percentiles. That's a 95% **bootstrap** interval, and it works for nearly any statistic: a median, a Sharpe ratio, a maximum drawdown.

```python
boot = rng.choice(data, size=(10_000, len(data)), replace=True).mean(axis=1)
lo, hi = np.percentile(boot, [2.5, 97.5])
```

**A note on Sharpe ratios:** the annualized Sharpe ratio is mean / sd × √252 for daily returns. Its standard error from T years of daily data is about √((1 + SR²/504) / T), which is **≈ 1/√T** for typical Sharpe values. One year of data gives SE ≈ 1. So a backtested Sharpe of 1.5 from one year is consistent with a true Sharpe anywhere from about −0.5 to 3.5.

**Common mistakes today:** reading p as P(strategy works); ignoring the number of ideas tested; `np.std` with the default `ddof=0` for a sample; a bootstrap on data whose order matters (returns that trend), which needs blocks of days instead.

## Worked example

Type this into `lessons/lesson23/worked.py`. Watch the CLT happen.

```python
# Lesson 23 worked example: the standard error shrinks like 1/sqrt(n).
import numpy as np

rng = np.random.default_rng(7)
for n in [10, 40, 160, 640]:
    means = rng.uniform(0, 1, size=(20_000, n)).mean(axis=1)
    print(f"n={n:>4}  sd of the mean {means.std():.4f}   theory {np.sqrt(1 / 12 / n):.4f}")
```

Expected output:

```
n=  10  sd of the mean 0.0912   theory 0.0913
n=  40  sd of the mean 0.0457   theory 0.0456
n= 160  sd of the mean 0.0229   theory 0.0228
n= 640  sd of the mean 0.0115   theory 0.0114
```

Every 4× more data halves the standard error.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson23/significance.py
**Is this strategy real?** A year of daily P&L from a strategy whose true edge is +$40/day on $1,000/day of noise. Build its confidence interval two ways, test it, and estimate its Sharpe ratio's uncertainty. Then test 20 random coin-flip "signals" and watch one of them look like a discovery.

Starter code:

```python
"""Lesson 23 lab: bootstrap CIs and multiple testing."""
import numpy as np
from scipy import stats

rng = np.random.default_rng(23)
pnl = rng.normal(40, 1000, size=252)
print(f"mean daily P&L {pnl.mean():.1f}, sd {pnl.std(ddof=1):.1f}, n {len(pnl)}")

# TODO 1: se = sample sd / sqrt(n); print the normal-theory 95% CI (mean ± 1.96 se)

# TODO 2: boot = 10,000 bootstrap means (rng.choice with size=(10_000, len(pnl)),
#         replace=True, then .mean(axis=1)); lo, hi = 2.5th and 97.5th percentiles
print(f"bootstrap 95% CI:     [{lo:.1f}, {hi:.1f}]")

# TODO 3: t, p = stats.ttest_1samp(pnl, 0.0) and print them (t to 2 places, p to 3)

sharpe = pnl.mean() / pnl.std(ddof=1) * np.sqrt(252)
print(f"annualized Sharpe {sharpe:.2f}, standard error about {np.sqrt((1 + sharpe**2 / 504)):.2f}")

rng = np.random.default_rng(18)
market = rng.normal(0.0003, 0.01, size=252)
pvals = []
for i in range(20):
    signal = rng.choice([-1, 1], size=252)      # a random long/short call each day
    # TODO 4: strat = signal * market; append the t-test p-value of strat vs 0
    ...
pvals = np.array(pvals)
print(f"signals with p < 0.05: {(pvals < 0.05).sum()} of 20; smallest p = {pvals.min():.4f} (signal {pvals.argmin()})")
print(f"after Bonferroni (p < 0.05 / 20): {(pvals < 0.05 / 20).sum()}")
```

```bash
uv run python lessons/lesson23/significance.py
```

Expected output when every TODO is done:

```
mean daily P&L 22.3, sd 1050.9, n 252
normal-theory 95% CI: [-107.5, 152.0]
bootstrap 95% CI:     [-106.7, 152.4]
t-test vs 0: t = 0.34, p = 0.737
annualized Sharpe 0.34, standard error about 1.00
signals with p < 0.05: 1 of 20; smallest p = 0.0126 (signal 1)
after Bonferroni (p < 0.05 / 20): 0
```

Read it carefully:

- The strategy **does** have a true edge (+$40/day), but one year can't show it: the interval runs from −$107 to +$152, and the sample mean came out at $22. With an edge this small relative to the noise, you'd need many years to prove it.
- Both intervals agree, because daily P&L here is close to normal. The bootstrap earns its keep on skewed data and on statistics without a neat formula.
- Signal 1 is pure coin-flipping and still got p = 0.013. Report it as a discovery and you're fooling yourself; after correcting for 20 tries, nothing survives.

:::hint
TODO 1: `se = pnl.std(ddof=1) / np.sqrt(len(pnl))`, then print `pnl.mean() - 1.96 * se` and `pnl.mean() + 1.96 * se` to 1 decimal place, in the same format as the bootstrap line.
:::

:::hint
TODO 2: `boot = rng.choice(pnl, size=(10_000, len(pnl)), replace=True).mean(axis=1)` and `lo, hi = np.percentile(boot, [2.5, 97.5])`. Do TODO 1 without using `rng`, or the random numbers shift and your bootstrap numbers will differ slightly.
:::

:::hint
TODO 4: `pvals.append(stats.ttest_1samp(signal * market, 0.0).pvalue)`.
:::
:::

```bash
git add lessons/lesson23
git commit -m "Lesson 23: statistics; bootstrap and multiple-testing lab"
git push
```

## Check yourself

1. What does a p-value of 0.03 mean, and what does it **not** mean?
2. You test 50 signals at p < 0.05. How many false positives do you expect if none work?
3. A one-year backtest shows a Sharpe ratio of 2. Roughly what's the 95% interval for the true Sharpe?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 3/7 ≈ **0.429**; 0.0375 = **3/80**.
2. √252 ≈ **15.9** (15.87).
3. 0.95² = 0.9025, 0.9025² ≈ 0.8145, so **815**.

**Expected value**

1. Mean **$0**; sd √100 × 1 = **$10**. +$20 is 2 sd above the mean, so about **2.5%**.
2. SE = 2% / √100 = 0.2%; t = 0.1 / 0.2 = **0.5**. Not close to significant: one sd of noise is twice the mean.

**Hidden-card market**

Against 3.5 @ 7.5, your friend buys when the card is 8, 9 or 10 (gaining 0.5, 1.5 and 2.5) and sells when it's 1, 2 or 3 (gaining 2.5, 1.5 and 0.5). That's 9 total over 10 equally likely cards: you lose about **$0.90 per round**. Wider quotes lose less but trade less. This is the market maker's trade-off, and Phase 4 makes it precise.

**Confidence intervals**

1. **102 floors** (102 stories).
2. **1998** (September 1998).
:::

:::reveal Check-yourself answers
1. If the true mean were zero, a result at least this extreme would happen 3% of the time. It does **not** mean a 97% chance the strategy works, and it says nothing about how big the edge is.
2. 50 × 0.05 = **2.5**.
3. SE ≈ 1 for one year, so roughly **0 to 4**. The data can't rule out a strategy with no edge at all.
:::
