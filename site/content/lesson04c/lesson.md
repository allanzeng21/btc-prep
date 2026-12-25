# Lesson 4C · Choose the right loop and function

**Goal:** Translate a task into the appropriate Python tool without relying on a provided function name.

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

### Start with the shape of the result

Before typing anything, ask: what does the caller expect back? An integer suggests counting; a single value suggests aggregation or finding; a list means collecting; a Boolean means checking a condition. A list of pairs usually starts with `zip` or `enumerate`.

| Need | Tool | What you get |
|---|---|---|
| Number of elements | `len(xs)` | int |
| Total | `sum(xs)` | number |
| Largest or smallest | `max(xs)`, `min(xs)` | one element |
| Index and value | `enumerate(xs)` | pairs |
| Two sequences paired | `zip(a, b)` | pairs, stops at shorter |
| Previous and current | `zip(xs[:-1], xs[1:])` | adjacent pairs |
| New list of results | `out.append(value)` | modifies list; returns None |
| Filter a list | `if condition` + append | only qualifying values |

### A three-step procedure

1. Write the type of input and output in plain English.
2. Try an example by hand: what happens on the first iteration? What happens on an empty list?
3. Pick the smallest tool. If you cannot remember its name, recall its purpose first, then check the function library.

### Trace the loop

For prices `[100, 110, 99]`, the old/new pairs are `(100, 110)` and `(110, 99)`. The daily returns are `0.1` and `-0.1`. There are two returns from three prices. Do not loop over only one list with two variables; `zip(prices)` creates one-item tuples.

### Return versus append

`append` changes a list in place. `return` exits the function. If you put return inside a collection loop, you stop after the first result.

## Worked example

A different task: report the positions of price changes of at least 5 dollars.

```python
prices = [10, 12, 18, 14, 21]
large_moves = []
for i, (old, new) in enumerate(zip(prices[:-1], prices[1:]), start=1):
    if abs(new - old) >= 5:
        large_moves.append(i)
print(large_moves)  # [2, 4]
```

Notice how three tools work together: slices create adjacent lists, zip pairs them, enumerate labels the second price's index. Try writing it using range and indexing instead.

## Practice problems

Try each problem without the function library first. If you are stuck, name the input/output types, write the first iteration by hand, then use the hint or function library.

:::problems practice

## Lab

:::lab lessons/lesson04c/lab_price_summary.py
Produce a summary of price changes using small reusable functions. Handle zero or one price without crashing.

```python
def changes(prices):
    ...

def count_up(changes):
    ...

prices = [100, 105, 102, 110]
print(changes(prices))
print(count_up(changes(prices)))
```

Expected output:

```
[5, -3, 8]
2
```

:::hint
Pair each price with the next using slices.
:::

:::hint
Build a list of differences, then count values greater than zero.
:::
:::

## Check yourself

1. Why does zip(xs) not give pairs of consecutive elements?
2. When must a collection function return?
3. Which tool finds the first matching position?

## Optional bonus

Rewrite one exercise using both a loop and a list comprehension. Compare the readability.

## Answer key

:::reveal Check-yourself answers
1. It receives only one iterable; each tuple has one element.
2. After the loop so every item is processed.
3. enumerate with a conditional early return.
:::
