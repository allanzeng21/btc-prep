# Lesson 6A · Reusable return and risk utilities

**Goal:** Build a mini toolkit with clear contracts and edge cases before moving to array libraries.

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

### Function contracts matter

Write a small function for one operation, name the arguments clearly, and return a value instead of printing. Agree on units, assumptions and empty input before writing the loop.

| Function | Input | Output |
|---|---|---|
| daily_returns | positive price list | decimal returns |
| cumulative_return | decimal return list | one decimal |
| equity_curve | decimal returns, starting value | list of values incl. start |
| largest_drawdown | positive equity values | nonnegative decimal |

These are toy calculations; no market data or claims about future performance.

### Simple versus compounded returns

A simple period return is `new / old - 1`. Two successive returns of 10% and -10% do not cancel: `1.1 * 0.9 - 1 = -0.01`. Compound by multiplying wealth by each growth factor. A return of zero changes nothing.

### Equity and drawdown

Track the highest equity value seen so far. A drawdown is `(peak - equity) / peak`. For equity [100, 120, 90], the final drawdown is 25%, not 30% (divide by peak 120).

### Test your functions independently

Use explicit tiny examples that are easy to trace. An empty return list should leave wealth unchanged. A single price gives no return. With prices [100, 110], expect one approximately 0.1 return.

Floating point calculations may differ slightly, so compare with a tolerance and avoid rounding intermediate values.

## Worked example

Track growth in dollars for a cash balance unrelated to the later exercises.

```python
balance = 200.0
for r in [0.5, -0.5]:
    balance *= 1 + r
print(balance)  # 150.0
```

A gain and loss of the same percentage apply to different starting amounts. The loop state holds the *current* balance.

## Practice problems

Try each problem without the function library first. If you are stuck, name the input/output types, write the first iteration by hand, then use the hint or function library.

:::problems practice

## Lab

:::lab lessons/lesson06a/lab_return_toolkit.py
Calculate adjacent returns, grow a balance from 100, and report end equity for a positive price sequence.

```python
def daily_returns(prices):
    ...

def final_equity(returns, start):
    ...

prices = [100, 120, 90]
print([round(r, 2) for r in daily_returns(prices)])
print(round(final_equity(daily_returns(prices), 100), 2))
```

Expected output:

```
[0.2, -0.25]
90.0
```

:::hint
Each return uses consecutive positive prices.
:::

:::hint
Start with the initial balance and multiply by (1 + r) each period.
:::
:::

## Check yourself

1. Why are +10% and -10% not zero combined?
2. Why include start in an equity curve?
3. Why use approximate comparisons for floating-point returns?

## Optional bonus

Write a unit test by hand for a monotonic equity curve and a flat curve. Then check a falling curve.

## Answer key

:::reveal Check-yourself answers
1. The growth factors multiply: 1.1 times 0.9 is 0.99.
2. It establishes the initial value and drawdown peak.
3. Binary floating point cannot represent every decimal exactly.
:::
