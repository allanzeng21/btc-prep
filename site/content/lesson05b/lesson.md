# Lesson 5B · Portfolio dictionaries and record aggregation

**Goal:** Use dictionary assignment, .items(), .get() and list-of-dict traversal until they become natural.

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

### Choose a container by the question

A list preserves many observations in order. A dictionary maps a unique label to a value. A list of dictionaries represents many records that may have the same symbol.

```python
positions = {"AAA": 10, "BBB": 4}
positions["AAA"] = 12  # overwrite
positions["CCC"] = 3   # new key
print(positions["AAA"])  # 12
```

The expression `positions[symbol] = qty` means "use the current value of symbol as the key, and store qty under that key." It is not formatting a string. If symbol is `"AAA"`, the statement changes exactly that entry.

### Three different iteration shapes

```python
for symbol in positions:       # key only
    print(symbol)
for qty in positions.values(): # value only
    print(qty)
for symbol, qty in positions.items():  # both
    print(symbol, qty)
```

`enumerate(positions)` gives position and key, not symbol and quantity. Dictionaries do not use append.

### Aggregation: accumulate into the right key

A trade record contains a ticker and a quantity. More than one record can have the same ticker. Start with an empty dict; use `totals.get(symbol, 0)` for the previous amount and add the current trade quantity. The same pattern works for revenue by company, counts by category, or trade volume by venue.

### Filtering versus aggregating

Filtering preserves a subset of existing entries. Aggregation combines multiple records into one value per group. In both cases, use key assignment to form the output.

## Worked example

Build counts of order sides, a different example from the exercises.

```python
orders = [{"side": "buy"}, {"side": "sell"}, {"side": "buy"}]
counts = {}
for order in orders:
    side = order["side"]
    counts[side] = counts.get(side, 0) + 1
print(counts)  # {'buy': 2, 'sell': 1}
```

Trace counts after each record. The first buy creates a key; the next buy updates that key.

## Practice problems

Try each problem without the function library first. If you are stuck, name the input/output types, write the first iteration by hand, then use the hint or function library.

:::problems practice

## Lab

:::lab lessons/lesson05b/lab_portfolio_report.py
Convert signed trade quantities into net positions and calculate dollar exposures using a separate price map. Ignore zero positions in the exposure report.

```python
def net_positions(trades):
    ...

def exposures(positions, prices):
    ...

trades = [{'symbol': 'X', 'qty': 4}, {'symbol': 'Y', 'qty': 2}, {'symbol': 'X', 'qty': -1}]
print(net_positions(trades))
print(exposures(net_positions(trades), {'X': 10, 'Y': 20}))
```

Expected output:

```
{'X': 3, 'Y': 2}
{'X': 30, 'Y': 40}
```

:::hint
A ticker is a dictionary key; use get with a default of zero.
:::

:::hint
Iterate positions.items() and look up each ticker in prices.
:::
:::

## Check yourself

1. How do you insert a key-value pair into a dictionary?
2. What happens when the same key is assigned again?
3. When would you use a list of dictionaries?

## Optional bonus

Try returning only symbols with negative exposures; write the dictionary assignment before converting it to a comprehension.

## Answer key

:::reveal Check-yourself answers
1. Use d[key] = value.
2. The old value is overwritten.
3. When representing a sequence of multiple records, perhaps with repeated symbols.
:::
