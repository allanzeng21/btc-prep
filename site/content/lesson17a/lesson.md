# Lesson 17A · NumPy array thinking and shapes

**Goal:** Translate familiar Python list operations into vectorized NumPy expressions, then develop shape intuition.

This is an optional supplement to the core lesson. Continue when you can choose the right tool and explain what it returns, rather than memorizing solutions.

## Today's plan

| Part | Minutes |
|---|---|
| Concept and tool recall | 15 |
| Worked example | 10 |
| Practice problems | 25 |
| Lab | 20 |
| Check yourself | 5 |

## Drill

No scheduled warm-up. This lesson is self-paced.

## Concept

### Same operation, different representation

A Python list is a container of arbitrary objects. An ndarray represents a rectangular block of values of a common dtype. A list multiplied by 2 repeats its contents, but an ndarray multiplied by 2 scales each element.

```python
import numpy as np
a = np.array([2, 3, 5], dtype=float)
print(a * 2)         # [ 4.  6. 10.]
print(a.shape)       # (3,)
print(a[a > 3])      # [5.]
```

### Translating the patterns you already know

| Python | NumPy | Purpose |
|---|---|---|
| list of floats | np.array(xs, dtype=float) | numeric vector |
| zip(prices[:-1], prices[1:]) | prices[1:] / prices[:-1] - 1 | adjacent returns |
| [x for x in xs if x > limit] | a[a > limit] | Boolean filtering |
| sum(xs) | a.sum() | aggregation |
| append to equity in loop | np.cumprod(1 + a) | cumulative growth |

Convert ndarray results to ordinary Python lists with `.tolist()` when a problem asks for a list.

### Rows, columns, axes

Use a table where rows are dates and columns represent assets. A shape of (3, 2) is three dates and two assets. `a[0, :]` selects the first row; `a[:, 0]` selects the first column. `a.mean(axis=0)` averages down the rows, returning one average per column; axis=1 gives one average per row.

### Broadcasting and shape checks

Multiplying a (3, 2) matrix by a (2,) vector multiplies each column by its corresponding weight. Multiplying vectors of incompatible lengths raises an error. Always inspect shape before computing.

A Boolean mask is an array of True/False values. Use `(a > 0) & (a < 1)` when combining conditions; parentheses are required. Python's `and` does not work for elementwise comparison.

## Worked example

Compute per-asset average price and a weighted value for each date.

```python
import numpy as np
p = np.array([[10, 20], [14, 30], [12, 40]], dtype=float)
weights = np.array([2, 1])
print(p.mean(axis=0).tolist())  # [12.0, 30.0]
print((p * weights).sum(axis=1).tolist())  # [40.0, 58.0, 64.0]
```

Read the second expression in two steps: broadcast the weights; then sum the columns of each row.

## Practice problems

Try each problem without the function library first. If you are stuck, name the input/output types, write the first iteration by hand, then use the hint or function library.

:::problems practice

## Lab

:::lab lessons/lesson17a/lab_numpy_panel.py
Take a three-date two-asset price panel. Calculate dollar changes between rows, then sum across assets on each day. Return lists for readable output.

```python
import numpy as np

def panel_changes(prices):
    ...

def total_changes(changes):
    ...

prices = np.array([[10, 20], [11, 18], [13, 19]])
print(panel_changes(prices).tolist())
print(total_changes(panel_changes(prices)).tolist())
```

Expected output:

```
[[1, -2], [2, 1]]
[-1, 3]
```

:::hint
Rows are the first axis, so slice prices[1:] and prices[:-1].
:::

:::hint
After subtracting, axis=1 sums across each row.
:::
:::

## Check yourself

1. What does axis=0 remove in a date-by-asset matrix?
2. Why use .tolist() for these test outputs?
3. How do you select only positive array elements?

## Optional bonus

Compare the vectorized solution to each corresponding list-based solution from Lesson 6A.

## Answer key

:::reveal Check-yourself answers
1. The date axis, leaving one value per asset.
2. The exercise expects ordinary lists, not ndarrays.
3. a[a > 0].
:::
