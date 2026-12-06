# Lesson 39 · Options and arbitrage case practice

**Goal:** rehearse the trading-case formats the competition is likely to use, under a clock: **option market making with a delta limit**, **ETF-versus-components arbitrage**, and a **news-shock** round where fair value jumps. Play them with partners, run the simulated versions, and review P&L by round.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (Green Book set, 3 min each) | 10 |
| Concept: playbooks for the three rounds | 10 |
| Worked example | 5 |
| Practice problems | 10 |
| Three 20-minute rounds with partners (or the simulator) | 60 |
| Lab: the simulated rounds, scored | 15 |
| Review | 10 |

## Drill

1. (3 min) You're short 10 calls with delta 0.6 each (1 share per option). How many shares do you buy to be delta-neutral?
2. (3 min) A headline says a company's earnings beat by a lot. Before any trade prints, what do you do with your quotes?
3. (3 min) Market-making round: ETF game (A, B, A + B). Record P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many official languages does the United Nations have?
2. In what year did the Black Monday crash drop the Dow 22.6% in one day?

:::drill

## Concept

### Round 1: option market making with a delta limit

- Quote options around a Black-Scholes value from **your** vol estimate (Lesson 30), with a width that covers your uncertainty about vol.
- Every customer trade changes your **delta**. When |net delta| passes the limit, **hedge with stock** back toward zero.
- Your P&L then mostly depends on the **spread you earn** and on **realized vs implied** vol. If the stock moves more than your vol said, hedging costs you.

### Round 2: ETF vs components

- Compute the basket's value live on the **tradable** side of each quote (Lesson 31).
- Trade only when the gap beats **all** the legs' costs. Set the threshold before the round, not during it.
- Keep a position limit: gaps can widen before they close.

### Round 3: news shocks

- When news arrives, **move your fair value first, then quote**. The informed traders react instantly; if you wait for fills to tell you, you'll be filled on the wrong side again and again.
- If you can't tell which way the news cuts, **widen or pull** your quotes until you can.

**Common mistakes:** hedging every tiny delta change (costs) or never (risk); arbitraging gaps smaller than costs; reading the news after you've traded.

## Worked example

Hedging a small option book. Type this into `lessons/lesson39/worked.py`.

```python
# Lesson 39 worked example: net delta of a book and the hedge.
book = [("call", -10, 0.60), ("call", 5, 0.35), ("put", -4, -0.40)]   # (kind, quantity, delta per option)
net = sum(qty * delta for _, qty, delta in book)
print(f"net delta {net:+.2f} -> trade {-net:+.2f} shares to be neutral")
```

Expected output:

```
net delta -2.65 -> trade +2.65 shares to be neutral
```

Short calls have negative delta, and short puts have **positive** delta (−4 × −0.40 = +1.6).

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson39/cases.py
**The three rounds, simulated.** Each function plays one round for a seed and returns its P&L. Fill in the trader's rules, then compare variants across 20 seeds.

Starter code:

```python
"""Lesson 39 lab: three case rounds with simple rules, scored by P&L."""
import math
import random
import statistics


def N(x):
    return (1 + math.erf(x / math.sqrt(2))) / 2


def bs_call(s, k, t, sigma):
    if t <= 0:
        return max(s - k, 0.0)
    d1 = (math.log(s / k) + sigma**2 / 2 * t) / (sigma * math.sqrt(t))
    return s * N(d1) - k * N(d1 - sigma * math.sqrt(t))


def call_delta(s, k, t, sigma):
    if t <= 0:
        return 1.0 if s > k else 0.0
    return N((math.log(s / k) + sigma**2 / 2 * t) / (sigma * math.sqrt(t)))


# Round 1: make markets in a call (1 share per option); customers trade at your quotes;
# hedge with stock whenever |net delta| goes past the limit.
def options_round(seed, delta_limit, my_vol=0.30, true_vol=0.30, steps=100, half=0.15):
    rng = random.Random(seed)
    s, k, t_total = 100.0, 100.0, 20 / 252
    dt = t_total / steps
    calls = 0
    shares = 0.0
    cash = 0.0
    for i in range(steps):
        t = t_total - i * dt
        fair = bs_call(s, k, t, my_vol)
        if rng.random() < 0.5:                      # a customer trades 1 call with you
            if rng.random() < 0.5:
                calls -= 1
                cash += fair + half                 # they buy at your ask
            else:
                calls += 1
                cash -= fair - half                 # they sell at your bid
        # TODO 1: net_delta = calls * call_delta(...) + shares; if abs(net_delta) > delta_limit,
        #         trade stock to make it zero: target = -calls * call_delta(...),
        #         pay (target - shares) * s from cash, and set shares = target
        ...
        s *= math.exp(-true_vol**2 / 2 * dt + true_vol * math.sqrt(dt) * rng.gauss(0, 1))
    return cash + shares * s + calls * max(s - k, 0)


# Round 2: ETF = A + B; trade the gap when it beats costs.
def etf_round(seed, threshold, cost=0.03, steps=500, max_pos=10):
    rng = random.Random(seed)
    gap, pos, cash = 0.0, 0, 0.0
    for _ in range(steps):
        gap = 0.8 * gap + rng.gauss(0, 0.08)
        # TODO 2: as in Lesson 31 (3 legs per trade): sell the ETF when gap > threshold,
        #         buy it when gap < -threshold, within max_pos
        ...
    return cash + pos * gap - abs(pos) * 3 * cost


# Round 3: news shocks move fair value. Both market makers learn from fills;
# one also moves its fair value as soon as a headline arrives.
def news_round(seed, react, steps=500, half=0.5, learn=0.2):
    rng = random.Random(seed)
    fair, my_fair, pos, cash = 100.0, 100.0, 0, 0.0
    for _ in range(steps):
        news = 0.0
        if rng.random() < 0.02:
            news = rng.choice([-1, 1]) * rng.uniform(2, 5)
            fair += news
        fair += rng.gauss(0, 0.05)
        # TODO 3: if react, move my_fair by the news immediately
        ...
        bid, ask = my_fair - half, my_fair + half
        side = None
        u = rng.random()
        if u < 0.3:                                 # informed: trades only when you're wrong
            side = "buy" if fair > ask else "sell" if fair < bid else None
        elif u < 0.8:                               # noise
            side = rng.choice(["buy", "sell"])
        if side == "buy":
            pos -= 1
            cash += ask
            my_fair += learn
        elif side == "sell":
            pos += 1
            cash -= bid
            my_fair -= learn
    return cash + pos * fair


def summary(name, results):
    print(f"{name:<34} mean {statistics.mean(results):>8.2f}   worst {min(results):>8.2f}")


seeds = range(20)
summary("options, delta limit 2", [options_round(s, 2) for s in seeds])
summary("options, no hedging", [options_round(s, 1e9) for s in seeds])
summary("options, realized vol 45%", [options_round(s, 2, true_vol=0.45) for s in seeds])
summary("ETF arb, threshold 0.00", [etf_round(s, 0.0) for s in seeds])
summary("ETF arb, threshold 0.12", [etf_round(s, 0.12) for s in seeds])
summary("news, ignore headlines", [news_round(s, False) for s in seeds])
summary("news, react to headlines", [news_round(s, True) for s in seeds])
```

```bash
uv run python lessons/lesson39/cases.py
```

Expected output when every TODO is done:

```
options, delta limit 2             mean     9.66   worst    -2.68
options, no hedging                mean     6.42   worst   -64.39
options, realized vol 45%          mean     7.90   worst   -30.60
ETF arb, threshold 0.00            mean     2.49   worst    -3.09
ETF arb, threshold 0.12            mean    12.94   worst     7.85
news, ignore headlines             mean  -206.20   worst -1245.25
news, react to headlines           mean   110.01   worst    -9.10
```

Review it like a round-by-round P&L sheet:

- **Options:** hedging at a delta limit of 2 earns the spread with a worst seed of −2.7. Unhedged, the mean is similar but one seed loses 64: that's direction risk you didn't need. When realized vol (45%) beats your 30% estimate, hedging costs you and the worst case grows: your vol estimate is the real bet.
- **ETF:** trading every gap barely breaks even after 3 legs of costs; a threshold of 0.12 (≈ the costs) earns 5× more and never loses.
- **News:** ignoring headlines loses about 200 per round on average and up to 1,245, even though this market maker learns from its fills. Reacting to headlines turns it into +110. **News first, then quotes.**

:::hint
TODO 1: compute the delta with `call_delta(s, k, t, my_vol)` (your model, not the true vol, which you don't know).
:::

:::hint
TODO 2: `if gap > threshold and pos > -max_pos: cash += gap - 3 * cost; pos -= 1`, and the mirror image for `gap < -threshold`.
:::

:::hint
TODO 3: `if react: my_fair += news`. Keep it before the quotes are computed.
:::
:::

```bash
git add lessons/lesson39
git commit -m "Lesson 39: options and arbitrage case practice"
git push
```

### Rounds with partners (20 minutes each)

1. **Options:** one partner is the "stock" (rolls a die every minute: 1–2 down 2, 3–4 unchanged, 5–6 up 2, from 100). You quote a 100-strike call settling in 10 minutes. Delta limit ±3. Hedge by trading the "stock" with the partner at its current price.
2. **ETF:** Lesson 31's A, B and C = A + B game, with a 0.25 cost per leg.
3. **News:** Lesson 26's dice game, but a partner may announce "news" (reveal a die) at any time, and other players can trade instantly.

### Review

Fill in a table: round, P&L, worst trade, and one rule of thumb you'd change. Add the rules to your playbook from Lesson 35.

## Check yourself

1. Why hedge at a delta **limit** rather than after every trade?
2. In the news round, why is learning from fills not enough?
3. Your vol estimate is 30% and the stock moves at 45%. Do you want to be long or short options?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
1. Delta of the position = −10 × 0.6 = −6, so **buy 6 shares**.
2. Move your fair value in the news's direction (or widen/pull if unsure) **before** quoting again.
3. Compare with your Lesson 31 game.

**Confidence intervals**

1. **6 languages** (Arabic, Chinese, English, French, Russian, Spanish).
2. **1987** (October 19, 1987).
:::

:::reveal Check-yourself answers
1. Every hedge trade costs spread and fees. A limit keeps risk bounded while trading only when the exposure matters.
2. Fills teach you slowly, one trade at a time, and each of those trades is with someone who already knows: you pay for every lesson.
3. **Long**: options are cheap relative to how much the stock really moves, and delta-hedging a long option profits from large moves.
:::
