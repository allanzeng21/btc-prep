# Lesson 5 · Dicts, sets, tuples

**Goal:** pick the right container for the job: a dict to look things up by name, a set to ask "have I seen this?", and a tuple for a fixed record. Then build a position ledger.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (new: counting with C(n, k)) | 10 |
| Concept: dicts, tuples, sets, Counter and dictionary checkpoint | 20 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: position ledger | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/). Record both scores.

**Probability (4 min).** *New method:* "exactly k successes in n tries" needs the number of ways to choose which k tries succeed, written C(n, k) ("n choose k") = n! / (k! (n − k)!). For example, C(4, 2) = (4 × 3) / (2 × 1) = 6. With fair coins, every sequence of n flips has probability 1/2ⁿ, so P(exactly k heads) = C(n, k) / 2ⁿ.

1. You flip four fair coins. What is the probability of exactly two heads?
2. You roll two dice. What is the probability the sum is 10 or more?

**Confidence intervals (2 min).** 90% ranges, wider than feels comfortable.

1. In what year did euro coins and banknotes enter circulation?
2. How long is a marathon, in kilometers?
3. How many bones are in an adult human body?

:::drill

## Concept

### 1. Dicts: look things up by key

A **dict** (dictionary) maps **keys** to **values**, like a phone book maps names to numbers. Curly braces, with `key: value` pairs:

```pycon
>>> positions = {"AAPL": 100, "MSFT": -50}
>>> positions["AAPL"]
100
>>> positions["TSLA"] = 20          # add or overwrite a key
>>> "MSFT" in positions             # is this KEY present?
True
>>> positions.get("NVDA", 0)        # value, or a default if the key is missing
0
>>> positions["NVDA"]
KeyError: 'NVDA'
```

- `d[key]` crashes with `KeyError` if the key is missing. `d.get(key, default)` doesn't.
- `del d[key]` removes a key.
- Loop over keys with `for k in d:`, or over pairs with `for k, v in d.items():`. Dicts remember insertion order.
- `len(d)` is the number of keys.

**The pattern you'll use most:** counting or adding up by key:

```python
counts = {}
for symbol in ["AAPL", "MSFT", "AAPL"]:
    counts[symbol] = counts.get(symbol, 0) + 1
# counts is {'AAPL': 2, 'MSFT': 1}
```

A dict's value can be anything, including a list or another dict. That's a **nested structure**: `ledger = {"cash": 1000.0, "positions": {"AAPL": 10}}`, and `ledger["positions"]["AAPL"]` is `10`.

### 1a. Dictionary assignment, filtering and matching by symbol

A list stores values by numeric position; a dict stores them by key. The expression `out[symbol] = value` means "create or update this key". It does **not** fetch a value and it is not the same as `.append()`.

```python
out = {}
symbol = "XYZ"
out[symbol] = 2
out[symbol] = 5
print(out)
```

Output: `{'XYZ': 5}`. The second assignment overwrites the first; it does not create a second entry.

Compare three ways to iterate over `positions = {"XYZ": 5, "ABC": -2}`:

| Expression | First item yielded |
|---|---|
| `for symbol in positions` | `"XYZ"` |
| `enumerate(positions)` | `(0, "XYZ")` |
| `positions.items()` | `("XYZ", 5)` |

Here's a small filtering example: keep only positive positions, preserving the numeric quantities.

```python
positions = {"XYZ": 5, "ABC": -2, "DEF": 0}
longs = {}
for symbol, quantity in positions.items():
    if quantity > 0:
        longs[symbol] = quantity
print(longs)
```

Output: `{'XYZ': 5}`. A dictionary has no `.append()` method; formatting a key/value pair as a string also loses its numeric value.

**Micro-checkpoint:** write a function `above_threshold(marks, level)` that returns a dictionary containing only symbols with marks strictly above the level. Try `{"X": 12, "Y": 9, "Z": 10}` and level `10`; then try an empty dictionary. Next write `total_value(positions, marks)` to sum quantity × price for every symbol. Assume every position has a matching mark. For positions `{"X": 3, "Y": 2}` and marks `{"X": 10, "Y": 20}`, expect `70`.

:::hint
For the first function, build an empty dict, iterate over the input's `.items()`, and assign a value under its symbol only when the condition holds.
:::

:::hint
For the second, start a numeric total at zero. The symbol from one dict is also a key in the other dict, regardless of their insertion order. Accumulate the product, then return after the loop.
:::

:::reveal Check expected results
The first function returns `{'X': 12}` and `{}` for the empty case. The second returns `70` because 3 × 10 + 2 × 20 = 70. If you needed a hint, repeat with different input values before moving on.
:::

### 2. Tuples: fixed records

A **tuple** is like a list in parentheses, but **immutable**: once made, it can't change. Use it for a fixed record such as a fill:

```pycon
>>> fill = ("BUY", 100, "AAPL", 189.50)
>>> side, qty, symbol, price = fill     # unpacking, as with lists
>>> fill[1]
100
>>> fill[1] = 200
TypeError: 'tuple' object does not support item assignment
```

A function can return several values as a tuple: `return low, high` gives back `(low, high)`.

### 3. Sets: unique items, fast membership

A **set** holds unique items with no order. It answers "is this in here?" very fast, and does set math:

```pycon
>>> today = {"AAPL", "MSFT", "NVDA"}
>>> yesterday = {"AAPL", "TSLA"}
>>> today - yesterday           # in today but not yesterday
{'MSFT', 'NVDA'}
>>> today & yesterday           # in both
{'AAPL'}
>>> today | yesterday           # in either
{'AAPL', 'MSFT', 'NVDA', 'TSLA'}
>>> set(["X", "X", "Y"])        # duplicates disappear
{'X', 'Y'}
```

`{}` is an empty **dict**; an empty set is `set()`. Sets print in an unpredictable order, so when order matters, use `sorted(s)`, which returns a new **sorted list** of any collection's items. (`sorted` works on lists, sets and dict keys too.)

**Why are dicts and sets fast? Hashing, in one paragraph.** Python turns each key into a number called its **hash**, and uses that number to jump straight to the key's slot, like a coat check that gives you ticket 417 so the attendant goes straight to hook 417 instead of searching every coat. That's why `key in d` takes about the same time with 10 keys or 10 million. Only immutable values can be hashed: strings, numbers and tuples can be keys; lists can't.

### 4. Counter and defaultdict (shortcuts)

`from collections import Counter, defaultdict` gives two ready-made versions of the counting pattern:

```pycon
>>> from collections import Counter
>>> c = Counter(["AAPL", "MSFT", "AAPL"])
>>> c["AAPL"], c["NVDA"]
(2, 0)
>>> c.most_common(1)
[('AAPL', 2)]
```

`defaultdict(list)` is a dict that creates an empty list the first time you touch a missing key, so `groups[k].append(x)` works with no `.get`. Learn the plain-dict pattern first; these are conveniences.

**Common mistakes today:** `d[key]` on a missing key (use `in` or `.get`); `{}` when you meant an empty set; expecting a set to keep order; trying to use a list as a dict key.

## Worked example

Type this into `lessons/lesson05/worked.py` and run it.

```python
# Lesson 5 worked example: count trades per symbol, then compare two days.
today = ["AAPL", "MSFT", "AAPL", "NVDA", "AAPL"]
yesterday = ["AAPL", "TSLA"]

counts = {}
for symbol in today:
    counts[symbol] = counts.get(symbol, 0) + 1
print(counts)

for symbol, n in counts.items():
    print(f"{symbol}: {n} trade(s)")

new = set(today) - set(yesterday)
print("new today:", sorted(new))
```

Expected output:

```
{'AAPL': 3, 'MSFT': 1, 'NVDA': 1}
AAPL: 3 trade(s)
MSFT: 1 trade(s)
NVDA: 1 trade(s)
new today: ['MSFT', 'NVDA']
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson05/ledger.py
**Position ledger.** A trading desk keeps a ledger: cash, plus a dict of `{symbol: net_qty}` (positive = long, negative = short). Process a day's fills and print an end-of-day report marked to closing prices.

Rules for a fill `(side, qty, symbol, price)`:

- `BUY` adds `qty` to the position and **spends** `qty * price` cash.
- `SELL` subtracts `qty` (you may go short) and **receives** `qty * price` cash.
- If a position becomes exactly 0, delete the symbol from the dict.

Starter code:

```python
# Lesson 5 lab: a position ledger with cash
fills = [
    ("BUY", 100, "AAPL", 189.50),
    ("BUY", 50, "MSFT", 410.00),
    ("SELL", 40, "AAPL", 191.00),
    ("SELL", 30, "TSLA", 250.00),
    ("SELL", 50, "MSFT", 412.50),
    ("BUY", 10, "TSLA", 245.00),
]
marks = {"AAPL": 192.00, "MSFT": 415.00, "TSLA": 240.00}   # closing prices

# TODO 1: make ledger, a dict with "cash" = 100000.0 and "positions" = an empty dict
ledger = ...
print(ledger)


def apply_fill(ledger, fill):
    """Update ledger in place for one fill. Returns nothing."""
    # TODO 2: unpack fill; set signed = qty for BUY and -qty for SELL
    # TODO 3: add signed to the symbol's position (use .get with a default of 0)
    #         and change cash by -signed * price
    # TODO 4: if the position is now 0, delete the symbol
    ...


for fill in fills:
    apply_fill(ledger, fill)
print(ledger["positions"])
print(f"cash: {ledger['cash']:,.2f}")

# TODO 5: equity = cash + the market value of every position (qty * mark).
# Loop over sorted(ledger["positions"]) and print one line per symbol with:
#   print(f"{symbol:<5} {qty:>5} @ {marks[symbol]:>7.2f} = {value:>10,.2f}")
# then print(f"equity: {total:,.2f}")
```

The format specs in TODO 5 line up columns: `<5` pads to 5 characters, aligned left, and `>10` pads to 10, aligned right.

Expected output after TODO 1:

```
{'cash': 100000.0, 'positions': {}}
```

Expected output when every TODO is done:

```
{'cash': 100000.0, 'positions': {}}
{'AAPL': 60, 'TSLA': -20}
cash: 93,865.00
AAPL     60 @  192.00 =  11,520.00
TSLA    -20 @  240.00 =  -4,800.00
equity: 100,585.00
```

MSFT disappears because you bought 50 and sold 50. A short position has negative value, which is why TSLA subtracts from equity.

:::hint
TODO 3: `positions = ledger["positions"]` gives a short name for the inner dict. Changing `positions` changes the ledger too, because it's an alias (Lesson 4).
:::

:::hint
TODO 3, cash: `ledger["cash"] = ledger["cash"] - signed * price`. For a SELL, `signed` is negative, so the cash goes **up**.
:::

:::hint
TODO 5: start `total = ledger["cash"]`, then for each symbol compute `value = qty * marks[symbol]`, add it to `total`, and print.
:::
:::

```bash
git add lessons/lesson05
git commit -m "Lesson 5: dicts, sets, tuples; position ledger lab"
git push
```

## Check yourself

1. What's the difference between `d["X"]` and `d.get("X")` when `"X"` is missing?
2. Why can a tuple be a dict key but a list can't?
3. What is `{"A", "B"} - {"B", "C"}`?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. C(4, 2) = 6 sequences with exactly two heads, out of 2⁴ = 16 → 6/16 = **0.375**.
2. Sums of 10 or more: (4,6), (5,5), (6,4), (5,6), (6,5), (6,6) → 6/36 = **0.167**.

**Confidence intervals**

1. **2002** (January 1).
2. **42.195 km**.
3. **206** bones.
:::

:::reveal Check-yourself answers
1. `d["X"]` raises `KeyError`; `d.get("X")` returns `None` (or the default you pass).
2. Keys must be hashable, and only immutable values are. A list can change after it's stored, which would break its slot in the table.
3. `{'A'}`: the items in the first set that aren't in the second.
:::
