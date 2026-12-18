# Lesson 8A · Mixed practice before Checkpoint 1

**Goal:** solve problems that mix everything from Lessons 1–8, using a repeatable method, so Checkpoint 1 tests what you know rather than your nerves.

This is a **supplement** between Lesson 8 and Lesson 9. There's very little new material. The point is to practise *choosing* the right tool when the problem doesn't tell you which lesson it came from, the way the checkpoint and the competition won't.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: a method for new problems, decomposition, a tool map | 10 |
| Worked example | 5 |
| Practice problems | 15 |
| Lab: a mini trade blotter, start to finish | 25 |

This one runs about 65 minutes. The lab is the biggest you've built so far.

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/).

**Probability (4 min).**

1. You roll three fair dice. What is the probability all three show different numbers?
2. What is the expected value of one roll of a fair six-sided die? (Expected value = each outcome times its probability, added up. Lesson 21 goes deeper.)

**Confidence intervals (2 min).** 90% ranges, then widen.

1. How many bones are in an adult human body?
2. In what year did euro banknotes and coins enter circulation?
3. How long is the Panama Canal, in km?

:::drill

## Concept

### 1. A method for a problem you've never seen

Staring at a blank editor and typing is how beginners get stuck. Use the same five steps every time. They're adapted from how CS 61A and the mathematician George Pólya teach problem solving:

1. **Restate it.** In one sentence: what goes in, and what comes out? Write the input and output *types*: "a list of strings in, a dict of symbol → int out."
2. **Work two examples by hand,** including one edge case (empty input, one item, a bad row). These become your tests.
3. **Plan in comments** before writing code. Each comment is one step: `# split the line`, `# check 4 fields`, `# convert qty`.
4. **Code one comment at a time,** running after each.
5. **Check the edges** from step 2. Most checkpoint failures are on edge cases, not the main case.

### 2. Decompose: small functions you can test

When a task feels big, it's usually three small tasks wearing a trench coat. Split it into functions that each do one thing, and test each one alone before connecting them:

```
raw text ──► load_fills ──► list of Fill ──► build_book ──► dict of dicts ──► report ──► printed lines
               │
               └─► parse_fill (one line ─► one Fill, or raise ValueError)
```

Each arrow is a **shape** (Lesson 5A). If you can say the shape that goes in and out of every box, the code nearly writes itself, and when something breaks, you know which box to open.

### 3. Tool map: which lesson solves which kind of problem

| When the problem says… | Reach for | Lesson |
|---|---|---|
| "messy text into fields" | `.strip()`, `.split()`, `.upper()` | 4 |
| "total / how many / first / which ones" | the five loop patterns | 4A |
| "each item with its position / two lists together" | `enumerate`, `zip` | 4A |
| "look up by name / count by key" | dict, `.get(k, 0) + 1` | 5, 5A |
| "unique / in both" | set, `&`, `-` | 5 |
| "skip the bad rows" | `try` / `except ValueError` | 6 |
| "bad input should stop the program" | `raise ValueError(...)` | 6 |
| "a new list from an old one, in one line" | list comprehension | 7 |
| "sort by some field" | `sorted(xs, key=lambda x: ..., reverse=True)` | 7 |
| "a record with fields and computed values" | `@dataclass` with `@property` | 8 |

### 4. Two small additions

The lab uses two conveniences you haven't seen:

```pycon
>>> "a,1\nb,2".splitlines()
['a,1', 'b,2']
>>> for n, line in enumerate(["x", "y"], start=1):
...     print(n, line)
...
1 x
2 y
```

`text.splitlines()` splits a multi-line string into its lines. `enumerate(xs, start=1)` counts from 1 instead of 0, which is handy for "line 4 is bad" messages, since humans count lines from 1.

## Worked example

Watch the method on a small problem. **Task:** given lines like `"AAPL 189.5"`, return the symbol with the highest price, skipping lines whose price isn't a number.

```python
# Lesson 8A worked example: the five steps on a small problem.
# 1. Restate: list of "SYMBOL PRICE" strings in -> one symbol (str) out, or None.
# 2. Examples: ["AAPL 189.5", "F 12.4"] -> "AAPL";  ["X abc"] -> None (bad row skipped)
# 3. Plan: parse each line; skip bad ones; keep the best so far (the find-the-best pattern).


def priciest(lines):
    best_sym = None
    best_price = None
    for line in lines:
        parts = line.split()                    # split the line
        if len(parts) != 2:
            continue                            # wrong shape: skip
        try:
            price = float(parts[1])             # might raise ValueError
        except ValueError:
            continue                            # not a number: skip
        if best_price is None or price > best_price:
            best_sym, best_price = parts[0], price
    return best_sym


# 5. Check the edges.
print(priciest(["AAPL 189.5", "F 12.4", "NVDA 140"]))
print(priciest(["X abc", "lonely"]))
print(priciest([]))
```

Expected output:

```
AAPL
None
None
```

## Practice problems

The titles say which lessons each problem draws on. Before typing, do steps 1–3 of the method in a comment.

:::problems practice

## Lab

:::lab lessons/lesson08a/lab_blotter.py
**A mini trade blotter.** A *blotter* is the running record of a desk's trades. You'll take raw text (with two broken lines) all the way to a P&L report, as four small functions. Test each function on its own before connecting them; the starter shows how.

The P&L rule is the same as in Lesson 5A: a position's P&L is `qty * mark + cash`, where buying spends cash and selling receives it.

```python
# Lesson 8A lab: a mini trade blotter, start to finish
from dataclasses import dataclass

RAW = """AAPL,BUY,100,189.50
MSFT,BUY,20,410.00
aapl , sell , 40 , 192.00
TSLA,SELL,30
NVDA,BUY,fifty,140.00
TSLA,SELL,30,250.00
F,BUY,500,12.40"""

MARKS = {"AAPL": 193.00, "MSFT": 405.50, "TSLA": 245.00, "F": 12.10}


@dataclass
class Fill:
    symbol: str
    side: str
    qty: int
    price: float

    # TODO 1: two properties.
    #   signed_qty: qty for a BUY, -qty for a SELL
    #   notional:   qty * price


def parse_fill(line):
    """One line like "AAPL,BUY,100,189.50" -> a Fill. Raise ValueError if it's bad."""
    # TODO 2: split on commas and strip every field (a comprehension works well).
    #   Not exactly 4 fields -> raise ValueError(f"expected 4 fields, got {len(fields)}")
    #   Uppercase symbol and side; a side that isn't BUY or SELL -> raise ValueError.
    #   int() and float() raise ValueError on their own for bad numbers.
    ...


def load_fills(text):
    """Raw text -> (list of Fill, list of "line n: reason" strings)."""
    fills = []
    bad = []
    for n, line in enumerate(text.splitlines(), start=1):
        # TODO 3: try to parse the line. On ValueError, record f"line {n}: {err}".
        ...
    return fills, bad


def build_book(fills):
    """List of Fill -> {symbol: {"qty": int, "cash": float}}."""
    # TODO 4: the Lesson 5A pattern, using f.signed_qty.
    #   cash goes DOWN by signed_qty * price (a buy spends, a sell receives).
    ...


def report(book, marks):
    """Print one line per symbol (sorted), then the total."""
    # TODO 5: for each symbol, pnl = qty * mark + cash. Print with
    #   print(f"{sym:<5} {pos['qty']:>5}  P&L {pnl:>+9,.2f}")
    #   then print(f"total P&L {total:+,.2f}")
    ...


# Test the pieces one at a time first (delete these lines when they all work):
print(parse_fill("aapl , sell , 40 , 192.00"))

# The full run (uncomment once the pieces work):
# fills, bad = load_fills(RAW)
# print(f"loaded {len(fills)} fills, rejected {len(bad)}")
# for b in bad:
#     print("  " + b)
# biggest = sorted(fills, key=lambda f: f.notional, reverse=True)[0]
# print(f"biggest fill: {biggest.symbol} {biggest.notional:,.2f}")
# report(build_book(fills), MARKS)
```

After TODO 2, the test line should print:

```
Fill(symbol='AAPL', side='SELL', qty=40, price=192.0)
```

Expected output of the full run:

```
loaded 5 fills, rejected 2
  line 4: expected 4 fields, got 3
  line 5: invalid literal for int() with base 10: 'fifty'
biggest fill: AAPL 18,950.00
AAPL     60  P&L   +310.00
F       500  P&L   -150.00
MSFT     20  P&L    -90.00
TSLA    -30  P&L   +150.00
total P&L +220.00
```

Before TODO 4, check AAPL by hand: bought 100 at 189.50 (cash −18,950), sold 40 at 192 (cash +7,680). That leaves 60 shares worth 11,580, so the P&L is 11,580 − 11,270 = +310.

:::hint
TODO 2: `fields = [x.strip() for x in line.split(",")]`, then the length check, then `symbol, side, qty, price = fields`, then `return Fill(symbol.upper(), side, int(qty), float(price))`.
:::

:::hint
TODO 3: `try:` / `fills.append(parse_fill(line))` / `except ValueError as err:` / `bad.append(f"line {n}: {err}")`. The `{err}` shows the error's message.
:::

:::hint
TODO 4: it's the lab from Lesson 5A with `f.symbol` instead of `f["symbol"]`. Because `signed_qty` is already negative for sells, one formula covers both sides: `cash -= f.signed_qty * f.price`.
:::
:::

When it matches, commit:

```bash
git add lessons/lesson08a
git commit -m "Lesson 8A: mini blotter lab"
git push
```

## Check yourself

1. What are the five steps of the method, in order?
2. In the blotter, what shape goes into `build_book`, and what shape comes out?
3. Why is `parse_fill` a separate function from `load_fills`, instead of one big loop?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. 6 × 5 × 4 = 120 ways for all three to differ, out of 6³ = 216 → **0.556**.
2. (1 + 2 + 3 + 4 + 5 + 6) / 6 = 21/6 = **3.5**.

**Confidence intervals**

1. **206** bones.
2. Euro cash arrived on January 1, **2002** (the euro itself launched in 1999, but not as cash).
3. About **82 km**.
:::

:::reveal Check-yourself answers
1. Restate it (inputs and outputs), work examples by hand, plan in comments, code one comment at a time, check the edges.
2. A list of `Fill` objects goes in. A dict of dicts comes out: symbol → `{"qty": ..., "cash": ...}`.
3. So each piece can be tested alone. When a line is rejected, you can call `parse_fill` on just that line to see why, without running the whole pipeline.
:::
