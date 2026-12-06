# Lesson 27 · Market making II: inventory and adverse selection

**Goal:** survive the two things that kill market makers. **Inventory risk**: you end up holding a big position as the price moves. **Adverse selection**: the people who trade with you know more than you, so getting filled is itself bad news. Fix both with skewed quotes, learning from fills, widening on suspicious flow, and position limits.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (timed mixed set) | 10 |
| Concept: inventory risk and skew, adverse selection, informed vs noise flow, markouts, limits | 15 |
| Worked example | 5 |
| Practice problems | 10 |
| Lab: add an informed trader; fix the market maker step by step | 15 |
| Game: hidden-card market with an informed partner | 5+ |

## Drill

Timed mixed set, with music or a podcast on.

**Mental math (4 min).** One round of Zetamac. Then by hand, 20 seconds each:

1. 0.3 × 0.7 + 0.7 × 0.2?
2. 15 × 99.75?
3. 2/3 of 0.45?

**Green Book-style (4 min).** A box has 2 coins: one fair, one with heads on both sides. You pick one at random, flip it, and see heads. What's the probability the **next** flip of the same coin is heads?

**Market-making round (2 min).** Your partner draws a card from 1–10 and looks at it. You quote. They trade 1 unit. **Then you requote**, using what their trade tells you. Do 3 trades per card.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many feet tall is the Statue of Liberty (ground to torch)?
2. In what year was the Bretton Woods monetary agreement signed?

:::drill

## Concept

### 1. Inventory risk and skew

Every fill changes your **position**. A market maker who has sold 50 is short 50, and a rise in price hurts. You don't want to guess direction; you want to get back to flat. So **skew** your quotes: move both bid and ask **against** your position.

center = fair − skew × position

Short 50 → center moves **up** → your bid is more attractive (people sell to you) and your ask less attractive (fewer buy from you). You drift back toward flat without crossing the spread.

### 2. Adverse selection: getting filled is information

If some traders know the true value, they buy from you only when your ask is **too low** and sell to you only when your bid is **too high**. Every fill from them loses money. And you can't tell which trades are theirs. So treat **every fill as evidence**:

- Someone bought at my ask → the value is more likely above my fair → **raise fair** a little.
- Someone sold at my bid → **lower fair** a little.

This is Bayes from Lesson 21 in action. The classic model (Glosten-Milgrom): if a fraction α of traders are informed, a competitive ask is **E[value | someone buys]**, which sits above the plain expected value. The spread exists **because** of informed traders.

### 3. Noise vs informed flow, and markouts

Noise traders arrive on both sides at random. Informed flow comes in **runs**: the same side again and again, until the price has moved. A simple defense: **widen after several fills on the same side**, then let the extra width decay.

To measure flow, compute **markouts**: for each fill, how the mid moved h steps later, from your side. If you bought at 100 and the mid is 99.6 a few steps later, that fill's markout is −0.4. Consistently negative markouts mean you're trading with people who know more.

### 4. Position limits

Set a **hard limit**: at the limit, stop quoting the side that would make it bigger. In competitions, breaching a limit is often penalized or disqualifying. It also caps the damage from a fair value that's simply wrong.

**Common mistakes today:** skewing the wrong way (short → your quotes should go **up**); treating every fill as noise; trading to flatten by crossing the spread when skew would do it for free; widening forever and trading nothing.

## Worked example

The competitive ask with informed traders (Glosten-Milgrom). The value is 90 or 110, equally likely. A fraction α of traders know it; informed traders buy only if it's 110. Noise traders buy or sell 50/50. Type this into `lessons/lesson27/worked.py`.

```python
# Lesson 27 worked example: how informed traders set the spread.
def competitive_quotes(low, high, alpha):
    p_buy_if_high = alpha + (1 - alpha) / 2      # informed all buy, noise half buy
    p_buy_if_low = (1 - alpha) / 2
    p_high_given_buy = p_buy_if_high / (p_buy_if_high + p_buy_if_low)
    ask = low + (high - low) * p_high_given_buy  # E[value | a buy]
    bid = low + high - ask                       # symmetric
    return bid, ask

for alpha in [0.0, 0.1, 0.3, 0.6]:
    bid, ask = competitive_quotes(90, 110, alpha)
    print(f"informed share {alpha:.1f}: market {bid:.1f} @ {ask:.1f}  (spread {ask - bid:.1f})")
```

Expected output:

```
informed share 0.0: market 100.0 @ 100.0  (spread 0.0)
informed share 0.1: market 99.0 @ 101.0  (spread 2.0)
informed share 0.3: market 97.0 @ 103.0  (spread 6.0)
informed share 0.6: market 94.0 @ 106.0  (spread 12.0)
```

With no informed traders, a zero spread breaks even. The more informed flow, the wider you must quote just to break even. Here the half-spread is α × (high − low)/2 exactly.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson27/adverse.py
**Make a market maker survive informed flow.** The true value follows a random walk. Each step one taker arrives: with probability 30% it's **informed** (knows the value, trades only when your quote is wrong), otherwise it's noise (buys or sells at random). You start at fair = 100 with a half-spread of 0.5 and **never see the true value**. Then add the fixes one at a time, across 20 seeds each.

Starter code:

```python
"""Lesson 27 lab: informed flow, inventory skew and widening."""
import random
import statistics


def run(seed, skew=0.0, learn=0.0, widen=0.0, steps=2000, informed_share=0.3):
    rng = random.Random(seed)
    value = 100.0
    fair = 100.0
    half = 0.5
    extra = 0.0
    pos = 0
    cash = 0.0
    max_pos = 0
    last_side = None
    for _ in range(steps):
        value += rng.gauss(0, 0.3)
        # TODO 1: center = fair minus skew times position;
        #         bid, ask = center -/+ (half + extra)
        ...
        if rng.random() < informed_share:
            if value > ask:
                side = "buy"         # the taker buys from you at your ask
            elif value < bid:
                side = "sell"        # the taker sells to you at your bid
            else:
                side = None
        else:
            side = rng.choice(["buy", "sell"])
        # TODO 2: if the taker buys, you sell 1: pos -= 1, cash += ask, fair += learn.
        #         If the taker sells, you buy 1: pos += 1, cash -= bid, fair -= learn.
        ...
        # TODO 3: if side is the same as last_side (two fills in a row on one side),
        #         extra += widen. Then, if side is not None, last_side = side.
        ...
        extra *= 0.9
        max_pos = max(max_pos, abs(pos))
    return cash + pos * value, max_pos


def summary(name, **kw):
    res = [run(seed, **kw) for seed in range(20)]
    pnls = [p for p, _ in res]
    print(f"{name:<28} mean P&L {statistics.mean(pnls):>8.1f}   worst {min(pnls):>8.1f}   mean max |pos| {statistics.mean(m for _, m in res):>6.1f}")


print("no informed traders:")
summary("  naive", informed_share=0.0)
print("30% informed:")
summary("  naive")
summary("  + inventory skew", skew=0.05)
summary("  + learn from fills", skew=0.05, learn=0.15)
summary("  + widen on same-side runs", skew=0.05, learn=0.15, widen=0.3)
```

```bash
uv run python lessons/lesson27/adverse.py
```

Expected output when every TODO is done:

```
no informed traders:
  naive                      mean P&L   1132.0   worst   -214.4   mean max |pos|   50.2
30% informed:
  naive                      mean P&L  -4166.4   worst -16389.4   mean max |pos|  389.4
  + inventory skew           mean P&L   -907.1   worst  -7773.5   mean max |pos|  234.2
  + learn from fills         mean P&L    247.5   worst  -1502.5   mean max |pos|   78.8
  + widen on same-side runs  mean P&L   2018.3   worst    471.8   mean max |pos|   76.2
```

What happened:

- Against pure noise the naive quoter makes money. Add 30% informed flow and it loses about 4,000 on average, while its position grows to hundreds of units: it keeps selling into a rising price.
- **Skew** cuts the damage by pushing the position back toward flat, but on its own it can't stop the bleeding.
- **Learning from fills** is the big fix: each fill nudges fair value toward the truth, so the informed trader's edge shrinks and inventory stays small.
- **Widening on runs** makes the strategy profitable even in the worst of the 20 seeds. Report the mean and the worst case, never just your best seed.

:::hint
TODO 1: `center = fair - skew * pos`, then `bid, ask = center - half - extra, center + half + extra`.
:::

:::hint
TODO 2: two branches, `if side == "buy": ...` and `elif side == "sell": ...`. Watch the signs: when the taker buys, **you** sell, so your position goes down and your cash goes up by the ask.
:::

:::hint
TODO 3: `if side and side == last_side: extra += widen`, then `if side: last_side = side`. Keep exactly this order, or your numbers won't match.
:::
:::

```bash
git add lessons/lesson27
git commit -m "Lesson 27: adverse selection, skew, learning from fills"
git push
```

### Game: hidden-card market with an informed partner

Your partner draws a card from 1–10 and looks at it. You quote a market, size 1. They may buy, sell or pass. **After each trade, requote**, moving your market in the direction of their trade (they bought → the card is probably high). Three trades per card, then reveal and settle. Play 5 cards.

Afterwards, compare with Lesson 23's drill: quoting 3.5 @ 7.5 without updating lost about $0.90 per trade. Did updating help?

## Check yourself

1. You're long 40 and your fair value is 50. Should your quotes be centered above or below 50?
2. Why is "someone just bought from me" bad news on average?
3. What's a markout, and what does a consistently negative one mean?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 0.21 + 0.14 = **0.35**.
2. 1,500 − 3.75 = **1,496.25**.
3. **0.3**.

**Green Book-style**

After seeing heads, P(two-headed) = (1/2 · 1)/(1/2 · 1 + 1/2 · 1/2) = 2/3. Next flip heads: 2/3 · 1 + 1/3 · 1/2 = **5/6 ≈ 0.833**.

**Market-making round**

If they buy at your ask, the card is probably above it: move both quotes up. If they keep buying, keep moving. Three trades in a row on the same side should leave your market well above where you started.

**Confidence intervals**

1. **305 feet** (305 ft (93 m) including pedestal).
2. **1944** (July 1944).
:::

:::reveal Check-yourself answers
1. **Below** 50. You're long, so skew down: a lower ask makes people buy from you, and a lower bid makes them less likely to sell to you.
2. Some buyers are informed and buy only when the value is above your ask. So, averaged over all buyers, the value after a buy is higher than your fair value was.
3. The move in the mid h steps after a fill, measured from your side (for a buy: later mid − your price). Consistently negative markouts mean the people trading with you know where the price is going: widen, learn faster, or trade less.
:::
