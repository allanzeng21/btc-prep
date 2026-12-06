# Lesson 30 · Options II: Black-Scholes, Greeks, hedging

**Goal:** price an option from volatility, know what each Greek measures, and see the central fact of options trading: a delta-hedged option makes or loses money depending on whether **realized volatility** beats the **implied volatility** you traded at. Reading: Hull, the chapters on Black-Scholes and the Greeks.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (timed mixed set) | 10 |
| Concept: Black-Scholes intuition, implied vol, delta, gamma, vega, theta, delta hedging | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: closed form vs Monte Carlo; delta hedging under different realized vols | 15 |
| Game: quick option values from rules of thumb | 5+ |

## Drill

Timed mixed set, with music or a podcast on.

**Mental math (4 min).** One round of Zetamac. Then by hand, 20 seconds each:

1. √0.25, √(1/12), √(3/12)?
2. 0.4 × 0.2 × 0.5 × 100?
3. 30% annual volatility as a daily volatility (divide by √252 ≈ 15.9)?

**Green Book-style (4 min).** A stock is at 100 and moves up or down 10% with equal probability, once. Interest rate 0. Price a call with strike 100 by building a portfolio of stock and cash that copies its payoff in both cases.

**Market-making round (2 min).** Quote a market on an at-the-money 1-year call on a 100 stock with 20% volatility. Use the rule of thumb in Concept 5.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many countries use the euro as their official currency?
2. In what year did the CBOE launch the VIX volatility index?

:::drill

## Concept

### 1. Black-Scholes in one paragraph

Assume the stock's log returns are normal with volatility σ (annualized), and that you can trade continuously. Then an option can be copied by holding a changing amount of stock and cash, so its price can't depend on anyone's view of where the stock is going, only on S, K, T, r and **σ**:

C = S·N(d₁) − K·e^(−rT)·N(d₂),  d₁ = [ln(S/K) + (r + σ²/2)T] / (σ√T),  d₂ = d₁ − σ√T

N is the standard normal CDF. You'll compute N with `math.erf`: N(x) = (1 + erf(x/√2)) / 2.

### 2. Implied volatility

Everything in the formula is observable except σ. So traders **quote options in volatility**: the **implied vol** is the σ that makes the formula match the market price. "The 100 calls are trading at 22 vol" is how a desk talks.

### 3. The Greeks

| Greek | Measures | Call, at the money |
|---|---|---|
| **Delta** Δ = N(d₁) | price change per $1 move in the stock | ≈ 0.5 |
| **Gamma** Γ | change in delta per $1 move | largest at the money, near expiry |
| **Vega** | price change per 1 point of vol | largest at the money, long-dated |
| **Theta** | price change per day that passes | negative for a long option: time decay |

Long options are **long gamma** (you profit from big moves either way) and pay **theta** for it, every day.

### 4. Delta hedging

A market maker who sells a call doesn't want to bet on direction, so they **buy Δ shares** and rebalance as Δ changes. What's left is a bet on volatility: if the stock moves **more** than the implied vol said (realized > implied), rebalancing loses money and the short call loses; if it moves **less**, the short call wins. That's what you'll see in the lab.

### 5. Rules of thumb

- An at-the-money option is worth about **0.4 × σ × √T × S** (with r ≈ 0). 20% vol, 1 year, S = 100: about **8**.
- At-the-money delta ≈ 0.5; a deep in-the-money call's delta → 1.
- Vega of an ATM option ≈ 0.4 × √T × S per 1.00 of vol, so per 1 vol point it's 0.004 × √T × S.

**Common mistakes today:** mixing up annual and daily vol; using percent where the formula wants decimals (20% is 0.20); forgetting that a short option has negative gamma; hedging with the wrong sign of delta.

## Worked example

Type this into `lessons/lesson30/worked.py`. Only the `math` module is needed.

```python
# Lesson 30 worked example: Black-Scholes with math.erf, and the Greeks by bumping.
import math

def N(x):
    return (1 + math.erf(x / math.sqrt(2))) / 2

def bs_call(s, k, t, r, sigma):
    d1 = (math.log(s / k) + (r + sigma**2 / 2) * t) / (sigma * math.sqrt(t))
    d2 = d1 - sigma * math.sqrt(t)
    return s * N(d1) - k * math.exp(-r * t) * N(d2)

s, k, t, r, vol = 100, 100, 1.0, 0.0, 0.20
c = bs_call(s, k, t, r, vol)
delta = (bs_call(s + 0.01, k, t, r, vol) - bs_call(s - 0.01, k, t, r, vol)) / 0.02
vega = (bs_call(s, k, t, r, vol + 0.01) - c)          # per 1 vol point
theta = (bs_call(s, k, t - 1 / 365, r, vol) - c)      # per day
print(f"price {c:.3f} (rule of thumb {0.4 * vol * math.sqrt(t) * s:.2f})")
print(f"delta {delta:.3f}, vega {vega:.3f} per vol point, theta {theta:.4f} per day")
```

Expected output:

```
price 7.966 (rule of thumb 8.00)
delta 0.540, vega 0.397 per vol point, theta -0.0109 per day
```

"Bumping" an input and repricing is how you check any Greek formula: it's the definition of a derivative, computed.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson30/hedging.py
**Closed form vs Monte Carlo, then delta hedging.** Price a 3-month at-the-money call (S = K = 100, r = 5%, σ = 20%) two ways. Then **sell** that call at the 20%-vol price, delta-hedge it every trading day, and see what's left at expiry when the stock's **realized** volatility is 10%, 20% or 30%.

Starter code:

```python
"""Lesson 30 lab: Black-Scholes vs Monte Carlo, and delta hedging."""
import math

import numpy as np
from scipy.stats import norm


def bs_call(s, k, t, r, sigma):
    # TODO 1: the Black-Scholes formula, with norm.cdf for N
    ...


def bs_delta(s, k, t, r, sigma):
    d1 = (math.log(s / k) + (r + sigma**2 / 2) * t) / (sigma * math.sqrt(t))
    return norm.cdf(d1)


S, K, T, R, VOL = 100.0, 100.0, 0.25, 0.05, 0.20
price = bs_call(S, K, T, R, VOL)
print(f"Black-Scholes call: {price:.4f}   rule of thumb 0.4*sigma*sqrt(T)*S = {0.4 * VOL * math.sqrt(T) * S:.2f}")

rng = np.random.default_rng(30)
z = rng.standard_normal(200_000)
# TODO 2: s_t = S * exp((R - VOL**2 / 2) * T + VOL * sqrt(T) * z);
#         disc = exp(-R * T) * max(s_t - K, 0)   (use np.exp and np.maximum)
print(f"Monte Carlo call:   {disc.mean():.4f} +/- {1.96 * disc.std() / math.sqrt(len(disc)):.4f}")


def hedge_pnl(realized_vol, rng, steps=63):
    """Sell one call at the implied-vol price, delta-hedge daily, return the final P&L."""
    dt = T / steps
    s = S
    cash = bs_call(S, K, T, R, VOL)      # premium received
    shares = 0.0
    for i in range(steps):
        t_left = T - i * dt
        # TODO 3: target = bs_delta(s, K, t_left, R, VOL); buy (target - shares) shares,
        #         paying for them from cash; set shares = target
        ...
        cash *= math.exp(R * dt)         # interest on cash
        s *= math.exp((R - realized_vol**2 / 2) * dt + realized_vol * math.sqrt(dt) * rng.standard_normal())
    return cash + shares * s - max(s - K, 0)


rng = np.random.default_rng(31)
print("short 1 call at 20% implied vol, delta-hedged daily, 2,000 paths:")
for rv in [0.10, 0.20, 0.30]:
    pnls = np.array([hedge_pnl(rv, rng) for _ in range(2000)])
    print(f"  realized vol {rv:.0%}: mean P&L {pnls.mean():+.3f}, sd {pnls.std():.3f}")
```

```bash
uv run python lessons/lesson30/hedging.py
```

Expected output when every TODO is done (about 10 seconds):

```
Black-Scholes call: 4.6150   rule of thumb 0.4*sigma*sqrt(T)*S = 4.00
Monte Carlo call:   4.6114 +/- 0.0290
short 1 call at 20% implied vol, delta-hedged daily, 2,000 paths:
  realized vol 10%: mean P&L +1.978, sd 0.554
  realized vol 20%: mean P&L +0.005, sd 0.424
  realized vol 30%: mean P&L -2.037, sd 1.133
```

What it shows:

- Monte Carlo agrees with the formula within its error bar. When you can't remember a formula in a competition, simulate.
- The rule of thumb gives 4.00 vs 4.62: it ignores interest (with r = 0 the formula gives 3.99).
- Hedged, the short call's P&L has almost nothing to do with the stock's **direction**. It's a bet on **volatility**: you make about 2 if the stock moves at 10% vol, nothing at 20% (the price you sold at was fair), and lose about 2 at 30%. Each vol point is worth about 0.2 here, which is the option's vega.
- The sd at 20% isn't zero because you rebalance daily, not continuously.

:::hint
TODO 1: compute `d1` as in `bs_delta`, then `d2 = d1 - sigma * math.sqrt(t)`, and `return s * norm.cdf(d1) - k * math.exp(-r * t) * norm.cdf(d2)`.
:::

:::hint
TODO 2: `s_t = S * np.exp((R - VOL**2 / 2) * T + VOL * math.sqrt(T) * z)` and `disc = math.exp(-R * T) * np.maximum(s_t - K, 0)`.
:::

:::hint
TODO 3: `cash -= (target - shares) * s`, then `shares = target`. Keep the order of the lines in the loop, or the random numbers line up differently and your numbers won't match.
:::
:::

```bash
git add lessons/lesson30
git commit -m "Lesson 30: Black-Scholes, Monte Carlo, delta hedging"
git push
```

### Game: quick option values (with a partner)

Your partner calls out an at-the-money option: a stock price, a vol and an expiry ("200, 30 vol, 3 months"). You have **10 seconds** to say a value using 0.4 × σ × √T × S ("0.4 × 0.3 × 0.5 × 200 = 12"). They check it against the Black-Scholes formula (with r = 0) on the site's editor or their laptop. Do 10, then swap. Within 5% counts as a hit.

## Check yourself

1. What does "the options are trading at 25 vol" mean?
2. You sold a call and delta-hedge it. Do you want the stock to move a lot or a little? Why?
3. Roughly what's an at-the-money 6-month call on a 50 stock with 40% vol worth?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. **0.5**, **0.289**, **0.5**.
2. **4**.
3. 30 / 15.9 ≈ **1.9%** per day.

**Green Book-style**

The call pays 10 (up) or 0 (down). Hold Δ shares and B cash: 110Δ + B = 10 and 90Δ + B = 0, so Δ = 0.5 and B = −45. Price = 100 × 0.5 − 45 = **5**. No probabilities were needed, which is the idea behind Black-Scholes.

**Market-making round**

0.4 × 0.2 × 1 × 100 = **8**. The formula gives 7.97 with r = 0, so a market like 7.5 @ 8.5 is reasonable.

**Confidence intervals**

1. **20 countries** (Eurozone members).
2. **1993**.
:::

:::reveal Check-yourself answers
1. The σ that makes Black-Scholes match their prices is 25% (annualized).
2. **A little.** You're short gamma: big moves make your hedging buy high and sell low. You profit if realized vol ends up below the implied vol you sold at.
3. 0.4 × 0.4 × √0.5 × 50 ≈ 0.4 × 0.4 × 0.707 × 50 ≈ **5.7**.
:::
