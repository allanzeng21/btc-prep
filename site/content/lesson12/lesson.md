# Lesson 12 · Sorting, binary search, bisect

**Goal:** understand how sorting works and why it costs O(n log n), and search sorted data in O(log n) without the off-by-one bugs that catch nearly everyone. Then use `bisect` to answer "what was the last trade before 10:00?" across 100,000 ticks.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: merge sort, quicksort, stability, binary search, bisect | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: merge sort, binary search, and tick lookups with bisect | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 7.5% of 640 = ?
2. 0.48 × 25 = ?

**Conditional probability (4 min).**

1. You roll two dice and are told at least one shows a 6. What is the probability both are 6s?
2. One coin in a bag of 10 has heads on both sides. You draw a coin at random and flip it 3 times: heads, heads, heads. What is the probability it's the two-headed coin?

**Make a market (2 min).**

1. You quote the sum of 3 dice at 9.5 @ 11.5, for up to 10 contracts. Someone buys 10 at your ask. What is your expected profit, and what is the most you could lose?

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many keys are on a standard full-size piano?
2. In what year was the Federal Reserve System created?

:::drill

## Concept

### 1. Merge sort: divide, sort, merge

Merging two **already sorted** lists is easy and O(n): repeatedly take the smaller of the two front items.

```
[2, 5, 9] + [1, 6]  ->  1, 2, 5, 6, 9
```

Merge sort uses that: split the list in half, sort each half (recursively), and merge. A list of n items splits about log₂ n times, and each level of splitting does O(n) merging work, so merge sort is **O(n log n)** in every case. Python's `sorted` uses **Timsort**, a tuned merge sort that's also fast on nearly sorted data.

**Quicksort** picks a **pivot**, moves smaller items left and larger items right, then sorts each side. It averages O(n log n) and is fast in practice, but a consistently bad pivot (say, always the smallest item) gives O(n²).

No sort that works by comparing items can beat O(n log n) in general, so if an interviewer asks you to sort faster, they want you to use something special about the data.

### 2. Stability

A sort is **stable** if items that compare equal keep their original order. Python's sort is stable, which matters for order books: sort resting orders by price, and orders at the same price stay in time order.

```pycon
>>> orders = [("A1", 100.0), ("B1", 99.5), ("C1", 100.0)]
>>> sorted(orders, key=lambda o: o[1])
[('B1', 99.5), ('A1', 100.0), ('C1', 100.0)]
```

A1 arrived before C1 at the same price, and it's still first.

### 3. Binary search and its off-by-one traps

To find a value in a **sorted** list, check the middle. If the middle is too small, the answer is in the right half; otherwise the left. Each step halves the range, so it takes O(log n) steps: about 20 for a million items.

```python
def binary_search(xs, target):
    lo, hi = 0, len(xs) - 1        # inclusive range still to search
    while lo <= hi:                # <=: a one-item range still needs checking
        mid = (lo + hi) // 2
        if xs[mid] == target:
            return mid
        if xs[mid] < target:
            lo = mid + 1           # +1: mid is already ruled out
        else:
            hi = mid - 1
    return -1
```

The traps: `while lo < hi` skips the last one-item range, and `lo = mid` (without `+ 1`) can loop forever. Decide whether your range is inclusive or exclusive and stick to it.

### 4. bisect: binary search done for you

The `bisect` module finds **where a value would go** in a sorted list:

```pycon
>>> import bisect
>>> times = [10, 20, 20, 30]
>>> bisect.bisect_left(times, 20)     # first position with item >= 20
1
>>> bisect.bisect_right(times, 20)    # first position with item > 20
3
>>> bisect.bisect_right(times, 25) - 1   # index of the last item <= 25
2
>>> bisect.insort(times, 25); times   # insert, keeping it sorted
[10, 20, 20, 25, 30]
```

`bisect_right(times, t) - 1` is the index of the last tick at or before time `t`. If it's −1, there's no such tick. `insort` finds the position in O(log n), but inserting into a list still shifts items, O(n). The third-party package `sortedcontainers` (`SortedList`) avoids that cost if you ever need many inserts.

**Common mistakes today:** binary searching unsorted data (wrong answers, no error); `bisect_left` vs `bisect_right` mix-ups when values repeat; forgetting the −1 case.

## Worked example

Type this into `lessons/lesson12/worked.py`.

```python
# Lesson 12 worked example: bisect on trade times.
import bisect

times = [9.30, 9.31, 9.35, 9.35, 9.42, 10.01]
prices = [100.0, 100.2, 100.1, 100.3, 100.0, 99.8]

for t in [9.29, 9.35, 9.50, 11.00]:
    i = bisect.bisect_right(times, t) - 1
    if i < 0:
        print(t, "no trade yet")
    else:
        print(t, "last trade", times[i], "at", prices[i])

print("trades from 9.31 to 9.42:", bisect.bisect_right(times, 9.42) - bisect.bisect_left(times, 9.31))
```

Expected output:

```
9.29 no trade yet
9.35 last trade 9.35 at 100.3
9.5 last trade 9.42 at 100.0
11.0 last trade 10.01 at 99.8
trades from 9.31 to 9.42: 4
```

With two trades at 9.35, `bisect_right` gives the **later** one, which is the price that stood at 9.35.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson12/sorting.py
**Merge sort, binary search, and tick lookups.** Implement both algorithms yourself, check them against Python's, then generate 100,000 random ticks (times in seconds after midnight; 34,200 is 9:30 a.m.) and look up the last trade before several times.

Starter code:

```python
"""Lesson 12 lab: merge sort, binary search, bisect on ticks."""
import bisect
import random


def merge(left, right):
    """Merge two sorted lists into one sorted list."""
    out = []
    i = j = 0
    # TODO 1: while both have items left, append the smaller front item
    #         (use <= so equal items from `left` come first: that keeps it stable);
    #         then extend out with whatever remains of each
    ...
    return out


def merge_sort(xs):
    # TODO 2: base case: 0 or 1 items; otherwise split at the middle,
    #         sort each half recursively, and merge
    ...


def binary_search(xs, target):
    """Index of target in sorted xs, or -1."""
    # TODO 3: the inclusive lo/hi version from the Concept section, from memory
    ...


def last_trade_before(times, prices, t):
    """(time, price) of the last tick at or before t, or None."""
    # TODO 4: bisect_right, then - 1; handle the -1 case
    ...


random.seed(12)
data = [random.randint(1, 99) for _ in range(12)]
print("unsorted:", data)
print("sorted:  ", merge_sort(data))
print("matches sorted():", merge_sort(data) == sorted(data))

s = merge_sort(data)
print("find", s[7], "->", binary_search(s, s[7]))
print("find 100 ->", binary_search(s, 100))

times = []
prices = []
t = 34200.0
p = 100.0
for k in range(100_000):
    t += random.expovariate(1 / 0.25)       # random gap, 0.25 s on average
    p += random.choice([-0.01, 0.01])
    times.append(round(t, 3))
    prices.append(round(p, 2))
print("ticks:", len(times), "from", times[0], "to", times[-1])
for q in [34200.0, 36000.0, 45000.5, 99999.0]:
    print(f"last trade at or before {q}: {last_trade_before(times, prices, q)}")
```

Expected output when every TODO is done (the seed makes the random numbers the same every run):

```
unsorted: [61, 35, 85, 68, 86, 45, 19, 49, 2, 48, 62, 36]
sorted:   [2, 19, 35, 36, 45, 48, 49, 61, 62, 68, 85, 86]
matches sorted(): True
find 61 -> 7
find 100 -> -1
ticks: 100000 from 34200.258 to 59145.257
last trade at or before 34200.0: None
last trade at or before 36000.0: (35999.564, 100.14)
last trade at or before 45000.5: (45000.315, 99.92)
last trade at or before 99999.0: (59145.257, 99.8)
```

Each lookup inspects about 17 ticks out of 100,000. A loop from the start would inspect up to all of them.

:::hint
TODO 1: `while i < len(left) and j < len(right):` then compare `left[i] <= right[j]`. After the loop, `out.extend(left[i:])` and `out.extend(right[j:])`; one of them is empty.
:::

:::hint
TODO 2: `mid = len(xs) // 2`, then `return merge(merge_sort(xs[:mid]), merge_sort(xs[mid:]))`.
:::

:::hint
If `last_trade_before(..., 34200.0)` crashes or returns the **last** tick of the day, you forgot that `bisect_right(...) - 1` can be −1, and `times[-1]` is the last item.
:::
:::

```bash
git add lessons/lesson12
git commit -m "Lesson 12: sorting, binary search, bisect; tick lookup lab"
git push
```

## Check yourself

1. Why is merge sort O(n log n)? Where do the n and the log n come from?
2. What goes wrong with `while lo < hi` in the binary search above?
3. Which do you want for "the last trade at or before t": `bisect_left` or `bisect_right`? Why?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 10% is 64 and 2.5% is 16, so 7.5% = 64 − 16 = **48**.
2. 0.48 × 100 = 48, then ÷ 4 = **12**.

**Conditional probability**

1. 11 of the 36 outcomes have at least one 6 (6 + 6 − 1 for double-counting (6,6)). Only (6,6) has both: 1/11 ≈ **0.0909**.
2. Bayes: P(two-headed and HHH) = 0.1 × 1 = 0.1. P(normal and HHH) = 0.9 × 1/8 = 0.1125. So 0.1 / 0.2125 ≈ **0.471**.

**Make a market**

1. You sold 10 at 11.5 and fair value is 10.5: expected profit 10 × 1 = **$10**. The worst case is a sum of 18: 10 × (18 − 11.5) = **−$65**. A positive edge doesn't stop a single game going badly. That's why size matters, and it comes back in Phase 4.

**Confidence intervals**

1. **88 keys** (52 white and 36 black keys).
2. **1913** (Federal Reserve Act, December 1913).
:::

:::reveal Check-yourself answers
1. The list halves about log₂ n times before reaching single items, and at each level of halving the merges together touch all n items once. So it's n work per level × log n levels.
2. When the range shrinks to one item (`lo == hi`), the loop stops without checking it, so a target in that last spot is reported missing.
3. `bisect_right`. It places `t` **after** any ticks at exactly `t`, so `- 1` lands on the last tick at or before `t`. `bisect_left` would skip ticks at exactly `t`.
:::
