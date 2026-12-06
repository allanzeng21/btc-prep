# Lesson 6 · Files, errors, modules

**Goal:** read real data from files, survive bad rows without crashing, fail loudly when something is truly wrong, and save results as JSON.

**Reminder:** competition applications close **Dec 6**. Apply before you start this lesson if you haven't.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: with open, csv, try/except/raise, json, `__main__` | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: end-of-day positions from a messy CSV | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/). Record both scores.

**Probability (4 min).**

1. You draw one card from a standard 52-card deck. What is the probability it is a heart or a king?
2. You flip a fair coin 5 times. What is the probability of exactly 3 heads?

**Confidence intervals (2 min).** 90% ranges.

1. How many US dollar bills does it take to weigh one kilogram?
2. In what year did the Dow Jones Industrial Average first close above 10,000?
3. What is the speed of sound in air at sea level, in meters per second?

:::drill

## Concept

### 1. Reading and writing files with `with open`

```python
with open("fills.csv") as f:
    for line in f:
        print(line.strip())
```

`open(path)` opens a file for reading; `open(path, "w")` opens it for writing and **erases** what was there. `with ... as f:` closes the file automatically when the block ends, even if an error happens. That's why you always use `with`. Looping over `f` gives one line at a time, each ending in `"\n"` (a newline), so `.strip()` it. `f.read()` gives the whole file as one string.

Paths are relative to where you **ran** the command (the repo root, for you). To find a file next to your script no matter where you run it from, use `pathlib`:

```python
from pathlib import Path
HERE = Path(__file__).parent          # the folder this .py file lives in
data = HERE / "fills.csv"             # / joins path pieces
```

### 2. The csv module

CSV = comma-separated values. Don't split on commas yourself (quoted fields can contain commas). Use the `csv` module:

```python
import csv
with open("fills.csv", newline="") as f:
    reader = csv.reader(f)
    header = next(reader)        # next() takes the first row: the column names
    for row in reader:
        print(row)               # a list of strings, e.g. ['09:30:01', 'BUY', '100', 'AAPL', '189.50']
```

`csv.DictReader(f)` instead gives each row as a dict keyed by the header: `row["price"]`. Every value is a **string**; convert with `int()` / `float()`.

### 3. Errors: try / except, and raising your own

When something goes wrong, Python **raises an exception** (`ValueError`, `KeyError`, `FileNotFoundError`, …). Uncaught, it stops the program. `try`/`except` catches it:

```python
def safe_float(text):
    try:
        return float(text)
    except ValueError:
        return None

safe_float("189.5")   # 189.5
safe_float("abc")     # None
```

Catch only the error you expect (`except ValueError:`), never a bare `except:`. A bare except hides real bugs, like a typo in a variable name.

You can raise errors yourself with a clear message, so bad input fails **loudly** at the point where it's detected:

```python
def check_qty(qty):
    if qty <= 0:
        raise ValueError(f"qty must be positive, got {qty}")
    return qty
```

`except ValueError as err:` gives you the error object; `print(err)` shows its message. The rule of thumb: **skip and log** bad rows in data you expect to be messy; **raise** when the program can't sensibly continue (a missing config setting).

### 4. JSON, and the `__main__` guard

JSON is the standard text format for nested data; it looks almost exactly like Python dicts and lists.

```python
import json
with open("positions.json", "w") as f:
    json.dump({"AAPL": 60, "NVDA": 25}, f, indent=2)
with open("positions.json") as f:
    data = json.load(f)      # back to a dict
```

`import csv` and `import json` load **modules**: files of Python code. Your own `.py` file is a module too, and another file can `import` it. When a file is imported, all its top-level code runs, which you usually don't want. So scripts put their "do the work" code in a `main()` function and end with:

```python
if __name__ == "__main__":
    main()
```

`__name__` is `"__main__"` only when the file is run directly (`uv run python file.py`), not when it's imported.

**Common mistakes today:** opening with `"w"` when you meant to read (the file is erased); forgetting values from CSV are strings; a bare `except:`; a path that works from one folder but not another.

## Worked example

Type this into `lessons/lesson06/worked.py`. It writes a small file, reads it back and survives a bad line.

```python
# Lesson 6 worked example: write a file, read it back, skip bad lines.
from pathlib import Path

path = Path(__file__).parent / "prices.txt"

with open(path, "w") as f:
    f.write("189.50\n190.25\noops\n191.00\n")

total = 0.0
count = 0
with open(path) as f:
    for line in f:
        try:
            total += float(line)
            count += 1
        except ValueError:
            print(f"skipping {line.strip()!r}")

print(f"average of {count} prices: {total / count:.2f}")
```

`{x!r}` inside an f-string shows the value the way Python would type it, with quotes around strings, so stray spaces are visible.

Expected output:

```
skipping 'oops'
average of 3 prices: 190.25
```

## Practice problems

These problems read small files that the site creates for you (listed under each problem).

:::problems practice

## Lab

:::lab lessons/lesson06/eod_positions.py
**End-of-day positions from a messy CSV.** First, create `lessons/lesson06/fills.csv` with exactly this content:

```
time,side,qty,symbol,price
09:30:01,BUY,100,AAPL,189.50
09:30:05,SELL,50,MSFT,410.25
09:31:10,BUY,abc,NVDA,140.00
09:32:00,BUY,25,NVDA,140.10
09:33:15,HOLD,10,TSLA,250.00
09:34:40,SELL,40,AAPL,190.00
09:35:00,BUY,10,TSLA
09:36:30,SELL,25,NVDA,-1
09:37:45,BUY,30,MSFT,409.90
```

Then write `eod_positions.py`. It loads the fills, skips and logs every bad row (with its line number in the file and the reason), nets the good fills into positions, and writes them to `positions.json` next to the script.

Starter code:

```python
"""Lesson 6 lab: load fills from CSV, skip bad rows, write positions to JSON."""
import csv
import json
from pathlib import Path

HERE = Path(__file__).parent


def parse_row(row):
    """Turn a CSV row (a list of 5 strings) into (side, qty, symbol, price).

    Raise ValueError with a short reason if the row is bad.
    """
    # TODO 1: if len(row) != 5: raise ValueError(f"expected 5 fields, got {len(row)}")
    # TODO 2: unpack; side must be BUY or SELL  -> else raise ValueError(f"bad side {side!r}")
    #         qty must be all digits and > 0     -> else raise ValueError(f"bad qty {qty!r}")
    #         price = float(price); must be > 0  -> else raise ValueError(f"bad price {price}")
    # TODO 3: return (side, int(qty), symbol, price)
    ...


def load_fills(path):
    """Return (fills, skipped): the good fills, and how many rows were skipped."""
    fills = []
    skipped = 0
    with open(path, newline="") as f:
        reader = csv.reader(f)
        next(reader)          # skip the header row
        line_no = 1           # the header was line 1
        for row in reader:
            line_no += 1
            # TODO 4: try parse_row(row) and append the result to fills;
            #         on ValueError, add 1 to skipped and print f"skipped line {line_no}: {err}"
            ...
    return fills, skipped


def net_positions(fills):
    """Return {symbol: net_qty} (BUY adds, SELL subtracts)."""
    # TODO 5: the same .get pattern as Lesson 5
    ...


def main():
    fills, skipped = load_fills(HERE / "fills.csv")
    print(f"loaded {len(fills)} fills, skipped {skipped}")
    positions = net_positions(fills)
    out = HERE / "positions.json"
    with open(out, "w") as f:
        json.dump(positions, f, indent=2, sort_keys=True)
    print(f"wrote {out.name}: {positions}")


if __name__ == "__main__":
    main()
```

Expected output:

```
skipped line 4: bad qty 'abc'
skipped line 6: bad side 'HOLD'
skipped line 8: expected 5 fields, got 4
skipped line 9: bad price -1.0
loaded 5 fills, skipped 4
wrote positions.json: {'AAPL': 60, 'MSFT': -20, 'NVDA': 25}
```

And `lessons/lesson06/positions.json` contains:

```
{
  "AAPL": 60,
  "MSFT": -20,
  "NVDA": 25
}
```

Notice that `float("abc")` would also raise `ValueError` by itself. The `try` in TODO 4 catches both your errors and Python's.

:::hint
TODO 4 has the shape: `try:` then `fills.append(parse_row(row))`, then `except ValueError as err:` with two lines under it.
:::

:::hint
The order of checks in `parse_row` matters: check the field count **before** unpacking, or the unpacking line itself raises a less helpful `ValueError`.
:::

:::hint
If the price row `-1` is accepted, you forgot the `> 0` check after `float(price)`.
:::
:::

```bash
git add lessons/lesson06
git commit -m "Lesson 6: files, errors, modules; EOD positions lab"
git push
```

## Check yourself

1. Why use `with open(...) as f:` instead of `f = open(...)`?
2. When should code skip-and-log a problem, and when should it raise?
3. What does `if __name__ == "__main__":` protect against?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. 13 hearts + 4 kings − 1 king of hearts counted twice = 16 cards → 16/52 = **0.308**.
2. C(5, 3) = 10 sequences out of 2⁵ = 32 → 10/32 = **0.3125**.

**Confidence intervals**

1. A US bill weighs about 1 gram, so about **1,000 bills** per kilogram.
2. **1999** (March 29).
3. About **343 m/s** (at 20 °C).
:::

:::reveal Check-yourself answers
1. `with` closes the file automatically when the block ends, even if an error is raised inside it.
2. Skip and log when individual records are expected to be messy and the rest are still useful (a data feed). Raise when continuing would give wrong results (a missing config setting, a missing file).
3. Code that should run only when the file is executed directly. Without it, importing the file from another file would also run the script's work.
:::
