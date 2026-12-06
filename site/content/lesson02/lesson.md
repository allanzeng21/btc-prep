# Lesson 2 · Control flow

**Goal:** make a program decide (`if`) and repeat (`for`, `while`), then use that to simulate thousands of coin flips.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: if/elif/else, truthiness, for, while, break/continue | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: coin-flip streaks | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/), default settings. Record both scores.

**Probability (4 min).**

1. You roll one fair die. What is the probability it shows a 1 or a 6?
2. You roll two fair dice. What is the probability both show an even number?

**Confidence intervals (2 min).** Give a 90% range for each. Reason out each end separately, then widen.

1. How many member countries does the United Nations have?
2. In what year was the S&P 500 index launched in its 500-stock form?
3. How much does a US quarter (25¢ coin) weigh, in grams?

:::drill

## Concept

### 1. Decisions: if / elif / else

```python
pnl = -42.50
if pnl > 0:
    label = "winner"
elif pnl == 0:
    label = "scratch"
else:
    label = "loser"
print(label)
```

Python checks each condition from top to bottom and runs the **first** block whose condition is `True`; the rest are skipped. `elif` means "else if". A **block** is the set of lines indented 4 spaces under a line ending in `:`. The indentation *is* the structure: get it wrong and Python either complains or runs the wrong lines.

Comparisons give a `bool`: `==` (equal; one `=` alone assigns), `!=` (not equal), `<`, `<=`, `>`, `>=`. Combine them with `and`, `or` and `not`:

```pycon
>>> pnl = -150
>>> pnl > 100 or pnl < -100
True
```

### 2. Truthiness

`if` accepts any value, not just `True`/`False`. Python treats **zero and empty things as false** and everything else as true:

```pycon
>>> bool(0), bool(0.0), bool("")
(False, False, False)
>>> bool(-1), bool(" "), bool("0")
(True, True, True)
```

`"0"` is a non-empty string, so it's true. So `if symbol:` means "if symbol isn't empty".

### 3. for loops with range

`for` repeats a block once for each value in a sequence. `range` makes a sequence of whole numbers:

| Call | Values |
|---|---|
| `range(5)` | 0, 1, 2, 3, 4 (stops **before** 5) |
| `range(2, 6)` | 2, 3, 4, 5 |
| `range(100, 501, 100)` | 100, 200, 300, 400, 500 (step of 100) |
| `range(5, 0, -2)` | 5, 3, 1 (counting down) |

```python
total = 0
for size in range(100, 501, 100):
    total += size
print(total)        # 1500
```

`total += size` is shorthand for `total = total + size`. It works for strings too: `line += "H"` adds a letter to the end.

### 4. while loops, break and continue

`while condition:` repeats as long as the condition is true. Use it when you don't know in advance how many times to loop. Something inside the loop must eventually make the condition false, or the loop never ends (an **infinite loop**: the site stops it after 5 seconds; in the terminal press Ctrl+C).

- `break` leaves the loop immediately.
- `continue` skips the rest of this pass and starts the next one.

```python
for n in range(1, 8):
    if n == 3:
        continue     # skip 3
    if n == 6:
        break        # stop at 6
    print(n)         # prints 1, 2, 4, 5
```

### 5. Random numbers (for simulations)

Python ships with **modules**, toolboxes of extra functions. `import random` loads one; then `random.randint(1, 6)` gives a whole number from 1 to 6, *including* both ends. `random.seed(7)` fixes the starting point, so the "random" numbers come out the same every run. That makes results checkable: with the same seed, you and the answer key see the same flips.

**Common mistakes today:** `=` instead of `==` in a condition; a missing `:` at the end of `if`/`for`/`while`; forgetting that `range(5)` stops at 4; a `while` loop whose variable never changes.

## Worked example

Type this into `lessons/lesson02/ex3_while.py` and run `uv run python lessons/lesson02/ex3_while.py`.

```python
# Lesson 2 worked example: while loops with and without break
import random

random.seed(7)

rolls = 0
while True:                     # loop forever ...
    roll = random.randint(1, 6)
    rolls += 1
    print("rolled", roll)
    if roll == 6:
        break                   # ... until we roll a 6

print(f"Took {rolls} rolls to get a 6")

balance = 1000.0
years = 0
while balance < 2000:           # stops once the money has doubled
    balance = balance * 1.07
    years += 1
print(f"At 7% a year, money doubles in {years} years")
```

Expected output:

```
rolled 3
rolled 2
rolled 4
rolled 6
Took 4 rolls to get a 6
At 7% a year, money doubles in 11 years
```

## Practice problems

Each problem is a short program. Press **Check** to compare your output with the expected output.

:::problems practice

## Lab

:::lab lessons/lesson02/streaks.py
**Coin-flip streaks.** Traders constantly underestimate how long random streaks get. Simulate coin flips with `random.randint(0, 1)` (1 means heads) and measure the streaks.

Starter code:

```python
# Lesson 2 lab: coin-flip streaks
# Run from the repo root:  uv run python lessons/lesson02/streaks.py
import random

# ---------- TODO 1: ten flips as a string ----------
random.seed(99)
line = ""
for i in range(10):
    flip = random.randint(0, 1)
    # TODO 1: if flip is 1, add "H" to line; otherwise add "T"

print(line)

# ---------- TODOs 2-4: 1,000 flips ----------
random.seed(2912)
heads = 0
current = 0        # length of the streak we're in right now
longest = 0        # longest streak seen so far
longest_side = ""  # "H" or "T"
prev = -1          # previous flip; -1 means "no flip yet"
for i in range(1000):
    flip = random.randint(0, 1)
    # TODO 2: if it's heads, add 1 to heads

    # TODO 3: update current
    #   if flip is the same as prev, the streak grows by 1
    #   otherwise a new streak starts, so current becomes 1

    # TODO 4: if current beats longest, update longest and longest_side

    prev = flip
print(f"Heads: {heads}  Tails: {1000 - heads}")
print(f"Longest streak: {longest} ({longest_side})")

# ---------- TODO 5: flips until 5 heads in a row ----------
random.seed(3)
flips = 0
run = 0            # current run of heads
# TODO 5: write a while loop that keeps flipping while run < 5
#   each pass: flip, add 1 to flips, then either grow run or reset it to 0

print(f"Flips until 5 heads in a row: {flips}")
```

Expected output after TODO 1 (the other lines show zeros until you finish them):

```
HHTTTTTTHH
```

Expected output when every TODO is done:

```
HHTTTTTTHH
Heads: 495  Tails: 505
Longest streak: 11 (H)
Flips until 5 heads in a row: 28
```

Think about the 11: in 1,000 fair flips, a run of 11 heads happened by pure chance. Remember that next time a strategy "wins 8 days in a row".

:::hint
TODO 1 is an `if`/`else` with `line += "H"` in one branch and `line += "T"` in the other. Keep both indented under the `for`.
:::

:::hint
TODO 3: `if flip == prev:` then `current += 1`, `else:` then `current = 1`. Do this **before** `prev = flip` at the bottom of the loop.
:::

:::hint
TODO 5: `while run < 5:` then, inside, flip, add 1 to `flips`, and use `if flip == 1:` to grow `run`, `else:` to reset it to 0.
:::
:::

Commit when it matches:

```bash
git add lessons/lesson02
git commit -m "Lesson 2: control flow, coin-flip streak lab"
git push
```

## Check yourself

1. Which numbers does `range(2, 10, 3)` produce?
2. Is `"0"` truthy or falsy? Why?
3. What's the difference between `break` and `continue`?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. Two good faces out of six → 2/6 = **0.333**.
2. Each die is even with probability 3/6, and the dice are independent: 3/6 × 3/6 = 9/36 = **0.25**.

**Confidence intervals**

1. **193** member states.
2. **1957** (it existed earlier as a smaller index).
3. A quarter weighs **5.67 g**.
:::

:::reveal Check-yourself answers
1. 2, 5 and 8. It starts at 2, steps by 3, and stops before 10.
2. Truthy. It's a non-empty string; only the empty string `""` is falsy.
3. `break` leaves the loop completely. `continue` skips the rest of the current pass and goes on to the next one.
:::
