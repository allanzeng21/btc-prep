# Lesson 1 · Setup, how Python runs, types

**Goal:** run Python three ways, know what a name and a type are, and print money correctly to the cent.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (first time: read the method notes) | 10 |
| Concept: where code runs, names, types, division, floats | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: fill-price calculator | 18 |

## Drill

Every lesson opens with the same 10-minute drill. Trading games reward fast arithmetic, quick probability and honest estimates, and those only improve with daily repetition.

**Mental math (4 min).** Open [Zetamac](https://arithmetic.zetamac.com/), keep the default settings, and play two 2-minute rounds. Write down both scores. Don't skip a question; type an answer even when you're unsure.

**Probability (4 min).** *Method:* when every outcome is equally likely, probability = (number of outcomes you want) ÷ (total number of outcomes). Two dice have 6 × 6 = 36 equally likely outcomes, so you can count.

1. You flip two fair coins. What is the probability that both land heads?
2. You roll two fair dice. What is the probability the sum is 7?

**Confidence intervals (2 min).** *Method:* a 90% confidence interval is a range, low to high, that you believe has a 90% chance of containing the true answer. Reason out each end separately ("it's surely more than…", "it's surely less than…"). If you're calibrated, about 9 in 10 of your ranges will contain the truth. Most beginners make ranges far too narrow.

1. How many people live in the United States?
2. How tall is Mount Everest, in meters?
3. How far is San Francisco from New York City in a straight line, in miles?

Write your ranges down before you check the answer key, then log your session on the Drills page.

:::drill

## Concept

### 1. Three places you type things

| Where | Prompt you see | What goes there |
|---|---|---|
| **Terminal** (VS Code: Terminal → New Terminal) | `%` | commands like `uv run python file.py`, `git push` |
| **REPL** (Python's own prompt, started by typing `uv run python` in the terminal) | `>>>` | one line of Python at a time; it prints each result immediately |
| **Editor** (a `.py` file open in VS Code) | none | a whole program, saved with Cmd+S, then run from the terminal |

A **script** is a saved `.py` file that runs top to bottom. The **REPL** (Read–Eval–Print Loop) is a scratchpad for trying one idea. Notebooks (Jupyter) mix the two; they come back in the data lessons. Type `exit()` to leave the REPL and get back to `%`.

### 2. Names are labels stuck on objects

```pycon
>>> price = 189.5
>>> old_price = price
>>> price = 190.25
>>> old_price
189.5
```

`=` doesn't copy and doesn't mean "equals". It means **stick the name on the left onto the value on the right**. `old_price = price` sticks a second label on the object `189.5`. Then `price = 190.25` moves only the `price` label to a new object, so `old_price` still shows `189.5`.

### 3. Four basic types

Every value has a **type**, which decides what you can do with it. `type(x)` tells you.

| Type | Examples | Use |
|---|---|---|
| `int` | `100`, `-5` | whole numbers: share counts |
| `float` | `189.5`, `0.25` | numbers with a decimal point |
| `str` | `"AAPL"`, `'buy'` | text, in quotes |
| `bool` | `True`, `False` | yes/no |

```pycon
>>> type(100)
<class 'int'>
>>> type("100")
<class 'str'>
```

`"100"` in quotes is text, not a number. `int("100")` and `float("189.5")` convert text to numbers.

### 4. Three kinds of division

```pycon
>>> 7 / 2
3.5
>>> 7 // 2
3
>>> 7 % 2
1
```

`/` always gives a float. `//` is **floor division**: divide, then round *down*. `%` is the **remainder** (called "mod"). With 1,250 shares and 100-share lots, `1250 // 100` is 12 full lots and `1250 % 100` is 50 shares left over. Careful with negatives: `-7 // 2` is `-4`, because rounding down goes away from zero.

### 5. f-strings print numbers nicely

Put `f` before the quotes and any `{name}` inside is filled in. After a colon you can add a **format spec**:

```pycon
>>> cost = 47384.25
>>> print(f"Cost: ${cost:,.2f}")
Cost: $47,384.25
```

`,` adds thousands commas, and `.2f` shows exactly 2 decimal places (rounding as needed). `:.1%` shows a fraction as a percent: `f"{0.0425:.1%}"` gives `4.2%`.

### 6. Why 0.1 + 0.2 isn't 0.3

```pycon
>>> 0.1 + 0.2
0.30000000000000004
```

Floats are stored in binary, and most decimals (like 0.1) can't be stored exactly, just as 1/3 can't be written exactly in decimal. The error is tiny but real, and money code must not drift by a cent. The fix is Python's `Decimal` type, **built from strings**:

```pycon
>>> from decimal import Decimal
>>> Decimal("0.1") + Decimal("0.2")
Decimal('0.3')
>>> Decimal(0.1)
Decimal('0.1000000000000000055511151231257827021181583404541015625')
```

`from decimal import Decimal` loads the `Decimal` type from Python's standard library; put it at the top of a file. Notice the trap in the last line: `Decimal(0.1)` copies the float's error. Always write `Decimal("0.1")`.

**Common mistakes today:** typing Python at the `%` prompt (start the REPL first, or put it in a file); forgetting to save before running; `Decimal(0.1)` instead of `Decimal("0.1")`; a `$` inside the braces instead of before them.

## Worked example

Create `lessons/lesson01/ex1_names.py`, type this in (don't paste), save, and run `uv run python lessons/lesson01/ex1_names.py`.

```python
# Example 1: names are labels stuck on objects
price = 189.5
shares = 100
symbol = "AAPL"
is_buy = True

print(type(price), type(shares), type(symbol), type(is_buy))

old_price = price      # a second label on 189.5
price = 190.25         # move the price label only
print(old_price, price)

print(shares * price)
print(7 / 2, type(7 / 2))
```

Expected output:

```
<class 'float'> <class 'int'> <class 'str'> <class 'bool'>
189.5 190.25
19025.0
3.5 <class 'float'>
```

## Practice problems

Write each answer in the editor and press **Check**. **Run** shows what your code prints. Your code is saved on this device as you type.

:::problems practice

## Lab

:::lab lessons/lesson01/fill_price.py
**Fill-price calculator.** You bought `shares` shares at `price` dollars each and paid `fee_per_share` dollars per share in fees. Print the cost, the fee, the total and the average price per share (total ÷ shares), all to the cent. Use `Decimal` so no cent goes missing.

Starter code:

```python
from decimal import Decimal

shares = 250
price = "189.537"
fee_per_share = "0.005"

# TODO 1: convert price and fee_per_share to Decimal (one line each, reusing each name)

# TODO 2: compute cost, fee, total and avg
#   cost  = shares times price
#   fee   = shares times fee_per_share
#   total = cost plus fee
#   avg   = total divided by shares

# TODO 3: print the five lines in the exact format below
```

After TODO 2, add a temporary `print(cost)`; you should see `47384.250`. Delete it, then do TODO 3.

Expected output, Case A (the values above):

```
Shares: 250
Cost:   $47,384.25
Fee:    $1.25
Total:  $47,385.50
Avg px: $189.54
```

Then change the three values at the top and check two more cases.

Case B: `shares = 3`, `price = "10.10"`, `fee_per_share = "0.0035"`

```
Shares: 3
Cost:   $30.30
Fee:    $0.01
Total:  $30.31
Avg px: $10.10
```

Case C: `shares = 1000`, `price = "0.1"`, `fee_per_share = "0.2"`

```
Shares: 1000
Cost:   $100.00
Fee:    $200.00
Total:  $300.00
Avg px: $0.30
```

Set the values back to Case A when you're done.

:::hint
TODO 1 looks like `price = Decimal(price)`. The right side builds a new Decimal from the string; the left side moves the name `price` onto it.
:::

:::hint
TODO 3: each label plus its spaces is 8 characters wide, so the `$` signs line up. `Cost:` is followed by 3 spaces, `Fee:` by 4, `Total:` by 2 and `Avg px:` by 1. Shares is a whole number: just `{shares}`.
:::

:::hint
Don't round anything before adding. Keep the exact Decimals, and let `:,.2f` round only when printing.
:::
:::

Commit when all three cases match:

```bash
git add lessons/lesson01
git commit -m "Lesson 1: setup, types, Decimal, fill-price calculator"
git push
```

## Check yourself

1. What are `17 // 5` and `17 % 5`?
2. What does `type(3 / 1)` print?
3. After `x = 5`, then `y = x`, then `x = x + 1`, what is `y`?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. Outcomes HH, HT, TH, TT; one is HH → 1/4 = **0.25**.
2. Sums of 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) → 6/36 = **0.167**.

**Confidence intervals** (did your range contain these?)

1. About **340 million** people (US Census estimate, mid-2020s).
2. Mount Everest is **8,849 m**.
3. About **2,570 miles** in a straight line.
:::

:::reveal Check-yourself answers
1. `3` and `2`, because 17 = 3 × 5 + 2.
2. `<class 'float'>`. `/` always gives a float, even when the division is exact.
3. `5`. `y = x` stuck `y` on the object 5; `x = x + 1` moved only `x` to the new object 6.
:::
