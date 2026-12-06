# Lesson 10 · Complexity and Big-O

**Goal:** predict how a program's running time grows with its input before you run it, and pick the data structure that keeps a trading system fast when the data gets big.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: counting operations, Big-O / Θ / Ω, worst vs average vs amortized, timeit | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: list vs set membership from 10³ to 10⁶ items | 18 |

## Drill

Phase 2 drills are harder: bigger numbers, conditional probability and quoting markets.

**Mental math (4 min).** One round of [Zetamac](https://arithmetic.zetamac.com/) on the default settings, then one with **larger ranges**: on the Zetamac page, change addition to 2–200 + 2–200 and multiplication to 2–20 × 2–100. Record the second score as a new series. Then by hand:

1. What is 17% of 340?
2. A stock goes from 84 to 91. What is the percent change?

*Method for percentages:* split the percent into easy pieces. 17% = 10% + 5% + 2%, so 34 + 17 + 6.8. For a percent change, divide the change by the **starting** value: 7 / 84 = 1/12.

**Conditional probability (4 min).** *Method:* P(A given B) = P(A and B) / P(B). Restrict to the cases where B happened, then ask what fraction of those also have A.

1. A family has two children, and at least one is a boy. What is the probability both are boys?
2. A test for a condition is 99% accurate (it's right 99% of the time, whether or not you have the condition). 1% of people have the condition. You test positive. What is the probability you have it?

**Make a market (2 min).** *Method:* a market is a **bid** (the price you'd buy at) and an **ask** (the price you'd sell at). Start from the **fair value**, which is the expected value, then set the width: wide if you're unsure or the other side may know more, tight if you're confident. Your width is a confidence statement, so the overconfidence lesson from your CI drills applies here too.

1. Quote a two-sided market on the **sum of 3 dice** and justify the width in one sentence.

**Confidence intervals (1 min).** Give a 90% range for each.

1. In what year was the NASDAQ stock exchange founded?
2. How many countries are in Africa?

:::drill

## Concept

### 1. Count the steps, not the seconds

Seconds depend on your laptop. **Steps** depend only on the code. Count how many basic operations (a comparison, an addition, a lookup) run as a function of the input size `n`:

```python
def total(xs):
    t = 0                 # 1 step
    for x in xs:          # runs n times
        t += x            #   1 step each
    return t              # 1 step
```

That's about `n + 2` steps. For large `n` only the fastest-growing term matters, and constant factors don't change the shape, so we say it's **O(n)** ("order n", linear time).

| Big-O | Name | Example | n = 10⁶ means roughly |
|---|---|---|---|
| O(1) | constant | `xs[5]`, `d[key]`, `x in a_set` | 1 step |
| O(log n) | logarithmic | binary search; halving `n` until it hits 1 | 20 steps |
| O(n) | linear | one loop over the data; `x in a_list` | 10⁶ steps |
| O(n log n) | "n log n" | `sorted(xs)` | 2 × 10⁷ steps |
| O(n²) | quadratic | a loop inside a loop over the same data | 10¹² steps (hours) |

### 2. O, Θ, Ω, and which case

- **O(f)** is an upper bound: it grows *at most* like f.
- **Ω(f)** is a lower bound: *at least* like f.
- **Θ(f)** means both: *exactly* like f, up to constants.

People say "O" when they mean Θ; in interviews, give the tightest bound you can. Also say **which case**: searching a list for `x` is O(1) in the **best** case (it's first), O(n) in the **worst** case (it's missing), and about n/2 steps on **average**. Quote the worst case unless asked otherwise, because a trading system has to survive its worst moment.

### 3. Amortized cost: why `append` is O(1)

A Python list keeps its items in one block of memory with spare room at the end. `append` usually just fills the next spare slot: O(1). When the room runs out, Python allocates a bigger block (about 1.125× plus a bit) and copies everything: O(n), but rarely. Averaged over many appends, the occasional copy costs a constant per append. That average is called **amortized O(1)**. By contrast, `xs.insert(0, x)` shifts every item over every time: O(n) always.

### 4. Measure with timeit

`timeit` runs a snippet many times and reports the total seconds, which smooths out noise:

```pycon
>>> import timeit
>>> xs = list(range(1_000_000))
>>> s = set(xs)
>>> timeit.timeit(lambda: -1 in xs, number=100)
0.53
>>> timeit.timeit(lambda: -1 in s, number=100)
6e-06
```

`-1 in xs` checks every item (O(n)); `-1 in s` jumps straight to where `-1` would be (O(1)). Your numbers will differ; the gap won't. **Rule of thumb:** if you check membership inside a loop, use a set or dict.

**Common mistakes today:** calling `x in some_list` inside a loop (that's O(n²) hiding in one line); counting a loop that runs a fixed 10 times as O(n) (it's O(1)); forgetting that slicing `xs[1:]` copies, so it's O(n).

## Worked example

Type this into `lessons/lesson10/worked.py`. It counts steps instead of timing them.

```python
# Lesson 10 worked example: count steps as n grows.
def linear_steps(n):
    steps = 0
    for i in range(n):
        steps += 1
    return steps


def quadratic_steps(n):
    steps = 0
    for i in range(n):
        for j in range(n):
            steps += 1
    return steps


def halving_steps(n):
    steps = 0
    while n > 1:
        n //= 2
        steps += 1
    return steps


for n in [10, 100, 1000]:
    print(n, linear_steps(n), quadratic_steps(n), halving_steps(n))
```

Expected output:

```
10 10 100 3
100 100 10000 6
1000 1000 1000000 9
```

Multiplying `n` by 10 multiplies the linear count by 10 and the quadratic count by 100, while the halving count only adds about 3.

## Practice problems

Several checks use big inputs. A correct O(n) solution finishes instantly; an O(n²) one hits the 5-second limit.

:::problems practice

## Lab

:::lab lessons/lesson10/membership.py
**List vs set membership.** Time `-1 in data` (a miss, the worst case) for a list and a set at sizes 10³, 10⁴, 10⁵ and 10⁶, then plot both curves.

First add the plotting library to your project:

```bash
uv add matplotlib
```

Starter code:

```python
"""Lesson 10 lab: time membership checks in a list vs a set."""
import timeit

import matplotlib.pyplot as plt

sizes = [1_000, 10_000, 100_000, 1_000_000]
list_us = []   # microseconds per lookup
set_us = []

for n in sizes:
    data_list = list(range(n))
    data_set = set(data_list)
    target = -1          # never present: the worst case
    reps = 200
    # TODO 1: time `target in data_list` with timeit.timeit(lambda: ..., number=reps);
    #         divide by reps and multiply by 1e6 to get microseconds per lookup
    # TODO 2: the same for data_set
    # TODO 3: append both to the lists above and print one line per size:
    #         n, list time, set time, and the ratio list/set
    ...

# TODO 4: plot sizes vs list_us and sizes vs set_us on log-log axes, with labels
plt.xscale("log")
plt.yscale("log")
plt.xlabel("items")
plt.ylabel("microseconds per lookup")
plt.legend()
plt.savefig("lessons/lesson10/membership.png")
print("saved lessons/lesson10/membership.png")
```

Run it from the repo root:

```bash
uv run python lessons/lesson10/membership.py
```

Your timings will differ from these, but the pattern should match: the list time grows about 10× per row and the set time stays flat.

```
n=    1,000  list       4.88 us   set  0.054 us   ratio        91x
n=   10,000  list      51.91 us   set  0.054 us   ratio       966x
n=  100,000  list     526.62 us   set  0.063 us   ratio     8,342x
n=1,000,000  list    5321.45 us   set  0.066 us   ratio    81,088x
saved lessons/lesson10/membership.png
```

On the log-log plot, the list line slopes upward at 45° (time grows in proportion to n) and the set line is flat (constant time). Open the PNG and check.

:::hint
TODO 1: `t_list = timeit.timeit(lambda: target in data_list, number=reps) / reps * 1e6`.
:::

:::hint
TODO 3: the format `f"n={n:>9,}  list {t_list:>10.2f} us   set {t_set:>6.3f} us   ratio {t_list / t_set:>9,.0f}x"` lines the columns up. `,` inserts thousands separators.
:::

:::hint
TODO 4: `plt.plot(sizes, list_us, marker="o", label="list")`, then the same for the set. `label=` is what `plt.legend()` shows.
:::
:::

```bash
git add lessons/lesson10 pyproject.toml uv.lock
git commit -m "Lesson 10: Big-O; list vs set membership lab"
git push
```

## Check yourself

1. What is the Big-O of `for x in xs: if x in ys:` when `ys` is a list of size n? And when it's a set?
2. Why is `append` amortized O(1) even though it sometimes copies the whole list?
3. A loop always runs exactly 64 times, whatever the input. What's its Big-O?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 34 + 17 + 6.8 = **57.8**.
2. 7 / 84 = 1/12 ≈ **8.33%**.

**Conditional probability**

1. The equally likely families are BB, BG, GB, GG. "At least one boy" leaves BB, BG, GB, and only one of those three is BB: 1/3 ≈ **0.333**.
2. Out of 10,000 people, 100 have it and 99 of them test positive. Of the 9,900 who don't, 1% (99) test positive anyway. So 99 of the 198 positives have it: **0.5**. A positive test on a rare condition is only a coin flip. This is **Bayes' rule**, and it comes back often.

**Make a market**

1. Fair value is 3 × 3.5 = **10.5**. A reasonable market is **9.5 @ 11.5** (bid 9.5, ask 11.5): the sum varies with a standard deviation of about 3, but the fair value is known exactly, so a width of 1–2 around 10.5 is enough when nobody has inside information. If the other side might have seen a die, widen it.

**Confidence intervals**

1. **1971** (February 8, 1971).
2. **54** (UN-recognized sovereign states).
:::

:::reveal Check-yourself answers
1. List: O(n) per check, n checks, so **O(n²)**. Set: O(1) per check, so **O(n)**.
2. Copies happen rarely, when the list runs out of room, and each one makes room for many more appends. Spread over all appends, the copying averages out to a constant per append.
3. **O(1)**. Big-O describes growth with the input; a fixed 64 doesn't grow.
:::
