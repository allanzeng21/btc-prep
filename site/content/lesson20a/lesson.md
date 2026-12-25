# Lesson 20A · Research mini-project: signals without look-ahead

**Goal:** Build a deterministic, small research workflow that aligns lagged signals with realized returns. No live trades or probability modeling.

This is an optional supplement to the core lesson. Continue when you can choose the right tool and explain what it returns, rather than memorizing solutions.

## Today's plan

| Part | Minutes |
|---|---|
| Concept and tool recall | 15 |
| Worked example | 10 |
| Practice problems | 25 |
| Lab | 20 |
| Check yourself | 5 |

## Drill

No scheduled warm-up. This lesson is self-paced.

## Concept

### Research workflow

Start with a clean dated dataset, define a signal, align the signal to the next period, compute a toy P&L series, and inspect results. Use synthetic data so the pipeline can be checked by hand.

### Timing matters

If a return is calculated using today's closing price, that return is not known before today's close. A signal based on it can only affect subsequent returns in this toy close-to-close model.

Suppose prices are [100, 110, 99, 108.9]. Returns are approximately [missing, 0.1, -0.1, 0.1]. A toy long-only signal is 1 when the previous observed return is positive, otherwise 0.

| Date index | observed return | signal computed after close | held exposure during this return |
|---|---:|---:|---:|
| 0 | missing | 0 | 0 |
| 1 | 0.1 | 1 | 0 |
| 2 | -0.1 | 0 | 1 |
| 3 | 0.1 | 1 | 0 |

Exposure must use yesterday's signal. The toy strategy return on date 2 is -0.1, not +0.1.

### pandas shift, pct_change and cumprod

```python
import pandas as pd
s = pd.Series([100.0, 110.0, 99.0])
r = s.pct_change(fill_method=None)
signal = (r > 0).astype(int)
held = signal.shift(1, fill_value=0)
```

The comparison against the missing first return produces False; shifting makes each position available one row later. Fill the initial missing *strategy return* with zero only because no position existed for that first observation.

`(1 + strategy_return).cumprod()` compounds wealth. Keep price data positive and ordered; do not fill missing actual prices with zero.

### Reality checks

This is an illustrative accounting exercise, not a claim that momentum predicts returns. A more realistic model needs transaction costs, timing conventions, market data quality and out-of-sample validation. A toy strategy that looks good only because it uses information from the future is invalid.

## Worked example

A signal with deliberately chosen values:

```python
import pandas as pd
signal = pd.Series([0, 1, 1, 0])
held = signal.shift(1, fill_value=0)
returns = pd.Series([0.0, 0.02, -0.03, 0.04])
print(held.tolist())  # [0, 0, 1, 1]
print((held * returns).tolist())  # [0.0, 0.0, -0.03, 0.04]
```

The second row is a gain but the position is still zero. That is the cost of making decisions only with information actually known at the time.

## Practice problems

Try each problem without the function library first. If you are stuck, name the input/output types, write the first iteration by hand, then use the hint or function library.

:::problems practice

## Lab

:::lab lessons/lesson20a/lab_signal_research.py
From ordered positive closing prices, calculate observed returns, binary signals, lagged exposures, strategy returns, and final wealth. The sample deliberately contains a losing trade.

```python
import pandas as pd

def lagged_strategy(prices):
    ...

def wealth(returns):
    ...

prices = [100, 110, 99]
r = lagged_strategy(prices)
print([round(x, 2) for x in r])
print(round(wealth(r), 2))
```

Expected output:

```
[0.0, 0.0, -0.1]
0.9
```

:::hint
Use pct_change(fill_method=None), comparison against zero and astype(int).
:::

:::hint
Shift the computed signal by one, multiply by the observed returns, and fill the initial strategy return with zero; multiply growth factors.
:::
:::

## Check yourself

1. Why use shift(1) on a close-based signal?
2. What does pct_change produce for the first price?
3. Does a positive toy backtest establish a profitable strategy?

## Optional bonus

Change the sample price path and calculate the lagged positions by hand before running the program.

## Answer key

:::reveal Check-yourself answers
1. It prevents that signal from affecting the return that was needed to create it.
2. A missing value since there is no previous observation.
3. No. It omits costs, data and market constraints, and out-of-sample validation.
:::
