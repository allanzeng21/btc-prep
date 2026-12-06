# Lesson 3 · Functions

**Goal:** package a calculation as a function you can call again and again, and understand the difference between *returning* a value and *printing* it.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (new: the complement trick) | 10 |
| Concept: def, return vs print, defaults and keywords, scope | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: trade math as functions | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/). Record both scores.

**Probability (4 min).** *New method, the complement:* "at least one" is hard to count directly but easy to flip. P(at least one) = 1 − P(none). For example, P(at least one head in 2 flips) = 1 − P(no heads) = 1 − 1/4 = 3/4.

1. You flip three fair coins. What is the probability of at least one head?
2. You roll two fair dice. What is the probability that at least one shows a 6?

**Confidence intervals (2 min).** 90% ranges. Your hit rate so far says your ranges are too narrow: make them wider than feels comfortable.

1. In what year was the New York Stock Exchange founded?
2. How far is the Moon from Earth, in kilometers (average)?
3. How long is the main span of the Golden Gate Bridge, in meters?

:::drill

## Concept

### 1. Defining and calling a function

A **function** is a named, reusable recipe. You write it once with `def` and **call** it as many times as you like:

```python
def fee_cost(shares, fee_per_share):
    total = shares * fee_per_share
    return total

print(fee_cost(200, 0.005))     # 1.0
print(fee_cost(1000, 0.01))     # 10.0
```

- `shares` and `fee_per_share` are **parameters**: names that exist only inside the function.
- `200` and `0.005` are **arguments**: the values you pass in when calling. They're stuck onto the parameter names in order.
- `return total` hands the value back to whoever called the function, and ends the function immediately.

Defining a function doesn't run it. Its body runs only when you call it.

### 2. return vs print (the most important idea today)

`print` *shows* a value on the screen. `return` *gives* a value back so the rest of your program can use it. A function with no `return` gives back `None`, Python's "nothing" value.

```pycon
>>> def show_bps(rate):
...     print(rate * 10000)
...
>>> def to_bps(rate):
...     return rate * 10000
...
>>> a = show_bps(0.0025)
25.0
>>> b = to_bps(0.0025)
>>> print(a, b)
None 25.0
>>> b + 5
30.0
>>> a + 5
TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'
```

`show_bps` printed 25.0 but returned `None`, so `a` is `None`, and `a + 5` crashes. **Rule: functions that compute should return. Print only at the edges of your program.** Whenever you read a function, ask: does every path reach a `return`? If not, it can return `None`.

### 3. Defaults and keyword arguments

A parameter can have a **default value**, used when the caller leaves it out. Callers can also pass arguments **by name**, in any order:

```python
def position_value(qty: int, price: float, multiplier: int = 1) -> float:
    """Return the dollar value of a position.

    multiplier is 1 for stock and 100 for a standard US option contract.
    """
    return qty * price * multiplier

position_value(300, 25.0)                       # 7500.0
position_value(3, 2.50, multiplier=100)         # 750.0
position_value(price=2.50, qty=3, multiplier=100)
```

Two extras in that example:

- **Type hints** (`qty: int`, `-> float`) document what goes in and comes out. Python doesn't enforce them, but they help you and your editor.
- A **docstring** (the triple-quoted text on the first line) explains the function. `help(position_value)` shows it.

### 4. Scope, pure functions, guard clauses

Names created inside a function are **local**: they exist only while the function runs, and they never change a variable with the same name outside. A **pure function** uses only its arguments and returns a result, with no printing and no changes outside. Pure functions are easy to test, which is why the practice problems here are pure.

A **guard clause** handles a bad case at the top and returns early:

```python
def avg_price(total, shares):
    if shares == 0:
        return None          # guard: avoid dividing by zero
    return total / shares
```

While you're sketching, `...` is a placeholder body: `def f(x): ...` is valid Python that returns `None`.

**Operator precedence:** `*` and `/` happen before `+` and `-`, and `**` (power) before both. `2 + 3 * 4` is 14, and `(2 + 3) * 4` is 20. Use parentheses when in doubt.

**Common mistakes today:** printing inside a function instead of returning; forgetting the `:` after `def`; calling a function before it's defined; assuming a variable set inside a function is visible outside it.

## Worked example

Type this into `lessons/lesson03/ex2.py` and run `uv run python lessons/lesson03/ex2.py`. Predict each line before you run it.

```python
# ex2.py: return vs print
def show_bps(rate):
    print(rate * 10000)       # shows the value, returns None

def to_bps(rate):
    return rate * 10000       # hands the value back

a = show_bps(0.0025)
b = to_bps(0.0025)

print("a is", a)
print("b is", b)
print("b + 5 =", b + 5)
```

Expected output:

```
25.0
a is None
b is 25.0
b + 5 = 30.0
```

Then add `print("a + 5 =", a + 5)` at the end and read the error it gives. That error is what "printed instead of returned" looks like in real code.

## Practice problems

Write each function in the editor and press **Check**: the tests call your function with several inputs.

:::problems practice

## Lab

:::lab lessons/lesson03/trade_math.py
**Trade math as functions.** Build three small, pure functions, then combine them to price a real round trip.

Starter code:

```python
"""Lesson 3 lab: trade math as functions."""


# TODO 1: notional = qty * price
def notional(qty: int, price: float) -> float:
    """Return the dollar value of qty shares at price."""
    ...


# TODO 2: round-trip P&L
# side is "BUY" (you bought first, sold later) or "SELL" (short: sold first, bought back later).
# fee is dollars PER SHARE, charged on BOTH trades, so total fee = 2 * qty * fee.
#   BUY:  (exit_price - entry) * qty - total fee
#   SELL: (entry - exit_price) * qty - total fee
#   any other side: return None
def pnl(side: str, qty: int, entry: float, exit_price: float, fee: float = 0.0) -> float:
    """Return round-trip P&L in dollars, after fees."""
    ...


# TODO 3: VWAP of two fills = total dollars / total shares
# If total shares is 0, return None (dividing by 0 would crash).
def vwap2(qty1: int, px1: float, qty2: int, px2: float) -> float:
    """Return the volume-weighted average price of two fills."""
    ...


print("TODO 1")
print(notional(100, 189.50))
print(f"{notional(250, 42.17):,.2f}")

print("TODO 2")
print(pnl("BUY", 100, 50.0, 52.0))
print(pnl("SELL", 100, 50.0, 52.0))
print(pnl("BUY", 100, 50.0, 52.0, fee=0.01))
print(pnl("HOLD", 100, 50.0, 52.0))

print("TODO 3")
print(f"{vwap2(100, 10.00, 300, 10.40):.2f}")
print(vwap2(0, 10.00, 0, 10.40))

print("TODO 4")
# You bought 100 @ 10.00 and 300 @ 10.40, then sold all 400 @ 10.60, paying $0.005/share each way.
# Step 1: avg = vwap2(...) of the two buys
# Step 2: result = pnl(...) using avg as the entry, with fee passed as a KEYWORD argument
# Step 3: print f"Avg entry ${avg:.2f} | P&L ${result:,.2f}"
# Step 4: short = pnl(...) with the same numbers but side "SELL", printed as f"If short instead: P&L ${short:,.2f}"
```

Expected output when every TODO is done:

```
TODO 1
18950.0
10,542.50
TODO 2
200.0
-200.0
198.0
None
TODO 3
10.30
None
TODO 4
Avg entry $10.30 | P&L $116.00
If short instead: P&L $-124.00
```

The TODO 3 line will crash with a `TypeError` until `vwap2` returns a number. That's the "printed/returned None" error from the concept section, in the wild.

:::hint
TODO 2: compute `total_fee = 2 * qty * fee` first, then use if/elif/else on `side`, with a `return` in every branch.
:::

:::hint
TODO 3: the guard clause comes first: `if qty1 + qty2 == 0: return None`.
:::

:::hint
TODO 4: `result = pnl("BUY", 400, avg, 10.60, fee=0.005)`. The short gets the same arguments with `"SELL"`.
:::
:::

```bash
git add lessons/lesson03
git commit -m "Lesson 3: functions, return vs print, defaults; pnl and vwap2 lab"
git push
```

## Check yourself

1. What does `f(3)` return if `f` is `def f(x): x * 2`?
2. Why is it better for `pnl` to return a number than to print it?
3. What is `2 + 3 * 4 ** 2`?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. P(no heads) = 1/8, so P(at least one head) = 1 − 1/8 = 7/8 = **0.875**.
2. P(no six on either die) = 5/6 × 5/6 = 25/36, so P(at least one six) = 11/36 = **0.306**.

**Confidence intervals**

1. **1792** (the Buttonwood Agreement).
2. About **384,400 km** on average.
3. The main span is **1,280 m**.
:::

:::reveal Check-yourself answers
1. `None`. There's no `return`, so the result of `x * 2` is thrown away.
2. A returned number can be stored, added, compared and tested; a printed one is only text on the screen. TODO 4 only works because `vwap2` and `pnl` return.
3. `**` first: 4 ** 2 = 16; then `*`: 3 × 16 = 48; then `+`: **50**.
:::
