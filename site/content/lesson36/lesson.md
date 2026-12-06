# Lesson 36 · Backtesting honestly and quick signal research

**Goal:** build a vectorized backtester with costs, and learn to distrust its output. Look-ahead bias, survivorship bias and overfitting all make backtests look better than reality. You'll plant a look-ahead bug on purpose and watch a fake strategy shine.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (Green Book set, 3 min each) | 10 |
| Concept: the four biases, time splits, costs | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: lead-lag backtest; a one-bar look-ahead; best of 50 random strategies | 20 |

## Drill

1. (3 min) You test 50 strategies with no edge. Each has a training-period Sharpe ratio that's roughly normal with mean 0 and sd 1. Roughly what's the **best** of the 50? (Hint: the top 2% of a normal starts around 2 sd.)
2. (3 min) A strategy trades 10 times a day, paying 2 bps per trade. What's the yearly cost in percent of capital (252 days)?
3. (3 min) Market-making round: ETF game from Lesson 31 (A, B and A + B). Record P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many meters tall is the Campanile (Sather Tower) at UC Berkeley?
2. In what year was US Regulation NMS adopted?

:::drill

## Concept

### 1. Look-ahead bias

Using information **before you could have had it**. The classic: the signal uses today's close, and the backtest trades at today's close. In pandas the fix is almost always a `.shift(1)`: the position you hold over day t must be decided from data up to day t − 1. Other sources: data revised later, an index's current members, a fill price you couldn't have gotten.

**Rule of thumb:** a Sharpe ratio above about 3 on daily data is far more likely to be a bug than a discovery.

### 2. Survivorship bias

Testing on today's stocks ignores the ones that went bankrupt or were delisted. Their losses vanish from the data, so the average looks better than it was.

### 3. Overfitting

Try enough variants (lookbacks, thresholds, filters) and one will look great on past data by luck. Defenses:

- **Split by time**: train on the first part, choose parameters there, then test **once** on the later part. Never shuffle time series: a random split leaks the future into training.
- **Count** what you tried, and remember Lesson 23's multiple-testing correction.
- Prefer simple rules with a reason behind them.

### 4. Transaction costs

Every change in position costs money: spread, fees, market impact. Turnover × cost per unit, every day. Strategies that trade often must earn more per trade. A cost of 5 bps per trade is a common rough number.

### 5. A vectorized backtester

With pandas, one line per step:

```python
gross = position * returns                         # position held over each day's return
turnover = position.diff().abs().fillna(position.abs())
net = gross - turnover * cost_bps / 10_000
```

**Common mistakes today:** missing `.shift(1)`; shuffling before a train/test split; tuning on the test set ("just one more look"); ignoring costs; annualizing with the wrong factor.

## Worked example

Turnover and cost by hand. Type this into `lessons/lesson36/worked.py`.

```python
# Lesson 36 worked example: gross vs net with costs.
positions = [1, 1, -1, -1, 0, 1]
returns = [0.01, -0.005, -0.02, 0.004, 0.01, 0.003]
cost_bps = 5

prev, gross, cost = 0, 0.0, 0.0
for p, r in zip(positions, returns):
    gross += p * r
    cost += abs(p - prev) * cost_bps / 10_000
    prev = p
print(f"gross {gross:+.4f}, costs {cost:.4f}, net {gross - cost:+.4f}")
```

Expected output:

```
gross +0.0240, costs 0.0025, net +0.0215
```

Turnover was 1 + 0 + 2 + 0 + 1 + 1 = 5 units, at 5 bps each.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson36/backtest.py
**Backtest a lead-lag signal, then break it on purpose.** Synthetic daily returns: FOLLOW moves with LEAD on the same day (a shared factor) **and** follows LEAD's previous day a little. The honest strategy trades FOLLOW using yesterday's LEAD. The buggy one forgets the shift. Then pick the best of 50 random strategies on the training half and see how it does on the test half.

Starter code:

```python
"""Lesson 36 lab: a vectorized backtester with costs, and a look-ahead bug on purpose."""
import numpy as np
import pandas as pd

rng = np.random.default_rng(36)
n = 2000
lead = rng.normal(0, 0.01, n)
follow = 0.6 * lead + 0.15 * np.r_[0, lead[:-1]] + rng.normal(0, 0.01, n)
r = pd.DataFrame({"LEAD": lead, "FOLLOW": follow},
                 index=pd.bdate_range("2020-01-01", periods=n))


def backtest(position, returns, cost_bps):
    """position[t] is held over day t's return; costs are paid on every change in position."""
    # TODO 1: gross = position * returns; turnover = absolute change in position
    #         (the first day's turnover is abs(position) itself: .diff().abs().fillna(position.abs()));
    #         net = gross - turnover * cost_bps / 10_000
    ...


def stats(net):
    sharpe = net.mean() / net.std() * np.sqrt(252)
    return f"total {net.sum():+.3f}  Sharpe {sharpe:+.2f}"


# TODO 2: signal = sign of YESTERDAY's LEAD return (np.sign, then .shift(1), fill the
#         first day with 0); cheat = the same without the shift (the bug, on purpose)
...

split = r.index[n // 2]
for name, pos in [("lead-lag, honest", signal), ("one-bar look-ahead", cheat)]:
    for cost in [0, 5]:
        net = backtest(pos, r["FOLLOW"], cost)
        print(f"{name:<22} cost {cost} bps | train {stats(net[net.index < split])} | test {stats(net[net.index >= split])}")

# Overfitting: try 50 random "strategies", keep the best on the training half.
best_name, best_train = None, -np.inf
for k in range(50):
    pos = pd.Series(rng.choice([-1.0, 1.0], n), index=r.index)
    net = backtest(pos, r["FOLLOW"], 0)
    sharpe = net[net.index < split].mean() / net[net.index < split].std() * np.sqrt(252)
    # TODO 3: if this training Sharpe beats best_train, remember k, sharpe and net
    ...
print(f"best of 50 random strategies: #{best_name} | train {stats(best_net[best_net.index < split])} | test {stats(best_net[best_net.index >= split])}")
```

```bash
uv run python lessons/lesson36/backtest.py
```

Expected output when every TODO is done:

```
lead-lag, honest       cost 0 bps | train total +1.441  Sharpe +2.01 | test total +1.398  Sharpe +1.95
lead-lag, honest       cost 5 bps | train total +0.956  Sharpe +1.34 | test total +0.896  Sharpe +1.25
one-bar look-ahead     cost 0 bps | train total +4.785  Sharpe +7.27 | test total +4.675  Sharpe +7.08
one-bar look-ahead     cost 5 bps | train total +4.298  Sharpe +6.49 | test total +4.174  Sharpe +6.27
best of 50 random strategies: #12 | train total +1.006  Sharpe +1.40 | test total -0.286  Sharpe -0.40
```

What it shows:

- The **honest** lead-lag strategy has a real edge: Sharpe about 2 before costs, about 1.3 after 5 bps, and it holds up in the test half.
- The **look-ahead** version shows a Sharpe of 7. It's trading on the same-day relationship it couldn't have known in time. Nothing in the numbers tells you it's fake, except that it's too good: check your shifts.
- The **best of 50 random strategies** has a training Sharpe of 1.4, which looks like a real edge, and loses money in the test half. That's overfitting.

:::hint
TODO 1: three lines as in Concept 5, then `return net`.
:::

:::hint
TODO 2: `signal = np.sign(r["LEAD"]).shift(1).fillna(0)` and `cheat = np.sign(r["LEAD"]).fillna(0)`.
:::

:::hint
TODO 3: `if sharpe > best_train: best_name, best_train, best_net = k, sharpe, net`. Use the same `rng` (don't reseed) or your strategy numbers will differ.
:::
:::

```bash
git add lessons/lesson36
git commit -m "Lesson 36: honest backtesting"
git push
```

## Check yourself

1. Your daily strategy shows a Sharpe ratio of 6. What do you check first?
2. Why must a train/test split on time series not be shuffled?
3. Why does a strategy that trades every day need a bigger edge per trade than one that trades weekly?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
1. About **2.2**: the expected maximum of 50 standard normals is roughly 2.25. A "Sharpe 2" winner from 50 tries is what luck alone produces.
2. 10 × 2 bps × 252 = 5,040 bps = **50.4%** a year. That strategy needs a large edge to survive.
3. Compare with your Lesson 31 game.

**Confidence intervals**

1. **93.6 m** (307 feet / 93.6 m).
2. **2005** (adopted 2005, implemented 2007).
:::

:::reveal Check-yourself answers
1. Look-ahead: is every signal shifted so it uses only data available before the trade? Then costs, then whether the parameters were tuned on the same data.
2. Shuffling puts future days in the training set, so the model learns from information it wouldn't have had, and the test score is inflated.
3. Costs are paid on every change in position. More trades means more cost, so each trade must earn more than its cost on average.
:::
