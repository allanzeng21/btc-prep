# Lesson 32 · Checkpoint 4: live market-making game

**Goal:** put Phase 4 together under pressure. Play 60 minutes of live market-making games against at least two other people: dice, hidden cards and an ETF-arbitrage round. Record every trade, then score yourself with code.

**Checkpoint 4 pass bar:**

1. **Positive total P&L** across the session.
2. **No position-limit breaches.** The limit is 5 units per product, at any moment.
3. **A written review of your three worst trades**, and what you'd do differently in each.

If you miss the bar, redo Lessons 26 and 27 and play another session.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (timed mixed set) | 10 |
| Concept: rules of the session and a pre-game checklist | 5 |
| Worked example | 5 |
| Practice problems (the scorer's pieces) | 15 |
| Session: three 20-minute rounds | 60 |
| Lab: score your log and write the review | 20 |

## Drill

Timed mixed set, with music or a podcast on.

**Mental math (4 min).** One round of Zetamac. Then by hand, 20 seconds each:

1. 3 × 11.5 − 2 × 9.5?
2. 0.4 × 0.25 × 0.5 × 80?
3. 7/36 as a decimal?

**Green Book-style (4 min).** You quote 4 @ 6 on a card from 1–10 to someone who sees it. What's your expected loss per round if they always trade when it's profitable?

**Market-making round (2 min).** Warm up: one round of the 3-dice game from Lesson 26 with your session partners.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many miles long is the Panama Canal?
2. In what year did the UK's 'Big Bang' deregulate the London Stock Exchange?

:::drill

## Concept

### Session rules

Use these rules so your score means something:

- **Products.** Round 1: the sum of 3 dice, revealed one at a time (`SUM3`). Round 2: a hidden card from 1–10 that **one** other player sees (`CARD`). Round 3: A = one die, B = another die, C = A + B, each die seen by a different player (`A`, `B`, `C`).
- **Size 1–2 per trade. Position limit 5 per product.** A trade that would take you past 5 isn't allowed. Refuse it.
- **Everyone quotes and everyone trades.** Rotate who makes markets every few minutes.
- **Write down every trade immediately**, in the format below. A trade you didn't record didn't happen.

### Trade log format

One CSV row per trade, from **your** side:

```
round,product,my_side,price,qty
dice,SUM3,SELL,11.5,1
```

At the end of each round, write the settlement value of each product.

### Pre-game checklist

- **Fair value first**, then width from uncertainty (Lesson 26).
- **Requote after every trade** and every reveal. A fill is information (Lesson 27).
- **Skew** when your position grows; you don't need to cross the spread to get flat.
- In the ETF round, keep C's market consistent with A + B (Lesson 31).
- **Pass** when you have no edge.

## Worked example

The scorer's core: P&L of one trade, from your side. Type this into `lessons/lesson32/worked.py`.

```python
# Lesson 32 worked example: P&L of trades from my side.
def trade_pnl(my_side, price, qty, settle):
    sign = 1 if my_side == "BUY" else -1
    return sign * (settle - price) * qty

print(trade_pnl("SELL", 11.5, 1, 14))   # I sold at 11.5; it settled at 14
print(trade_pnl("BUY", 9.5, 2, 14))     # I bought 2 at 9.5
print(trade_pnl("BUY", 3.0, 3, 2))      # I bought 3 cards at 3; the card was 2
```

Expected output:

```
-2.5
9.0
-3.0
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson32/score.py
**Score the session.** Write a scorer that reads a trade log and prints P&L by round, the total, final positions, every limit breach, your three worst trades, and whether you passed. Test it on the sample log in the starter code first (it has a planted breach), then replace `SAMPLE_LOG` and `SETTLE` with your real session.

Starter code:

```python
"""Checkpoint 4: score a market-making session from a trade log."""
import csv
import io

LIMIT = 5   # max absolute position per product, at any time

SAMPLE_LOG = """round,product,my_side,price,qty
dice,SUM3,SELL,11.5,1
dice,SUM3,SELL,12.0,1
dice,SUM3,BUY,9.5,2
dice,SUM3,SELL,13.0,1
cards,CARD,BUY,4.0,1
cards,CARD,BUY,3.5,2
cards,CARD,BUY,3.0,3
cards,CARD,SELL,6.5,1
etf,A,SELL,3.8,2
etf,B,SELL,3.9,2
etf,C,BUY,7.2,2
etf,C,SELL,8.0,1
"""
SETTLE = {"SUM3": 14, "CARD": 2, "A": 4, "B": 3, "C": 7}


def load(text):
    rows = list(csv.DictReader(io.StringIO(text)))
    # TODO 1: convert each row's "price" to float and "qty" to int
    ...
    return rows


def trade_pnl(row, settle):
    # TODO 2: as in the worked example, using settle[row["product"]]
    ...


trades = load(SAMPLE_LOG)
by_round = {}
positions = {}
breaches = []
for i, t in enumerate(trades):
    # TODO 3: add this trade's P&L to by_round[t["round"]]; update positions[t["product"]]
    #         (+qty for a BUY, -qty for a SELL); if abs(position) > LIMIT, append
    #         (i, product, position) to breaches
    ...

for name, pnl in by_round.items():
    print(f"round {name:<6} P&L {pnl:+6.2f}")
print(f"total P&L {sum(by_round.values()):+.2f}")
print(f"final positions: {positions}")
print(f"limit breaches: {breaches if breaches else 'none'}")
# TODO 4: worst = indices of the 3 trades with the lowest P&L (sorted, lowest first)
print("three worst trades:")
for i in worst:
    t = trades[i]
    print(f"  #{i} {t['round']:<6} {t['my_side']:<4} {t['qty']} {t['product']} @ {t['price']}: {trade_pnl(t, SETTLE):+.2f}")
pass_bar = sum(by_round.values()) > 0 and not breaches
print("PASS" if pass_bar else "NOT YET: positive total P&L and no breaches are required")
```

```bash
uv run python lessons/lesson32/score.py
```

Expected output on the sample log:

```
round dice   P&L  +3.50
round cards  P&L  -3.50
round etf    P&L  +2.00
total P&L +2.00
final positions: {'SUM3': -1, 'CARD': 5, 'A': -2, 'B': -2, 'C': 1}
limit breaches: [(6, 'CARD', 6)]
three worst trades:
  #5 cards  BUY  2 CARD @ 3.5: -3.00
  #6 cards  BUY  3 CARD @ 3.0: -3.00
  #0 dice   SELL 1 SUM3 @ 11.5: -2.50
NOT YET: positive total P&L and no breaches are required
```

The sample player made money overall and still failed. In the card round they kept **buying** from someone who could see the card, lowering their bid a little each time instead of asking why the other player kept selling. That's adverse selection, and it also broke the position limit. Their review should say: after two sells in a row from the informed player, move the whole market down hard, and stop buying at 5.

**Then write your review** at the top of `score.py` as a docstring: for each of your three worst trades, what you knew, what you did, and what you'll do next time.

:::hint
TODO 1: `r["price"] = float(r["price"])` and `r["qty"] = int(r["qty"])` inside a loop over `rows`.
:::

:::hint
TODO 3: `by_round[t["round"]] = by_round.get(t["round"], 0) + trade_pnl(t, SETTLE)`. Dicts keep insertion order, so rounds print in the order they first appear.
:::

:::hint
TODO 4: `worst = sorted(range(len(trades)), key=lambda i: trade_pnl(trades[i], SETTLE))[:3]`. Python's sort is stable, so ties keep log order, which matches the expected output.
:::
:::

```bash
git add lessons/lesson32
git commit -m "Checkpoint 4: session log, scorer and review"
git push
```

## Check yourself

1. Which of your trades lost the most, and what information did you ignore?
2. Did you ever refuse a trade because of the limit? Should you have refused earlier?
3. Was your C market ever inconsistent with A + B? Did anyone take advantage?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 34.5 − 19 = **15.5**.
2. **4**.
3. **0.194**.

**Green Book-style**

They buy at 6 when the card is 7–10 (gains 1, 2, 3, 4) and sell at 4 when it's 1–3 (gains 3, 2, 1). Total 16 over 10 cards: **$1.60 per round**.

**Market-making round**

Compare your quotes to Lesson 26's worked example: about 7.5 @ 13.5 before any rolls, tightening as dice appear.

**Confidence intervals**

1. **51 miles** (about 51 miles (82 km)).
2. **1986** (October 27, 1986).
:::

:::reveal Check-yourself answers
These are about your own session, so there's no single right answer. A good review names the **information** you had (a run of same-side trades, a reveal, an inconsistent ETF price), the **action** you took, and a **rule** you'll follow next time ("after 2 same-side fills from an informed player, move my market by at least 1").
:::
