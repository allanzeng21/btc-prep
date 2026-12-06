# Lesson 24 · Checkpoint 3: timed research challenge

**Goal:** a dress rehearsal for the competition's research rounds. You get an unfamiliar dataset of related price series with planted problems. Clean it, find what predicts what, and write a one-page answer with numbers, in **3 hours**.

**Checkpoint 3 pass bar:**

1. A stranger can rerun your notebook (or script) **top to bottom** and get your numbers.
2. **Every claim has a number and a sample size** ("ALFA's return predicts BRVO's next-day return: correlation 0.xx over n days", not "ALFA leads BRVO").
3. You **flagged at least one result that's probably noise**, and said why.

If you miss the bar, redo Lessons 19, 20 and 23 and try again on a fresh slice of the data (e.g. only the second year).

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: a research workflow under time pressure | 10 |
| Worked example | 5 |
| Practice problems (warm-up, timed) | 20 |
| Challenge (lab) | 180 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 5/7 and 2/9 to 3 places?
2. √(0.0144) and √1.69?
3. 2,500 × 1.05²?

**Expected value (4 min).**

1. A stock is equally likely to go up 10% or down 10% each day. After two days, what is the expected price change on $100? The most likely outcome?
2. Draw cards from a deck until you see a red card. Expected number of cards drawn, including the red one?

**Hidden-card market (2 min).** Final round of the Phase 3 game: 5 rounds, card 1–10, friend sees it. This time quote **one-sided** (only a bid or only an ask) each round, your choice. Is that ever better than quoting both sides?

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many letters are in the Greek alphabet?
2. In what year did the dot-com NASDAQ bubble peak?

:::drill

## Concept

### A research workflow for 3 hours

1. **Look before you compute (15 min).** Shape, dtypes, date range, `describe()`, missing values, duplicates. **Plot every price series.** Most planted problems are visible on a chart in seconds.
2. **Clean, and log every fix (30 min).** Each fix gets a line in your write-up: what, where, how many rows, and why. Typical problems: duplicate rows, missing days, NaNs, a stock split that was never adjusted (a sudden −50% or −67% "return" with nothing else moving), and bad prints (a price 10× its neighbors for one day).
3. **Ask specific questions (90 min).** Contemporaneous correlations of **returns** (not prices: two trending prices always look correlated). Lead-lag with `shift`. Pairs whose price **spread** mean-reverts. Each question gets a number, a sample size and a check.
4. **Try to kill each finding (30 min).** Split the sample in half: does it hold in both? How many things did you test? Would it survive a Bonferroni correction? Is it explained by a common factor (two stocks both following the market)?
5. **Write the page (15 min).** Lead with the answer. Then: data and cleaning, findings with numbers, what's probably noise, what you'd do with more time.

### Mean reversion and half-life

If a spread s follows sₜ = φ·sₜ₋₁ + noise with 0 < φ < 1, it's pulled back toward its mean. The **half-life**, the time for a gap to halve on average, is ln(0.5) / ln(φ). Estimate φ by regressing sₜ on sₜ₋₁. A half-life of a few days is tradeable; a few hundred isn't.

**Common mistakes:** correlating prices instead of returns; cleaning silently; reporting the best of 20 correlations as a discovery; a notebook that only runs if cells are executed in a special order.

## Worked example

The workflow on a tiny frame. Type this into `lessons/lesson24/worked.py`.

```python
# Lesson 24 worked example: spot a split and a bad print from returns.
import pandas as pd

px = pd.Series([100.0, 101.0, 102.0, 51.5, 52.0, 520.0, 52.5, 53.0],
               index=pd.bdate_range("2024-07-01", periods=8))
r = px.pct_change()
print(r.round(3).tolist())

suspicious = r[r.abs() > 0.4]
print(suspicious.round(3))
```

Expected output:

```
[nan, 0.01, 0.01, -0.495, 0.01, 9.0, -0.899, 0.01]
2024-07-04   -0.495
2024-07-08    9.000
2024-07-09   -0.899
dtype: float64
```

A move of about −50% that **stays** is a 2-for-1 split. A jump that **reverses** the next day is a bad print. Fix the split by multiplying everything after it by 2 (or dividing everything before by 2). Fix the bad print by dropping or interpolating that one day, and write both down.

## Practice problems

Warm-ups for the challenge: small versions of the tools you'll need. Aim for 4 minutes each.

:::problems practice

## Lab

:::lab lessons/lesson24/research.py
**Checkpoint 3: the research challenge.** Set a 3-hour timer before you open the data.

**Data.** `research_data.csv` holds about three years of daily closing prices for five made-up assets: ALFA, BRVO, CHRL, DLTA and ECHO. It's in this repo; copy it next to your work:

```bash
mkdir -p lessons/lesson24
cp site/content/lesson24/research_data.csv lessons/lesson24/
uv add --dev jupyter
uv run jupyter lab
```

Work in `lessons/lesson24/research.py`, or in a notebook `lessons/lesson24/research.ipynb` if you prefer (that's what the `jupyter` commands are for). The rerun rule is the same either way.

**Questions to answer, each with numbers and sample sizes:**

1. What's wrong with the raw data? List every problem you found and how you fixed it.
2. Which assets move together on the same day? Report the correlation matrix of daily **returns**.
3. Does any asset's return **predict** another's **next-day** return? How strong is it, and does it hold in both halves of the sample?
4. Is there a pair whose **price spread** mean-reverts? Give the hedge ratio, the spread's half-life in days, and how you'd trade it.
5. Which of your findings is probably **noise**? Show why (sample size, number of tests, out-of-sample check).

**Deliverable.** At the top of your notebook (a markdown cell) or script (a docstring), a write-up of at most one page: your answers to 1–5, each with numbers. Before submitting, rerun from scratch (**Kernel → Restart & Run All**, or `uv run python lessons/lesson24/research.py`) and check every number still matches.

There's no expected output: this is your research. The answer key below lists the planted problems and relationships. **Don't open it until your 3 hours are up.**

:::hint
Start with `df.plot(subplots=True, figsize=(10, 10))` on the raw prices. Two of the planted problems are obvious in that one chart.
:::

:::hint
For question 3, loop over every ordered pair `(x, y)` and compute `r[x].shift(1).corr(r[y])` and an approximate t-stat `corr × √n`. That's 20 tests, so a |t| around 2 is what chance alone produces. Something real will stand far above it.
:::

:::hint
For question 4, regress one **price** on another (lstsq with a column of ones), take the residual as the spread, and regress the spread on its own lag to get φ. Pairs whose prices both trend will show a high correlation of prices even with no real link, so check whether the spread actually reverts.
:::
:::

```bash
git add lessons/lesson24
git commit -m "Checkpoint 3: research challenge"
git push
```

## Check yourself

1. Why correlate returns rather than prices?
2. You find |t| = 2.3 for one lead-lag pair out of 20 tested. What do you report?
3. How do you tell a stock split from a bad print in the returns?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 5/7 ≈ **0.714**; 2/9 ≈ **0.222**.
2. **0.12**; **1.3**.
3. 2,500 × 1.1025 = **2,756.25**.

**Expected value**

1. Expected price: 100 × (1.1·1.1 + 1.1·0.9 + 0.9·1.1 + 0.9·0.9)/4 = **$100**: the expected change is 0. The most likely outcome is up-then-down or down-then-up: 100 × 1.1 × 0.9 = **$99**. The typical path loses money even though the average doesn't. That's **volatility drag**.
2. 26 red among 52: the expected number of black cards before the first red is 26/27, so **1 + 26/27 ≈ 1.96** cards.

**Hidden-card market**

Yes, when you have a view on the card. If your friend's earlier trades suggest the card is high, you could show only a bid (you're happy to buy). Against a fully informed friend, a one-sided quote only gets hit when you're wrong, so it doesn't help unless you have information too. In Phase 4 this becomes **skewing** your quotes around your inventory and your view.

**Confidence intervals**

1. **24 letters** (Alpha to Omega).
2. **2000** (March 10, 2000).
:::

:::reveal Checkpoint 3 answer key (open only after your 3 hours)
**Planted data problems**

- 3 duplicated rows (2023-10-09, 2023-10-10 and 2025-06-30 appear twice).
- One business day missing entirely (2024-02-26).
- NaNs: ECHO on 3 consecutive days in June 2023, ALFA on one day in May 2025.
- **BRVO 2-for-1 split on 2024-07-15**: a −50.8% "return" that never comes back. Adjust by multiplying BRVO from that date on by 2 (or dividing earlier prices by 2).
- **DLTA bad print on 2025-02-17**: the price is 10× its neighbors for one day (+883%, then −90%). Drop or interpolate it.

**Planted relationships**

- **ALFA leads BRVO by one day**: corr(ALFA return yesterday, BRVO return today) ≈ 0.34 over about 745 days (t ≈ 9), and it's stable in both halves (0.337 and 0.341). That's real.
- Every asset except ECHO shares a market factor, so same-day correlations among ALFA, BRVO, CHRL and DLTA are positive.
- **CHRL ≈ 2 × DLTA − 1** in price: the hedge ratio from regressing CHRL on DLTA is about 2.0, and the spread mean-reverts with φ ≈ 0.84, a half-life of about 4 days. Trade it by selling the spread when it's well above its mean (short 1 CHRL, long 2 DLTA) and buying it when it's well below.
- **ECHO is pure noise.** Any relationship involving it is chance: e.g. its same-day correlation with ALFA is −0.01 in the first half of the sample and −0.12 in the second.
- Among the 20 lead-lag pairs, a few besides ALFA → BRVO clear |t| > 2 (e.g. BRVO → ALFA at t ≈ −2.3). With 20 tests that's expected by chance or explained by the market factor, and it should be flagged, not claimed. The lagged effects of CHRL and DLTA on BRVO (t ≈ 4) are mostly ALFA's signal leaking through their shared market factor. Check by controlling for ALFA.
:::

:::reveal Check-yourself answers
1. Prices trend, and any two trending series look correlated even when they're unrelated (spurious correlation). Returns remove the trend and measure whether day-to-day moves are linked.
2. That it's consistent with chance: with 20 tests, one |t| > 2 is expected. Report it as unconfirmed, and check it in the other half of the sample.
3. A split is a big one-day drop that **stays** (and is usually a clean ratio like 1/2 or 1/3). A bad print **reverses** the next day.
:::
