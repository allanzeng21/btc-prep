# Lesson 4A · Loop patterns, enumerate and zip

**Goal:** learn the five loop patterns that most list code is built from, plus the built-in tools (`sum`, `max`, `enumerate`, `zip`, `join`) that make them short.

This is a **supplement**: it adds practice between Lesson 4 and Lesson 5 so lists feel automatic before dicts arrive. Nothing new about how Python works, just reps on what you already know, with a few handy tools added.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: loop patterns, built-ins, enumerate, zip and adjacent-price checkpoint | 20 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: one-week price report | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/) on default settings.

**Probability (4 min).**

1. You roll a fair die 4 times. What is the probability of at least one six? (Use the complement trick from Lesson 3: 1 minus the chance of *no* sixes.)
2. You roll two fair dice. What is the probability the sum is 10 or more?

**Confidence intervals (2 min).** Give a 90% range for each. Work out both ends, then widen.

1. How long is the Golden Gate Bridge's main span, in meters?
2. In what year was the New York Stock Exchange founded?
3. What is the average distance from the Earth to the Moon, in km?

:::drill

## Concept

### 1. Five loop patterns

Almost every loop over a list is one of five shapes. Learn to spot which one a problem needs, and the code nearly writes itself. Think of them as recipes: once you know "count", you never have to invent counting again.

| Pattern | Question it answers | Starts with | Inside the loop |
|---|---|---|---|
| **Accumulate** | "What's the total?" | `total = 0` | `total = total + x` |
| **Count** | "How many match?" | `count = 0` | `if test: count = count + 1` |
| **Find** | "Where's the first match?" | nothing | `if test: return x` (and `return None` *after* the loop) |
| **Filter** | "Which ones match?" | `out = []` | `if test: out.append(x)` |
| **Build** | "Make a new list from each item" | `out = []` | `out.append(something(x))` |

Here are two of them in the REPL (a `for` loop in the REPL needs an extra Enter to finish):

```pycon
>>> fills = [100, 250, 75]
>>> total = 0
>>> for q in fills:
...     total = total + q
...
>>> total
425
>>> prices = [100, 105, 98, 110]
>>> big = []
>>> for p in prices:
...     if p > 100:
...         big.append(p)
...
>>> big
[105, 110]
```

The single most common bug with these patterns: putting `return` **inside** the loop when it belongs after it. Then the function stops on the first item. Only the **find** pattern returns from inside the loop.

### 2. Built-ins that do a whole pattern for you

Python ships with functions that run the most common patterns in one call:

```pycon
>>> prices = [100, 105, 98, 110]
>>> sum(prices), len(prices)
(413, 4)
>>> min(prices), max(prices)
(98, 110)
>>> sum(prices) / len(prices)
103.25
>>> abs(-3.5)
3.5
>>> round(3.14159, 2)
3.14
>>> "MSFT" in ["AAPL", "MSFT"]
True
```

(When you put commas between values at the `>>>` prompt, Python shows them in parentheses. That's a *tuple*, coming in Lesson 5. For now, read it as "here are both answers".)

- `x in some_list` is `True` if `x` is one of the items. `not in` is the opposite.
- `sum([])` is `0`, but `max([])` **crashes**: there's no biggest item in an empty list. Guard against empty lists first.
- `", ".join(list_of_strings)` glues strings together with `", "` between them. It's a string method: the *glue* goes before the dot. Every item must already be a string.

```pycon
>>> ", ".join(["AAPL", "MSFT"])
'AAPL, MSFT'
```

### 3. `enumerate`: the index and the item together

Sometimes you need *where* an item is, not just what it is. Beginners write `for i in range(len(prices)):` and then `prices[i]` everywhere. `enumerate` hands you both, like a numbered ticket line:

```pycon
>>> for i, sym in enumerate(["AAPL", "MSFT"]):
...     print(i, sym)
...
0 AAPL
1 MSFT
```

The `for i, sym in ...` part unpacks two values per pass, just like `side, qty = ["BUY", "100"]` from Lesson 4.

### 4. `zip`: walk two lists side by side

`zip(a, b)` pairs item 0 of `a` with item 0 of `b`, then item 1 with item 1, and so on, like a zipper joining two rows of teeth. It stops at the **shorter** list.

```pycon
>>> for sym, qty in zip(["AAPL", "MSFT", "NVDA"], [100, -50]):
...     print(sym, qty)
...
AAPL 100
MSFT -50
```

**The trading trick:** `zip(prices, prices[1:])` pairs each price with the *next* one. That's exactly what you need for day-over-day changes:

```python
for yesterday, today in zip(prices, prices[1:]):
    change = today - yesterday
```

### 5. Trace before coding: slices and adjacent prices

Start with a short price series, then predict both slices before running anything:

```python
prices = [80, 88, 84, 90]
print(prices[:-1])
print(prices[1:])
print(list(zip(prices[:-1], prices[1:])))
```

| Iteration | Previous price | Current price |
|---|---:|---:|
| 1 | 80 | 88 |
| 2 | 88 | 84 |
| 3 | 84 | 90 |

`zip(prices)` produces one-item tuples, so `for previous, current in zip(prices):` cannot unpack them into two variables. Supply both slices. `enumerate(prices)` is different: it produces an index and a price, not two prices.

**Micro-checkpoint (before opening the editor).** Predict the output of `list(zip([12, 15, 18][:-1], [12, 15, 18][1:]))`. Then write a loop that returns a list of signed dollar changes for those prices. Use a fresh empty list inside your function and put `return` after the loop.

:::hint
Name the pair `previous, current`. Calculate the difference and append a number each time. Think about what happens if the input has just one price.
:::

:::reveal Check your predicted pairs
`[(12, 15), (15, 18)]`. The signed price differences (current minus previous, in dollars) are `[3, 3]`. With one price there are no pairs and the output is empty.
:::

**Data-first route:** this same adjacent-price operation comes back in [NumPy (Lesson 17)](#/lesson/17) and [pandas (Lesson 19)](#/lesson/19). First complete this lesson, debugging, dictionaries, nested data and modules through Lesson 6. You do not need to finish the advanced systems lessons before starting those libraries.

**Common mistakes today:** `return` inside the loop by accident; `max` or `min` on an empty list; `", ".join([1, 2])` (the items must be strings); forgetting that `zip` quietly drops the extra items of the longer list.

## Worked example

Type this into `lessons/lesson04a/worked.py` and run it with `uv run python lessons/lesson04a/worked.py`.

```python
# Lesson 4A worked example: all five patterns on one list of daily P&L.
pnls = [120.0, -45.5, 80.0, -10.0, 60.0]

total = 0                      # accumulate
wins = 0                       # count
for p in pnls:
    total = total + p
    if p > 0:
        wins = wins + 1

first_loss = None              # find (no function here, so break instead of return)
for i, p in enumerate(pnls):
    if p < 0:
        first_loss = i
        break

losses = []                    # filter
for p in pnls:
    if p < 0:
        losses.append(p)

labels = []                    # build
for i, p in enumerate(pnls):
    labels.append(f"day {i}: {p:+.1f}")

print(f"total {total:.1f}, {wins} winning days of {len(pnls)}")
print(f"first loss on day {first_loss}; losses {losses}")
print(" | ".join(labels))
```

Expected output:

```
total 204.5, 3 winning days of 5
first loss on day 1; losses [-45.5, -10.0]
day 0: +120.0 | day 1: -45.5 | day 2: +80.0 | day 3: -10.0 | day 4: +60.0
```

`:+.1f` prints a sign (`+` or `-`) in front of the number, with 1 decimal place.

## Practice problems

Write each one yourself in the editor, then press **Check**. Before you type, say which of the five patterns it is.

:::problems practice

## Lab

:::lab lessons/lesson04a/lab_daily_report.py
**One-week price report.** You have five closing prices for one stock. Turn them into a short report: daily returns, the best and worst day, how many days were up, and a one-line price tape.

One new formatting code: `:+.2%` shows a fraction like `0.0312` as a signed percentage, `+3.12%`.

Starter code:

```python
# Lesson 4A lab: a one-week price report
dates = ["Mon", "Tue", "Wed", "Thu", "Fri"]
closes = [189.50, 192.30, 190.10, 195.80, 194.20]

# TODO 1 (build): make `returns`, a list with one return per day after Monday:
#   (today - yesterday) / yesterday. Use zip(closes, closes[1:]).
returns = []

print(f"{len(returns)} returns")

# TODO 2 (find the best and worst): use enumerate(returns) to find the INDEX of
#   the biggest and the smallest return. Start both at index 0.
#   returns[0] is Tuesday's return, so the day name is dates[index + 1].
best_i = 0
worst_i = 0

print(f"best day: {dates[best_i + 1]} {returns[best_i]:+.2%}")
print(f"worst day: {dates[worst_i + 1]} {returns[worst_i]:+.2%}")

# TODO 3 (count): how many returns are above 0?
up_days = 0

print(f"up days: {up_days} of {len(returns)}")

# TODO 4 (build + join): make a list of strings like "Mon 189.50", one per day
#   (zip dates with closes), then print them joined by " | ".
#   Then print the week's return (Friday vs Monday) and the low-high range.
```

Before you start, running the file crashes with an `IndexError`, because `returns` is empty. That's expected. Expected output after TODO 1 (the best and worst days are both still Tuesday, since TODO 2 hasn't moved the indexes yet):

```
4 returns
best day: Tue +1.48%
worst day: Tue +1.48%
up days: 0 of 4
```

Expected output when every TODO is done:

```
4 returns
best day: Thu +3.00%
worst day: Wed -1.14%
up days: 2 of 4
Mon 189.50 | Tue 192.30 | Wed 190.10 | Thu 195.80 | Fri 194.20
week: +2.48%, range 189.50-195.80
```

:::hint
TODO 2: inside `for i, r in enumerate(returns):`, compare `r` with `returns[best_i]`. If it's bigger, set `best_i = i`. Do the same for the worst with `<`.
:::

:::hint
Why `dates[best_i + 1]`? There are 5 dates but only 4 returns. The first return (index 0) is Monday→Tuesday, so it belongs to Tuesday, which is `dates[1]`.
:::

:::hint
TODO 4: the last line is `print(f"week: {(closes[-1] - closes[0]) / closes[0]:+.2%}, range {min(closes):.2f}-{max(closes):.2f}")`. Build the `" | "` line yourself.
:::
:::

When it matches, commit:

```bash
git add lessons/lesson04a
git commit -m "Lesson 4A: loop patterns lab"
git push
```

## Check yourself

1. Which pattern is "return the first symbol that starts with N"? Where does `return None` go?
2. What does `zip([1, 2, 3], ["a", "b"])` do with the `3`?
3. Why is `for i, p in enumerate(prices):` better than `for i in range(len(prices)):`?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. No six in one roll: 5/6. No six in four rolls: (5/6)^4 = 0.482. At least one six: 1 − 0.482 = **0.518**.
2. Sums of 10+: (4,6), (5,5), (6,4), (5,6), (6,5), (6,6) → 6 of 36 = **0.167**.

**Confidence intervals**

1. The Golden Gate's main span is **1,280 m**.
2. The NYSE traces back to the Buttonwood Agreement of **1792**.
3. About **384,400 km**.
:::

:::reveal Check-yourself answers
1. **Find.** `return sym` goes inside the loop, under the `if`. `return None` goes after the loop, lined up with `for`, so it only runs once every item has been checked.
2. It's dropped. `zip` stops at the shorter list, so you get only two pairs.
3. You get the index and the item in one step. There's no `prices[i]` to mistype, and no chance of an off-by-one `range`.
:::
