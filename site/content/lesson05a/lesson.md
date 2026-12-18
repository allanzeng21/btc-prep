# Lesson 5A · Nested data: lists of dicts

**Goal:** get comfortable with the shapes that real trading data comes in (lists of dicts, dicts of dicts, dicts of lists) and with reaching inside them one layer at a time.

This is a **supplement** between Lesson 5 and Lesson 6. Lesson 5 introduced dicts quickly. From Lesson 6 on, every CSV row and every JSON file you load is nested data, so this lesson is pure reps.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: `.items()` and `.get()`, records, peeling layers, choosing a shape | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: portfolio report from raw fills | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/).

**Probability (4 min).**

1. You flip a fair coin 4 times. What is the probability of exactly 2 heads?
2. You roll a fair die twice. What is the probability the second roll is strictly higher than the first? (Of the 36 outcomes, 6 are ties. By symmetry, the rest split evenly between "higher" and "lower".)

**Confidence intervals (2 min).** 90% ranges, then widen.

1. How many member states does the United Nations have?
2. What is the diameter of the Earth, in km?
3. In what year was UC Berkeley founded?

:::drill

## Concept

### 1. Two dict tools you'll use constantly

You met these in Lesson 5. Today they become automatic.

```pycon
>>> pos = {"AAPL": 100, "MSFT": -50}
>>> for sym, qty in pos.items():
...     print(sym, qty)
...
AAPL 100
MSFT -50
>>> pos.get("NVDA"), pos.get("NVDA", 0)
(None, 0)
```

- `for key, value in d.items():` loops over both together, like `enumerate` gives you the index and the item.
- `d.get(key, default)` never crashes: it returns `default` (or `None` if you don't give one) when the key is missing. Use it whenever a key *might* be absent, such as a symbol with no price yet.

### 2. A list of dicts is a table

Think of a spreadsheet: each **row** is a dict, and its keys are the **column names**. A list of those dicts is the whole table.

```python
trades = [
    {"symbol": "AAPL", "qty": 100, "price": 190.0},
    {"symbol": "MSFT", "qty": -50, "price": 410.0},
]
```

Why dicts and not lists like `["AAPL", 100, 190.0]`? Because `t["price"]` says what it means, and `t[2]` doesn't. When a CSV gets a new column, code that uses names keeps working; code that counts positions breaks.

```pycon
>>> trades[1]["symbol"]
'MSFT'
>>> for t in trades:
...     print(t["symbol"], t["qty"])
...
AAPL 100
MSFT -50
```

### 3. Peel one layer at a time

Nested data is like Russian dolls: each `[...]` opens one doll. Read `book["AAPL"]["trades"][-1]` left to right, saying at each step what you're holding:

| Expression | You're holding |
|---|---|
| `book` | a dict: symbol → info |
| `book["AAPL"]` | a dict: `"bid"`, `"ask"`, `"trades"` → values |
| `book["AAPL"]["trades"]` | a list of prices |
| `book["AAPL"]["trades"][-1]` | one float: the latest trade |

When you get lost, `print(type(x))` or just `print(x)` at the layer you're on. A `KeyError` or `TypeError: list indices must be integers` almost always means you're holding a different doll than you think.

`d.get(key, {})` lets you chain safely: `book.get("TSLA", {}).get("bid")` gives `None` instead of crashing when TSLA is missing.

### 4. Choosing the shape

| You need to… | Use | Example |
|---|---|---|
| keep every record, in order | list of dicts | `[{"symbol": "AAPL", "qty": 100}, ...]` |
| look a record up by name | dict of dicts | `{"AAPL": {"qty": 100, "cash": -18950.0}}` |
| collect many items per key | dict of lists | `{"Tech": ["AAPL", "MSFT"], "Autos": ["F"]}` |

Converting between them is a loop. To build a dict of dicts, the pattern is **"create the inner dict the first time you see the key, then update it"**:

```python
book = {}
for t in trades:
    sym = t["symbol"]
    if sym not in book:
        book[sym] = {"qty": 0}
    book[sym]["qty"] = book[sym]["qty"] + t["qty"]
```

Inner lists and dicts are **mutable**, so `groups["Autos"].append("GM")` changes the list inside `groups` directly. There's no need to put it back.

**Common mistakes today:** `for x in d:` gives keys only (use `.items()` for both); `d["missing"]` crashes where `.get` wouldn't; using `t[0]` on a dict (dicts are looked up by key, not position); forgetting to create the inner dict before updating it.

## Worked example

Type this into `lessons/lesson05a/worked.py` and run it.

```python
# Lesson 5A worked example: from a list of dicts to a dict of lists.
orders = [
    {"side": "BUY", "symbol": "AAPL", "qty": 100},
    {"side": "SELL", "symbol": "TSLA", "qty": 20},
    {"side": "BUY", "symbol": "MSFT", "qty": 15},
]

by_side = {"BUY": [], "SELL": []}          # dict of lists, both keys up front
for o in orders:                           # each o is one dict (one "row")
    by_side[o["side"]].append(o["symbol"])

for side, symbols in by_side.items():      # key and value together
    print(f"{side}: {', '.join(symbols)}")

big = orders[0]["qty"] > 50                # peel: list -> dict -> int
print(f"first order is big: {big}")
```

Expected output:

```
BUY: AAPL, MSFT
SELL: TSLA
first order is big: True
```

## Practice problems

Before each one, say out loud what shape goes in and what shape comes out.

:::problems practice

## Lab

:::lab lessons/lesson05a/lab_portfolio.py
**Portfolio report from raw fills.** You get a list of fill dicts and a dict of latest prices (marks). Build a dict of dicts with each symbol's net quantity and cash, then report the P&L, skipping symbols that have no mark.

The money rule: a BUY *spends* cash (`cash` goes down by `qty * price`); a SELL *receives* cash. A position's **P&L** is its market value now plus the cash it has made or spent: `qty * mark + cash`.

```python
# Lesson 5A lab: a portfolio report from raw fills
fills = [
    {"side": "BUY", "symbol": "AAPL", "qty": 100, "price": 189.50},
    {"side": "BUY", "symbol": "MSFT", "qty": 20, "price": 410.00},
    {"side": "SELL", "symbol": "AAPL", "qty": 40, "price": 192.00},
    {"side": "SELL", "symbol": "TSLA", "qty": 30, "price": 250.00},
    {"side": "BUY", "symbol": "NVDA", "qty": 50, "price": 140.00},
    {"side": "BUY", "symbol": "AAPL", "qty": 10, "price": 191.00},
]
marks = {"AAPL": 193.00, "MSFT": 405.50, "TSLA": 245.00}

# TODO 1: build `book`, a dict of dicts: symbol -> {"qty": ..., "cash": ...}.
#   Create {"qty": 0, "cash": 0.0} the first time you see a symbol.
#   BUY: qty goes up by f["qty"], cash goes DOWN by f["qty"] * f["price"].
#   SELL: qty goes down, cash goes UP.
book = {}

print(book["AAPL"])

# TODO 2: loop over sorted(book). For each symbol, get its mark with marks.get(sym).
#   If there's no mark, add the symbol to `missing` and `continue`.
#   Otherwise compute value = qty * mark and pnl = value + cash, add pnl to total, and print:
#   print(f"{sym:<5} qty {pos['qty']:>5}  value {value:>10,.2f}  P&L {pnl:>+9,.2f}")
total = 0.0
missing = []

# TODO 3: print the total P&L and the symbols with no mark:
#   print(f"total P&L: {total:+,.2f}")
#   print(f"no mark for: {', '.join(missing)}")
```

Until TODO 1 is done, the `print(book["AAPL"])` line raises `KeyError: 'AAPL'`, since the book is empty (Lesson 4B: read it from the bottom). Expected output after TODO 1:

```
{'qty': 70, 'cash': -13180.0}
```

Expected output when every TODO is done:

```
{'qty': 70, 'cash': -13180.0}
AAPL  qty    70  value  13,510.00  P&L   +330.00
MSFT  qty    20  value   8,110.00  P&L    -90.00
TSLA  qty   -30  value  -7,350.00  P&L   +150.00
total P&L: +390.00
no mark for: NVDA
```

Check AAPL by hand before coding: spent 18,950 + 1,910, received 7,680, so cash is −13,180. Holding 70 shares at 193 is worth 13,510, so the P&L is +330.

:::hint
TODO 1: inside the loop, first `sym = f["symbol"]`, then `if sym not in book: book[sym] = {"qty": 0, "cash": 0.0}`. After that, `book[sym]` is the inner dict you update.
:::

:::hint
TODO 1: use an `if f["side"] == "BUY":` / `else:` with two update lines in each branch. Check AAPL's numbers before moving on.
:::

:::hint
TODO 2: `pos = book[sym]` gives you the inner dict, so `pos["qty"]` and `pos["cash"]` are the numbers. TSLA is a short: negative qty, positive cash. The formula needs no special case.
:::
:::

When it matches, commit:

```bash
git add lessons/lesson05a
git commit -m "Lesson 5A: nested data lab"
git push
```

## Check yourself

1. `book = {"AAPL": {"qty": 10}}`. Is `book["AAPL"]` a number or a dict? How do you get the 10?
2. What's the difference between `for k in d:` and `for k, v in d.items():`?
3. You need, for each sector, all its symbols. Which shape do you use?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. C(4, 2) = 6 ways out of 2^4 = 16 → **0.375**.
2. 6 of the 36 outcomes are ties. The other 30 split evenly: 15/36 = **0.417**.

**Confidence intervals**

1. **193** member states.
2. About **12,742 km** (mean diameter).
3. **1868**.
:::

:::reveal Check-yourself answers
1. A dict, `{"qty": 10}`. Peel one more layer: `book["AAPL"]["qty"]`.
2. The first gives only keys. The second gives each key with its value, so you don't have to write `d[k]`.
3. A dict of lists: `{"Tech": ["AAPL", "MSFT"], ...}`.
:::
