# Lesson 7 · Higher-order functions, recursion

**Goal:** treat functions as values you can pass around, write compact loops with comprehensions, and solve a probability question by recursion, then make it fast with a cache.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: functions as values, comprehensions, closures, recursion + cache | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: reach +$10 before −$10 | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/). Record both scores.

**Probability (4 min).** *Method for "both" events without replacement:* multiply step by step, updating the counts after each draw.

1. You draw two cards from a shuffled deck without replacement. What is the probability both are aces?
2. You roll three dice. What is the probability all three show the same number?

**Confidence intervals (2 min).** 90% ranges.

1. In what year was the Bitcoin whitepaper published?
2. How tall is the Burj Khalifa, in meters?
3. How many people live in the Tokyo metropolitan area, in millions?

:::drill

## Concept

### 1. Functions are values

A function is an object like any other: you can store it in a variable, put it in a list, or pass it to another function. A function that takes or returns a function is called **higher-order**.

```pycon
>>> def by_price(fill):
...     return fill[1]
...
>>> fills = [("AAPL", 189.5), ("MSFT", 410.0), ("NVDA", 140.1)]
>>> sorted(fills, key=by_price)
[('NVDA', 140.1), ('AAPL', 189.5), ('MSFT', 410.0)]
>>> sorted(fills, key=by_price, reverse=True)[0]
('MSFT', 410.0)
```

`key=by_price` passes the function itself (no parentheses), and `sorted` calls it on each item to decide the order. `max` and `min` take `key=` too.

A **lambda** is a tiny unnamed function written in one expression: `lambda fill: fill[1]` means the same as `by_price`. Use lambdas for short `key=` functions: `sorted(fills, key=lambda f: f[1])`.

### 2. Comprehensions: a loop that builds a list

Lesson 4 promised these. A **list comprehension** builds a list in one line:

```pycon
>>> prices = [100, 102, 99, 105]
>>> [p * 2 for p in prices]
[200, 204, 198, 210]
>>> [p for p in prices if p > 100]
[102, 105]
>>> {s: len(s) for s in ["AAPL", "MU"]}
{'AAPL': 4, 'MU': 2}
```

Read it as "**this expression**, for each item, (optionally) if the condition holds". The last example is a **dict comprehension**. If a comprehension gets hard to read, go back to a normal loop.

### 3. Closures: functions that remember

A function defined **inside** another function can use the outer function's variables, even after the outer function has returned. That's a **closure**:

```python
def make_fee(rate):
    def fee(notional):
        return notional * rate       # remembers rate
    return fee

cheap = make_fee(0.0001)
pricey = make_fee(0.001)
cheap(10000), pricey(10000)          # (1.0, 10.0)
```

To *change* a remembered variable (not just read it), declare it `nonlocal` inside the inner function: `nonlocal total` then `total += x`.

### 4. Recursion and caching

A **recursive** function calls itself on a smaller version of the problem. It needs a **base case** that stops the recursion:

```python
def countdown_sum(n):
    if n == 0:                       # base case
        return 0
    return n + countdown_sum(n - 1)  # smaller problem
```

Recursion shines when a problem splits naturally: "the probability from here = ½ × (probability after a win) + ½ × (probability after a loss)". The catch: naive recursion often solves the same sub-problem millions of times. The fix is to **remember** answers. `functools.lru_cache` does it for you:

```python
from functools import lru_cache

@lru_cache(maxsize=None)
def ways(n):
    """Ways to climb n stairs taking 1 or 2 steps at a time."""
    if n <= 1:
        return 1
    return ways(n - 1) + ways(n - 2)
```

`@lru_cache(...)` written above `def` is a **decorator**: it wraps the function so each distinct argument is computed only once. Cached arguments must be hashable (numbers, strings, tuples; no lists). To check a list's type inside recursion, use `isinstance(x, list)`, which is `True` if `x` is a list.

**Common mistakes today:** `key=by_price()` (calling it instead of passing it); a recursive function with no base case (`RecursionError`); forgetting to `return` the recursive call's result.

## Worked example

Type this into `lessons/lesson07/worked.py`.

```python
# Lesson 7 worked example: sort, filter and transform fills.
fills = [("BUY", 100, "AAPL", 189.50), ("SELL", 20, "MSFT", 410.00),
         ("BUY", 300, "NVDA", 140.10), ("SELL", 5, "TSLA", 250.00)]

biggest = sorted(fills, key=lambda f: f[1] * f[3], reverse=True)
print([f[2] for f in biggest])                       # symbols, largest notional first

buys = [f for f in fills if f[0] == "BUY"]
print(len(buys), "buys")

notional = {f[2]: f[1] * f[3] for f in fills}
print(notional)
```

Expected output:

```
['NVDA', 'AAPL', 'MSFT', 'TSLA']
2 buys
{'AAPL': 18950.0, 'MSFT': 8200.0, 'NVDA': 42030.0, 'TSLA': 1250.0}
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson07/coin_game.py
**Reach +$10 before −$10.** You bet $1 on each flip of a fair coin, starting at $0. What is the probability you touch **+$10** before **−$10**, within 400 flips? Solve it by recursion, see why naive recursion is hopeless, fix it with a cache, check it by simulation, then see what a 1% edge against you does.

Starter code:

```python
"""Lesson 7 lab: recursion + memoization for a coin game."""
import random
from functools import lru_cache

calls = 0   # counts calls to p_up_slow


def p_up_slow(pos, flips_left, target):
    """Probability of touching +target before -target within flips_left fair flips."""
    global calls          # lets this function change the calls variable above
    calls += 1
    # TODO 1: base cases: pos >= target -> 1.0; pos <= -target -> 0.0; flips_left == 0 -> 0.0
    # TODO 2: recursive case: half the chance from pos + 1, plus half from pos - 1,
    #         each with one fewer flip left
    ...


print(f"slow: {p_up_slow(0, 16, 3):.4f} using {calls:,} calls")


# TODO 3: copy p_up_slow as p_up (without the calls counter), add a p_heads=0.5
#         parameter (use p_heads and 1 - p_heads instead of 0.5), and put
#         @lru_cache(maxsize=None) above it.


print(f"fast: {p_up(0, 16, 3):.4f}")
print(f"+$10 before -$10 within 400 flips: {p_up(0, 400, 10):.4f}")


def simulate(games, max_flips, target, seed):
    """Play the game `games` times; return the fraction that reached +target."""
    random.seed(seed)
    wins = 0
    # TODO 4: for each game: start pos at 0; flip up to max_flips times
    #         (random.random() < 0.5 means +1, otherwise -1);
    #         break as soon as pos hits +target or -target; count wins
    ...
    return wins / games


print(f"simulated: {simulate(20000, 400, 10, seed=1):.4f}")
print(f"biased coin (49% heads): {p_up(0, 400, 10, 0.49):.4f}")
```

`random.random()` returns a float between 0 and 1, so `random.random() < 0.5` is true half the time.

Expected output when every TODO is done (the simulation line takes a few seconds):

```
slow: 0.4333 using 21,867 calls
fast: 0.4333
+$10 before -$10 within 400 flips: 0.4956
simulated: 0.4925
biased coin (49% heads): 0.3980
```

Two lessons hide in these numbers. First, the slow version needed 21,867 calls for just 16 flips; with 400 flips it would need more calls than there are atoms in the universe, while the cached version handles it instantly. Second, a coin that's only 1% unfair drops your chance from about 50% to about 40%. Small edges compound, and casinos and market makers live on them.

:::hint
TODO 2: `return 0.5 * p_up_slow(pos + 1, flips_left - 1, target) + 0.5 * p_up_slow(pos - 1, flips_left - 1, target)`. Try writing it yourself before reading this one.
:::

:::hint
TODO 3: the decorator goes on the line directly above `def p_up(...)`. The cache works because every argument is a number, which is hashable.
:::

:::hint
TODO 4: two nested loops: `for g in range(games):` and inside it `for i in range(max_flips):`. After the inner loop ends, check `if pos >= target: wins += 1`.
:::
:::

```bash
git add lessons/lesson07
git commit -m "Lesson 7: higher-order functions, recursion; coin game lab"
git push
```

## Check yourself

1. What is the difference between `sorted(xs, key=f)` and `sorted(xs, key=f())`?
2. Rewrite `[x * x for x in range(5) if x % 2 == 0]` as a normal loop. What list does it give?
3. Why does `@lru_cache` make the recursive coin game fast?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. 4/52 × 3/51 = 12/2652 = 1/221 = **0.00452**.
2. The first die can be anything; the other two must match it: 1 × 1/6 × 1/6 = 1/36 = **0.0278**.

**Confidence intervals**

1. **2008** (October 31).
2. **828 m**.
3. About **37 million** in the Greater Tokyo Area.
:::

:::reveal Check-yourself answers
1. `key=f` passes the function for `sorted` to call on each item. `key=f()` calls `f` once, right away, and passes its result, which is usually an error.
2. `out = []`, then `for x in range(5):` → `if x % 2 == 0:` → `out.append(x * x)`. The result is `[0, 4, 16]`.
3. The same `(pos, flips_left)` states come up over and over through different paths. The cache computes each state once and reuses the answer, so the work grows with the number of distinct states (about 21 × 400) instead of doubling with every flip.
:::
