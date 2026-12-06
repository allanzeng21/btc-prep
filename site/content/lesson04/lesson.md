# Lesson 4 · Strings and lists

**Goal:** turn messy text like `"  sell 50 msft @ 410.25 "` into clean, structured data, using string methods and lists.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: methods, slicing, lists, aliasing | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: order-string parser | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/) on default settings. Write down both scores.

**Probability (4 min).**

1. You roll two fair dice. What is the probability the sum is 8?
2. You flip three fair coins. What is the probability of exactly two heads?

**Confidence intervals (2 min).** For each, write a range you are 90% sure contains the true value. Work out both ends from your own reasoning, then widen them: so far you have been overconfident.

1. How many days a year is the US stock market open?
2. How tall is the Eiffel Tower, in meters?
3. In what year did Apple's stock first trade publicly (its IPO)?

Log your results on the Drills page.

:::drill

## Concept

### 1. Methods, properly this time

A **method** is a function that belongs to a type of object. You call it with a dot: `object.method(arguments)`. Think of a TV remote: the TV comes with its own buttons, and `tv.volume_up()` presses one.

```pycon
>>> "aapl".upper()
'AAPL'
>>> "  msft  ".strip()
'msft'
>>> "BUY 100 AAPL".split()
['BUY', '100', 'AAPL']
```

String methods **never change the original string**. Strings are *immutable* (unchangeable). A method hands back a *new* string, so you must store it:

```pycon
>>> s = "  tsla "
>>> s.strip()
'tsla'
>>> s
'  tsla '
>>> s = s.strip()
>>> s
'tsla'
```

Useful string methods for today:

| Method | What it returns | Example |
|---|---|---|
| `.strip()` | the text without spaces at both ends | `" a b ".strip()` → `'a b'` |
| `.upper()` / `.lower()` | the text in upper / lower case | `"Msft".upper()` → `'MSFT'` |
| `.split()` | a **list** of the words, split on any run of spaces | `"BUY  10 X".split()` → `['BUY', '10', 'X']` |
| `.replace(old, new, count)` | the text with `old` swapped for `new`, at most `count` times | `"1.2.3".replace(".", "", 1)` → `'12.3'` |
| `.isdigit()` | `True` if the text is non-empty and every character is 0–9 | `"140".isdigit()` → `True`, `"-5".isdigit()` → `False` |

### 2. Indexing and slicing

A string is a sequence of characters, and a list is a sequence of items. Both are numbered from **0**. A negative index counts from the end.

```pycon
>>> sym = "NVDA"
>>> sym[0]
'N'
>>> sym[-1]
'A'
>>> sym[1:3]
'VD'
```

`seq[a:b]` is a **slice**: it starts at index `a` and stops *before* `b`, like a ruler where you cut at marks a and b. Leave a side out to go to the edge: `sym[:2]` is `'NV'` and `sym[2:]` is `'DA'`. `len(seq)` gives the length.

### 3. Lists: a row of slots you can change

A **list** holds items in order, in square brackets. Unlike strings, lists are **mutable**: you can change them in place.

```pycon
>>> prices = [189.5, 190.0]
>>> prices.append(190.25)
>>> prices
[189.5, 190.0, 190.25]
>>> prices[0] = 189.0
>>> prices
[189.0, 190.0, 190.25]
>>> len(prices)
3
```

`for p in prices:` loops over the items directly, no `range` needed. A list can hold lists: `fills = [[100, 10.0], [300, 12.0]]`, and `fills[1][0]` is `300`.

**Unpacking.** If a list has exactly n items, you can give each one a name in a single line:

```pycon
>>> side, qty, symbol = ["BUY", "100", "AAPL"]
>>> qty
'100'
```

If the counts don't match, Python raises `ValueError`. That's why you check `len(parts)` first.

### 4. Aliasing vs copying (the big trap)

Remember from Lesson 1: `=` sticks a *name* on an object. It never copies. Two names can be stuck on the **same** list:

```pycon
>>> a = [10, 20, 30]
>>> b = a
>>> b[0] = 99
>>> a
[99, 20, 30]
```

`b = a` made an **alias**: a second name for one list. To get an independent list, copy it: `c = a.copy()` or `c = a[:]`. A slice is always a new list.

Two related traps:

- `.append()` changes the list and **returns None**. So `y = x.append(3)` makes `y` equal to `None`. No return value means `None`, the same rule as Lesson 3.
- **The mutable default argument bug.** A default value is created *once*, when `def` runs, not on every call. So `def add_fill(fill, book=[])` shares one list across every call, and it keeps growing. The fix is `book=None`, then `if book is None: book = []` inside the function.

**Comes back later:** list comprehensions (`[p * 2 for p in prices]`) are a shorthand for a loop that builds a list. You'll meet them in Lesson 7.

**Common mistakes today:** forgetting to store a string method's result (`s.strip()` alone does nothing); off-by-one slices (`s[1:3]` has 2 characters, not 3); thinking `b = a` copies a list.

## Worked example

Type this into `lessons/lesson04/worked.py` and run it with `uv run python lessons/lesson04/worked.py`.

```python
# Lesson 4 worked example: split a fill string, then total its notional value.
line = " aapl 100 189.50 "

parts = line.strip().split()          # ['aapl', '100', '189.50']
print(parts)

symbol = parts[0].upper()             # methods return new strings
qty = int(parts[1])                   # text -> int
price = float(parts[2])               # text -> float

notional = qty * price
print(f"{symbol}: {qty} @ {price:,.2f} = ${notional:,.2f}")
```

Expected output:

```
['aapl', '100', '189.50']
AAPL: 100 @ 189.50 = $18,950.00
```

## Practice problems

Write each one yourself in the editor, then press **Check**. Your code is saved on this device as you type.

:::problems practice

## Lab

:::lab lessons/lesson04/lab_parse_orders.py
**Order-string parser.** Traders type orders like `BUY 100 AAPL @ 189.50`. Write `parse_order(line)`, which turns a line into a clean list `[side, qty, symbol, price]`: side and symbol in uppercase, qty an `int` and price a `float`. It returns `None` for a malformed line, meaning any of these:

- not exactly 5 words,
- the side isn't `BUY` or `SELL`,
- the 4th word isn't `@`,
- qty isn't all digits or isn't above 0,
- the price isn't a positive decimal number.

Starter code:

```python
# Lesson 4 lab: parse order strings like "BUY 100 AAPL @ 189.50"


def is_price(text):
    """Return True if text looks like a positive decimal number, e.g. "189.50" or "140"."""
    # TODO 4a: remove at most ONE "." from text, then check the rest is all digits.
    ...


def parse_order(line):
    """Turn "BUY 100 AAPL @ 189.50" into ['BUY', 100, 'AAPL', 189.5].

    Return None if the line is malformed.
    """
    # TODO 1: strip and split the line into parts. If there aren't exactly 5 parts, return None.
    parts = ...

    # TODO 2: unpack the 5 parts into names. Make side and symbol uppercase.
    # Return None if side is not "BUY" or "SELL", or if the 4th part is not "@".

    # TODO 3: quantity must be all digits and greater than 0. Convert it to int.

    # TODO 4b: use is_price to check the price, then convert it to float.

    # TODO 5: return the cleaned order as a list: [side, qty, symbol, price]
    ...


test_lines = [
    "BUY 100 AAPL @ 189.50",
    "sell 50 msft @ 410.25",
    "  BUY 25 nvda @ 140  ",
    "BUY 100 AAPL 189.50",
    "BUY -5 AAPL @ 189.50",
    "HOLD 10 TSLA @ 250",
    "BUY 10 TSLA @ 25O.00",
    "BUY 0 NVDA @ 140",
    "BUY 10 TSLA @ 1.2.3",
]

accepted = 0
for line in test_lines:
    order = parse_order(line)
    print(f"{line.strip()} -> {order}")
    if order is not None:
        accepted = accepted + 1
print(f"accepted {accepted} of {len(test_lines)}")
```

Expected output when every TODO is done:

```
BUY 100 AAPL @ 189.50 -> ['BUY', 100, 'AAPL', 189.5]
sell 50 msft @ 410.25 -> ['SELL', 50, 'MSFT', 410.25]
BUY 25 nvda @ 140 -> ['BUY', 25, 'NVDA', 140.0]
BUY 100 AAPL 189.50 -> None
BUY -5 AAPL @ 189.50 -> None
HOLD 10 TSLA @ 250 -> None
BUY 10 TSLA @ 25O.00 -> None
BUY 0 NVDA @ 140 -> None
BUY 10 TSLA @ 1.2.3 -> None
accepted 3 of 9
```

Work through the TODOs in order and run the file after each one. Lines that should be rejected print `None` from the start, so watch the first three lines turn into lists.

:::hint
TODO 1: `len(parts) != 5` is your guard clause. Return `None` right away, before you unpack.
:::

:::hint
TODO 3: check `qty.isdigit()` **before** calling `int(qty)`. `int("-5")` works, but `"-5".isdigit()` is `False`, and that's exactly what you want here.
:::

:::hint
TODO 4a: `"1.2.3".replace(".", "", 1)` is `"12.3"`, which is not all digits, so `1.2.3` is rejected. `"25O.00"` contains the letter O, not a zero.
:::
:::

When it matches, commit:

```bash
git add lessons/lesson04
git commit -m "Lesson 4: order-string parser lab"
git push
```

## Check yourself

1. What does `"MSFT"[1:3]` give?
2. After `x = [1, 2]` and `y = x.append(3)`, what are `x` and `y`?
3. Why does `def add_fill(fill, book=[])` misbehave on the second call?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. Sums of 8: (2,6), (3,5), (4,4), (5,3), (6,2) → 5 of 36 = **0.139**.
2. Exactly two heads in three flips: C(3,2) = 3 of 8 outcomes = **0.375**.

**Confidence intervals** (did your range contain these?)

1. About **252** trading days a year.
2. The Eiffel Tower is about **330 m** tall, including antennas.
3. Apple's IPO was in **1980** (December 12).
:::

:::reveal Check-yourself answers
1. `'SF'`: index 1 up to, but not including, index 3.
2. `x` is `[1, 2, 3]` and `y` is `None`, because `.append()` changes the list and returns nothing.
3. The default list is created once, when `def` runs, so every call that uses the default appends to the same list. Use `book=None` and create a fresh list inside the function.
:::
