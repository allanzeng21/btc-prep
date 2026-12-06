# Lesson 9 · Tooling + Checkpoint 1

**Goal:** work like a professional: tests that prove your code works, a branch per feature, a debugger instead of guesswork, and a linter. Then pass Checkpoint 1, a command-line P&L tracker.

**Checkpoint 1 pass bar:** your tracker's tests pass (at least 8), no function is longer than about 30 lines, and you can explain every line without notes. This lesson may run longer than 60 minutes; that's expected. If you miss the bar, redo the two Phase 1 lessons you found hardest, then try again.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: pytest, uv dev tools and ruff, git branches, the debugger | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Checkpoint: P&L tracker (lab) | 45+ |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/). Compare with your Lesson 1 scores on the Drills page.

**Probability (4 min).**

1. You flip a fair coin 6 times. What is the probability of at least one head?
2. Two dice: what is the probability the two numbers differ by exactly 1?

**Confidence intervals (2 min).** 90% ranges. Then look at your hit rate across all of Phase 1: if it's below 80%, your ranges are still too narrow.

1. How many Python packages are on PyPI, roughly?
2. In what year was Python first released?
3. How many minutes long is a regular NBA game (game clock, excluding overtime)?

:::drill

## Concept

### 1. Tests with pytest

A **test** is a function that calls your code and checks the result with `assert`. `assert condition` does nothing if the condition is true and raises `AssertionError` if it's false. **pytest** finds every file named `test_*.py`, runs every function named `test_*` in it, and reports which failed and why.

```python
# test_math.py
import pytest
from trade_math import vwap2

def test_vwap2_simple():
    assert vwap2(100, 10.0, 300, 10.4) == pytest.approx(10.3)

def test_vwap2_no_shares():
    assert vwap2(0, 10.0, 0, 10.4) is None

def test_bad_side_raises():
    with pytest.raises(ValueError):
        parse_side("HOLD")
```

- `pytest.approx` compares floats with a tolerance; never compare floats with plain `==`.
- `with pytest.raises(ValueError):` passes only if the block raises that error.
- Good tests cover a normal case, the edge cases (empty, zero, negative) and the error cases. A test you never saw fail proves little: break the code on purpose and watch the test catch it.

### 2. uv dev tools, ruff, and command-line arguments

Install the tools for this project only, as **dev dependencies**, in the terminal:

```bash
uv add --dev pytest ruff
uv run pytest lessons/lesson09
uv run ruff check lessons/lesson09
```

`ruff check` is a **linter**: it flags unused imports, undefined names and other likely bugs without running your code. `uv run ruff format file.py` fixes the layout.

A script can read words typed after its name: `uv run python tracker.py fills.csv marks.csv` puts `["fills.csv", "marks.csv"]` in `sys.argv[1:]` (`sys.argv[0]` is the script's own name). `sys.exit(code)` ends the program; 0 means success and anything else means failure.

### 3. Git branches

A **branch** is a separate line of commits, so you can try something without disturbing working code on `main`:

```bash
git switch -c checkpoint1
git add lessons/lesson09
git commit -m "Checkpoint 1: tracker and tests"
git switch main
git merge checkpoint1
git push
```

`git switch -c name` creates a branch and moves to it; `git switch main` goes back. `git merge checkpoint1` brings the branch's commits into `main`. Use `git status` constantly; it tells you where you are.

### 4. The debugger

Instead of scattering `print`s, pause the program and look around. In VS Code, click left of a line number to set a **breakpoint** (a red dot), open the file, press **F5** and choose "Python File". The program stops at the breakpoint; the Variables panel shows every name and its value. **F10** steps to the next line and **F11** steps into a function call. You can also type `breakpoint()` in your code to pause there when running from the terminal (type `c` to continue and `q` to quit).

**Common mistakes today:** test files or functions not starting with `test_` (pytest silently skips them); comparing floats with `==`; testing only the happy path; committing on the wrong branch.

## Worked example

Create `lessons/lesson09/test_example.py` and run `uv run pytest lessons/lesson09/test_example.py -v`. Then change `* 10000` to `* 1000` and run it again to watch it fail.

```python
# Lesson 9 worked example: a function and its tests in one file.
import pytest


def to_bps(rate):
    return rate * 10000


def test_to_bps_typical():
    assert to_bps(0.0025) == pytest.approx(25.0)


def test_to_bps_zero():
    assert to_bps(0) == 0


def test_to_bps_negative():
    assert to_bps(-0.01) == pytest.approx(-100.0)
```

Expected output (the end of it; the timing varies):

```
lessons/lesson09/test_example.py::test_to_bps_typical PASSED             [ 33%]
lessons/lesson09/test_example.py::test_to_bps_zero PASSED                [ 66%]
lessons/lesson09/test_example.py::test_to_bps_negative PASSED            [100%]

============================== 3 passed in 0.02s ===============================
```

## Practice problems

pytest itself runs on your laptop. Here, the checker plays pytest: it runs your test functions against the correct code (they must pass) and against broken versions (they must fail).

:::problems practice

## Lab

:::lab lessons/lesson09/tracker.py
**Checkpoint 1: a command-line P&L tracker.** Less scaffolding this time: you're writing most of it.

**Data.** Create `lessons/lesson09/fills.csv`:

```
time,side,qty,symbol,price
09:30:01,BUY,100,AAPL,189.50
09:31:00,BUY,50,MSFT,410.00
09:35:12,SELL,40,AAPL,190.00
09:40:00,SELL,30,TSLA,250.00
09:41:30,BUY,ten,NVDA,140.00
10:02:44,SELL,50,MSFT,412.50
10:15:09,BUY,10,TSLA,245.00
10:30:00,BUY,20,AAPL,191.00
```

and `lessons/lesson09/marks.csv`:

```
symbol,price
AAPL,192.00
MSFT,415.00
TSLA,240.00
```

**Spec.** `tracker.py FILLS_CSV MARKS_CSV` reads the fills (skipping bad rows with a warning, as in Lesson 6), builds one `Position` per symbol (your Lesson 8 class, which gives average cost, realized and unrealized P&L), and prints a report. Symbols that went flat stay in the report with qty 0.

Skeleton (the report formatting and `main` are given; everything marked TODO is yours):

```python
"""Checkpoint 1: command-line P&L tracker."""
import csv
import sys
from pathlib import Path


class Position:
    # TODO: your Lesson 8 Position, with apply(side, qty, price) and unrealized(mark)
    ...


def parse_fill(row):
    """CSV row [time, side, qty, symbol, price] -> (side, qty, symbol, price). Raise ValueError if bad."""
    # TODO
    ...


def read_fills(path):
    """Return the list of good fills; print 'warning: skipped line N: reason' for bad rows."""
    # TODO
    ...


def read_marks(path):
    """Return {symbol: price} from a CSV with columns symbol,price."""
    # TODO
    ...


def build_positions(fills):
    """Return {symbol: Position} after applying every fill in order."""
    # TODO
    ...


def report(positions, marks):
    lines = [f"{'SYMBOL':<6} {'QTY':>6} {'AVG':>9} {'MARK':>9} {'REALIZED':>10} {'UNREALIZED':>11}"]
    total_r = total_u = 0.0
    for symbol in sorted(positions):
        p = positions[symbol]
        mark = marks[symbol]
        u = p.unrealized(mark)
        total_r += p.realized
        total_u += u
        lines.append(f"{symbol:<6} {p.qty:>6} {p.avg_price:>9.2f} {mark:>9.2f} {p.realized:>10.2f} {u:>11.2f}")
    lines.append(f"{'TOTAL':<6} {'':>6} {'':>9} {'':>9} {total_r:>10.2f} {total_u:>11.2f}")
    return "\n".join(lines)


def main(argv):
    if len(argv) != 2:
        print("usage: tracker.py FILLS_CSV MARKS_CSV")
        return 2
    fills = read_fills(Path(argv[0]))
    marks = read_marks(Path(argv[1]))
    print(report(build_positions(fills), marks))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
```

Run it with:

```bash
uv run python lessons/lesson09/tracker.py lessons/lesson09/fills.csv lessons/lesson09/marks.csv
```

Expected output:

```
warning: skipped line 6: bad qty 'ten'
SYMBOL    QTY       AVG      MARK   REALIZED  UNREALIZED
AAPL       80    189.88    192.00      20.00      170.00
MSFT        0      0.00    415.00     125.00        0.00
TSLA      -20    250.00    240.00      50.00      200.00
TOTAL                                 195.00      370.00
```

**Tests.** Write `lessons/lesson09/test_tracker.py` with **at least 8 tests** and run `uv run pytest lessons/lesson09`. Cover at least: opening a long, adding (average cost), reducing (realized P&L), flipping long to short, a short's unrealized P&L, a good row parsing, bad rows raising `ValueError` (side, qty, missing field, negative price) and `read_marks`. Start the test file with `from tracker import Position, parse_fill, build_positions, read_marks`. pytest finds `tracker.py` because it's in the same folder.

To test `read_marks` without a real file, use pytest's built-in `tmp_path` folder: `def test_read_marks(tmp_path):`, then `f = tmp_path / "m.csv"`, `f.write_text("symbol,price\naapl,1.5\n")`, and assert on `read_marks(f)`.

Finish with `uv run ruff check lessons/lesson09` (fix what it reports), then merge your branch.

:::hint
Work in small steps: get `parse_fill` and its tests passing first (`uv run pytest lessons/lesson09 -k parse` runs only tests with "parse" in their name), then `Position`, then the file readers.
:::

:::hint
`for line_no, row in enumerate(reader, start=2):` gives you each row together with its line number in the file. `enumerate` pairs items with a counter.
:::

:::hint
If AAPL's average comes out as 189.50 instead of 189.88, your "adding" branch isn't running after the partial sell. Put a breakpoint in `apply` and step through the third AAPL fill.
:::
:::

```bash
git switch -c checkpoint1
git add lessons/lesson09
git commit -m "Checkpoint 1: CLI P&L tracker with tests"
git switch main
git merge checkpoint1
git push
```

## Check yourself

1. Why should you watch a new test fail at least once?
2. Why `pytest.approx` instead of `==` for prices?
3. What's the difference between `git switch -c x` and `git switch x`?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. 1 − (1/2)⁶ = 63/64 = **0.984**.
2. Pairs differing by 1: (1,2), (2,3), (3,4), (4,5), (5,6), each in two orders → 10/36 = **0.278**.

**Confidence intervals**

1. Over **600,000** projects in the mid-2020s; count any range covering 500,000–700,000 as a hit.
2. **1991** (February).
3. **48 minutes** (4 quarters × 12).
:::

:::reveal Check-yourself answers
1. A test that has never failed may not be checking anything (a typo'd name, a missing assert). Breaking the code on purpose proves the test can catch a bug.
2. Float arithmetic leaves tiny errors (`0.1 + 0.2`), so exact equality fails on correct code. `approx` allows a tiny tolerance.
3. `-c` **creates** a new branch and switches to it; without `-c` you switch to a branch that already exists.
:::
