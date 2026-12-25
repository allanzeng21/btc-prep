# Lesson 19A · pandas cleaning, grouping and joins

**Goal:** Turn multiple messy trade records into clean, grouped tables using pandas.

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

### The DataFrame is a table

A DataFrame stores named columns and row labels. A Series is one column. Most research tasks are select → clean → transform → aggregate.

```python
import pandas as pd
trades = pd.DataFrame([
    {"symbol": "X", "qty": 2, "price": 10},
    {"symbol": "Y", "qty": 3, "price": 20},
    {"symbol": "X", "qty": 1, "price": 11},
])
trades["notional"] = trades["qty"] * trades["price"]
print(trades.loc[trades["qty"] > 1, ["symbol", "notional"]])
```

### Which tool should I use?

| Goal | Syntax | Important detail |
|---|---|---|
| select a column | df["price"] | a Series |
| select rows + columns | df.loc[mask, ["symbol", "price"]] | label based |
| select by position | df.iloc[0] | first row |
| remove missing data | df.dropna(subset=["price"]) | returns new DataFrame |
| sort by two fields | df.sort_values(["symbol","date"]) | don't assume input order |
| aggregate by symbol | df.groupby("symbol")["qty"].sum() | one result per key |
| join tables | df.merge(price_df, on="symbol", how="left") | unmatched values become missing |

### Grouping compared with dictionary loops

The old dictionary aggregation pattern was totals[symbol] = totals.get(symbol, 0) + qty. Pandas makes this one expression: groupby identifies the groups and sum reduces each group's quantities. The result is a Series whose index contains symbols. `.to_dict()` converts it to a Python dictionary.

### Missing values and joins

Do not replace an unknown price with zero: that creates false returns. If a price is missing, decide to preserve that row as missing or explicitly exclude it for the analysis. A left join keeps every row from the left table. If the right table has duplicate key values, a merge can produce duplicate output rows. Check key uniqueness before merging as needed.

### Copies and assignment

Use `.copy()` when intentionally creating a separate filtered table and assigning to it. Avoid chained indexing like df[mask]["price"] = ...; use .loc for mutation or assign to a deliberate copy.

## Worked example

A synthetic sector lookup:

```python
import pandas as pd
positions = pd.DataFrame({"symbol": ["X", "Y", "Z"], "value": [10, 20, 30]})
sectors = pd.DataFrame({"symbol": ["X", "Y", "Z"], "sector": ["Tech", "Bank", "Tech"]})
panel = positions.merge(sectors, on="symbol", how="left")
print(panel.groupby("sector")["value"].sum().to_dict())
# {'Bank': 20, 'Tech': 40}
```

The merge adds context by matching the same key; groupby totals the values across that context.

## Practice problems

Try each problem without the function library first. If you are stuck, name the input/output types, write the first iteration by hand, then use the hint or function library.

:::problems practice

## Lab

:::lab lessons/lesson19a/lab_trade_report.py
Make a small trade DataFrame, drop rows with missing prices, compute notional, and return total notional by symbol.

```python
import pandas as pd

def report(records):
    ...

rows = [{'symbol': 'X', 'qty': 2, 'price': 10}, {'symbol': 'Y', 'qty': 1, 'price': 20}, {'symbol': 'X', 'qty': 3, 'price': None}, {'symbol': 'X', 'qty': 1, 'price': 12}]
print(report(rows))
```

Expected output:

```
{'X': 32.0, 'Y': 20.0}
```

:::hint
Build the DataFrame, drop rows missing price with subset, and copy if needed.
:::

:::hint
Multiply qty and price; group by symbol and convert the sum Series into a dict.
:::
:::

## Check yourself

1. What is a Series?
2. What is the advantage of a left merge?
3. Why not fill a missing price with zero?

## Optional bonus

Try an inner merge instead of left and describe which unmatched rows disappear.

## Answer key

:::reveal Check-yourself answers
1. A one-dimensional labeled sequence, often one DataFrame column.
2. It retains all left-hand rows, including ones without a match.
3. It fabricates a value and may distort further calculations.
:::
