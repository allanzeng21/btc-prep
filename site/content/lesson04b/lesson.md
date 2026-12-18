# Lesson 4B · Reading errors and debugging

**Goal:** when code crashes or gives a wrong answer, find the cause in minutes instead of staring at it. You'll learn to read a traceback, recognize the common errors, trace code by hand, and use print debugging.

This is a **supplement** between Lesson 4 and Lesson 5. Every lesson from here on assumes you can debug your own code, and that skill only comes from practice.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: tracebacks, the common errors, trace tables, print debugging | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: debug a P&L report with four bugs | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/).

**Probability (4 min).**

1. You flip a fair coin 5 times. What is the probability of at least one head?
2. You draw 2 cards from a 52-card deck, without putting the first back. What is the probability both are aces? (Multiply: the chance the first is an ace, times the chance the second is an ace *given* the first was.)

**Confidence intervals (2 min).** 90% ranges; then widen them.

1. How tall is Mount Everest, in meters?
2. In what year was Python first released?
3. How fast does sound travel in air at sea level, in meters per second?

:::drill

## Concept

### 1. A traceback is a map, read from the bottom up

When Python crashes, it prints a **traceback**: the chain of function calls that led to the crash. Save this file as `tb.py` and run it:

```python
def average(prices):
    return sum(prices) / len(prices)


def report(prices):
    avg = average(prices)
    print(f"average {avg:.2f}")


report([])
```

```
Traceback (most recent call last):
  File "tb.py", line 10, in <module>
    report([])
    ~~~~~~^^^^
  File "tb.py", line 6, in report
    avg = average(prices)
  File "tb.py", line 2, in average
    return sum(prices) / len(prices)
           ~~~~~~~~~~~~^~~~~~~~~~~~~
ZeroDivisionError: division by zero
```

Read it like a detective, **from the bottom**:

1. **Last line: what went wrong.** `ZeroDivisionError: division by zero`. The name is the error type; after the colon is the message.
2. **The line just above it: where.** Line 2, inside `average`. The `~~~^~~~` marks point at the exact operation.
3. **Going up: how you got there.** `average` was called by `report` on line 6, which was called on line 10. "most recent call last" means the bottom is where it actually broke.

The crash line isn't always where the *mistake* is. Here, `average` is fine; the real question is "why did anyone pass it an empty list?" Walk up the chain until you find the line that's actually wrong.

### 2. The errors you'll meet most

| Error | What it means | Typical cause |
|---|---|---|
| `SyntaxError` | Python can't even read the file | missing `:` or `)`, unclosed quote |
| `IndentationError` | the spaces at the start of a line are wrong | mixing tabs and spaces, a body not indented |
| `NameError` | that name isn't defined | a typo (`totl`), or using a name before setting it |
| `TypeError` | the operation doesn't work on that type | `"AAPL" + 5`, calling a function with the wrong number of arguments |
| `ValueError` | right type, unusable value | `int("12.5")`, unpacking 4 items into 5 names |
| `IndexError` | a list index past the end | `prices[len(prices)]`, `range(len(xs) + 1)` |
| `AttributeError` | that object has no such method | `None.append(...)`, often because a method returned `None` |
| `ZeroDivisionError` | dividing by zero | an empty list's average |

`AttributeError: 'NoneType' object has no attribute 'append'` is worth memorizing. It nearly always means a name holds `None` because you stored the result of something that returns nothing, like `fills = fills.append(x)`.

### 3. Wrong answers: the trace table

Crashes are the *easy* bugs: Python tells you where they are. The hard bugs give a wrong answer quietly. For those, **trace the code by hand** with a table: one column per variable, one row per pass of the loop. It's what a CS 61A exam makes you do, and it's how you find bugs without guessing.

```python
total = 0
for i in range(1, 4):
    total = total + i * 2
```

| pass | `i` | `total` after |
|---|---|---|
| 1 | 1 | 2 |
| 2 | 2 | 6 |
| 3 | 3 | 12 |

When your table and the program disagree, the bug is in the first row where they differ. Watch the edges especially: the first pass, the last pass, and empty input. One edge to know about: an index of `-1` doesn't crash. It quietly means "the last item", so `prices[i - 1]` with `i = 0` reads the **end** of the list.

### 4. Print debugging, and a routine

When a table gets long, let Python fill it in. Put a `print` inside the loop. The `=` trick in an f-string prints the name with the value:

```pycon
>>> qty = 5
>>> total = 3
>>> print(f"{qty=} {total=}")
qty=5 total=3
```

The routine, every time:

1. **Reproduce** it: find the smallest input that shows the bug.
2. **Read** the last line of the traceback, then the line above it.
3. **Guess** one specific cause ("the loop goes one index too far").
4. **Test** that guess with a print or a trace table, *before* changing code.
5. **Fix one thing**, run again, and remove your debug prints.

Changing several things at once and hoping is the slowest way to debug.

**Common mistakes today:** reading the traceback from the top; fixing the line that crashed when the real mistake is further up; changing code before you know the cause.

## Worked example

Type this into `lessons/lesson04b/worked.py`, run it, watch it crash, then fix it.

```python
# Lesson 4B worked example: a crash, then the fix.
symbols = ["aapl ", " msft", "nvda"]

clean = []
for s in symbols:
    clean = clean.append(s.strip().upper())   # BUG: .append returns None

print(clean)
```

It crashes on the **second** pass:

```
Traceback (most recent call last):
  File "worked.py", line 6, in <module>
    clean = clean.append(s.strip().upper())   # BUG: .append returns None
            ^^^^^^^^^^^^
AttributeError: 'NoneType' object has no attribute 'append'
```

Bottom line: something is `None`. The line above: it's `clean`. Why? On the first pass, `clean.append(...)` returned `None`, and we stored that in `clean`. The fix is to call `.append` without assigning: `clean.append(s.strip().upper())`. Then it prints:

```
['AAPL', 'MSFT', 'NVDA']
```

## Practice problems

For each **Fix** problem, press **Run** first and read what happens before you touch anything.

:::problems practice

## Lab

:::lab lessons/lesson04b/lab_debug_report.py
**Debug a P&L report.** Copy this file exactly; it has **four bugs**: two crashes and two wrong answers. Fix one bug at a time, and above each fix write a comment: `# BUG n: <error name or "wrong answer">, line <number>, cause: <one sentence>`. That comment is the real exercise. In a competition, you won't have time to guess.

A BUY profits when the price rises: `(exit - entry) * qty`. A SELL (a short) profits when the price falls: `(entry - exit) * qty`.

```python
# Lesson 4B lab: debug this P&L report. It has FOUR bugs.
# Fix them one at a time. For each one, write a comment ABOVE your fix:
#   BUG n: <error name or "wrong answer">, line <number>, cause: <one sentence>


def trade_pnl(side, qty, entry, exit_price):
    """P&L of a round trip. BUY profits when price rises; SELL (short) when it falls."""
    if side == "BUY":
        return (exit_price - entry) * qty
    elif side == "SELL":
        return (exit_price - entry) * qty
    return None


def summarize(trades):
    """trades is a list of [side, qty, symbol, entry, exit] lists."""
    pnls = []
    for t in trades:
        side, qty, symbol, entry, exit_price = t
        pnls.append(trade_pnl(side, qty, entry, exit_price))
    wins = 0
    for p in pnls:
        if p > 0:
            wins = wins + 1
    best = 0
    for i in range(len(pnls)):
        if pnls[i] > pnls[best]:
            best = i
    print("trades: " + len(trades))
    print(f"wins: {wins}")
    print(f"total P&L: {sum(pnl):,.2f}")
    print(f"best: {trades[best][2]} {pnls[best]:+,.2f}")


trades = [
    ["BUY", 100, "AAPL", 189.50, 192.00],
    ["SELL", 50, "TSLA", 250.00, 240.00],
    ["BUY", 200, "F", 12.40, 12.10],
    ["SELL", 30, "NVDA", 140.00, 143.00],
]
summarize(trades[1:])
```

First, work out the right answers **by hand** with a small table (one row per trade: side, P&L). Then you'll know when the program is wrong. Expected output once all four bugs are fixed:

```
trades: 4
wins: 2
total P&L: 600.00
best: TSLA +500.00
```

:::hint
The two crashes come first, and the traceback names each one. For `"trades: " + len(trades)`: you can't add a string and a number. Wrap the number in `str(...)`, or use an f-string instead.
:::

:::hint
After the crashes are fixed, the numbers are wrong. Compare the program's output with your hand table. Which trades does the report include? Look at the last line of the file.
:::

:::hint
The TSLA short should make money: it was sold at 250 and bought back at 240. If your report shows it losing, look at the `SELL` formula.
:::
:::

When it matches, commit:

```bash
git add lessons/lesson04b
git commit -m "Lesson 4B: debugging lab"
git push
```

## Check yourself

1. A traceback has five `File ...` lines. Which one shows where the error actually happened?
2. `fills.append(1)` raises `AttributeError: 'NoneType' object has no attribute 'append'`. What is `fills`, and what likely set it?
3. A loop gives the right answer for `[1, 2, 3]` but the wrong one for `[]` and `[7]`. What does that tell you about where to look?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. No heads in 5 flips: (1/2)^5 = 1/32. At least one head: 31/32 = **0.969**.
2. 4/52 × 3/51 = 12/2652 = 1/221 = **0.0045**.

**Confidence intervals**

1. Everest is **8,849 m** (2020 survey).
2. Python 0.9 was released in **1991**.
3. About **343 m/s** at 20 °C.
:::

:::reveal Check-yourself answers
1. The **last** one, just above the error message. "most recent call last" means the bottom is where it broke.
2. `fills` is `None`. Most likely an earlier line did `fills = fills.append(...)`, storing the `None` that `.append` returns.
3. The bug is at an **edge**: the empty-list case, or the first or last pass of the loop. Trace those inputs by hand.
:::
