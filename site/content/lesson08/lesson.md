# Lesson 8 · Classes and dataclasses

**Goal:** bundle data and the functions that act on it into your own types (Order, Fill, Position), so a trading program reads like the trading desk it models.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: classes, special methods, dataclasses, properties, composition | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: Order, Fill, Position with average cost and P&L | 18 |

## Drill

**Mental math (4 min).** Two rounds of [Zetamac](https://arithmetic.zetamac.com/). Record both scores.

**Probability (4 min).**

1. A bag holds 3 red and 2 blue marbles. You draw two without replacement. What is the probability they're the same color?
2. You roll a die until you see a 6. What is the probability you need more than 3 rolls?

**Confidence intervals (2 min).** 90% ranges.

1. In what year did the first iPhone go on sale?
2. How many US states border Canada?
3. How deep is the deepest point of the ocean (the Challenger Deep), in meters?

:::drill

## Concept

### 1. A class is a blueprint

So far your data has lived in tuples and dicts: `("BUY", 100, "AAPL", 189.5)`. That works, but `fill[3]` doesn't say "price", and nothing stops you from mixing up positions. A **class** defines a new type; each object made from it is an **instance** with its own data (**attributes**) and functions (**methods**).

```python
class Quote:
    def __init__(self, bid, ask):
        self.bid = bid           # attributes, stored on this instance
        self.ask = ask

    def mid(self):               # a method
        return (self.bid + self.ask) / 2

q = Quote(189.50, 189.52)        # calls __init__ to build the instance
q.bid                            # 189.5
q.mid()                          # 189.51
```

- `__init__` ("dunder init", for double underscore) runs when you create an instance. It sets up the attributes.
- `self` is the instance itself. Python passes it automatically: `q.mid()` becomes `Quote.mid(q)`. Every method takes `self` first.
- Attributes are accessed and changed with a dot: `q.bid = 189.51`.

### 2. Special methods: `__repr__`, `__eq__`, `__lt__`

Python calls certain **special methods** for built-in operations:

| You write | Python calls | Default |
|---|---|---|
| `print(q)`, or `q` in the REPL | `q.__repr__()` | `<__main__.Quote object at 0x10f...>` (useless) |
| `a == b` | `a.__eq__(b)` | `True` only if they're the very same object |
| `a < b`, `sorted(...)` | `a.__lt__(b)` | error |

```python
    def __repr__(self):
        return f"Quote({self.bid}, {self.ask})"
```

### 3. Dataclasses do the boilerplate

Most trading classes are mostly data. `@dataclass` writes `__init__`, `__repr__` and `__eq__` for you from a list of typed fields:

```python
from dataclasses import dataclass

@dataclass
class Fill:
    side: str
    qty: int
    symbol: str
    price: float

    @property
    def notional(self):
        return self.qty * self.price

f = Fill("BUY", 100, "AAPL", 189.5)
f                       # Fill(side='BUY', qty=100, symbol='AAPL', price=189.5)
f == Fill("BUY", 100, "AAPL", 189.5)   # True: compares field by field
f.notional              # 18950.0, no parentheses
```

`@property` turns a method into a computed attribute: you read `f.notional` like data, but it's calculated each time, so it can never go stale. `@dataclass(order=True)` also adds `<` (comparing fields in order).

### 4. Composition over inheritance

**Inheritance** (`class Book(list):`) says "a Book *is a* list": it gets every list method, including ones that make no sense for an order book (`sort`, `reverse`, `insert` anywhere). **Composition** says "a Book *has* a list" (`self.orders = []`) and exposes only the operations you choose: `add`, `cancel`, `best_bid`. That keeps the book's rules enforced in one place. Prefer composition; use inheritance only for a real "is a" relationship. (You'll see one in Lesson 33: every trading bot *is a* `Bot`.)

**Comes back later:** `enum.Enum`, for a fixed set of named constants like `Side.BUY`, appears in the bonus.

**Common mistakes today:** forgetting `self` as the first parameter (`TypeError: takes 1 positional argument but 2 were given`); writing `bid = bid` instead of `self.bid = bid` in `__init__`; calling a property with `()`.

## Worked example

Type this into `lessons/lesson08/worked.py`.

```python
# Lesson 8 worked example: a class vs a dataclass.
from dataclasses import dataclass


class Quote:
    def __init__(self, bid, ask):
        self.bid = bid
        self.ask = ask

    def __repr__(self):
        return f"Quote({self.bid}, {self.ask})"

    def spread(self):
        return round(self.ask - self.bid, 4)


@dataclass
class Fill:
    side: str
    qty: int
    symbol: str
    price: float

    @property
    def notional(self):
        return self.qty * self.price


q = Quote(189.50, 189.53)
print(q, q.spread())
f = Fill("BUY", 100, "AAPL", 189.5)
print(f, f.notional)
print(f == Fill("BUY", 100, "AAPL", 189.5))
```

`round(x, 4)` rounds to 4 decimal places, hiding the float error in `189.53 - 189.50`.

Expected output:

```
Quote(189.5, 189.53) 0.03
Fill(side='BUY', qty=100, symbol='AAPL', price=189.5) 18950.0
True
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson08/positions.py
**Order, Fill and Position.** A `Position` tracks one symbol: its signed quantity, **average cost**, and **realized P&L** (profit locked in by closing trades). **Unrealized P&L** is the paper profit on what's still open, at a given mark price.

The rules for applying a fill:

- **Opening or adding** (the position is flat or the fill is in the same direction): the new average cost is the quantity-weighted average of the old position and the fill.
- **Reducing** (the opposite direction): the closed shares realize `closed_qty * (fill_price - avg_price)` for a long position, and the negative of that for a short. The average cost of what's left doesn't change.
- **Flipping** (selling more than you own, or buying more than you're short): close everything, then the leftover opens a new position at the fill price.

Starter code:

```python
"""Lesson 8 lab: Order, Fill and Position classes."""
from dataclasses import dataclass


@dataclass
class Order:
    side: str
    qty: int
    symbol: str
    limit: float

    def can_fill(self, price):
        """A BUY fills at or below its limit; a SELL at or above it."""
        # TODO 1
        ...


@dataclass
class Fill:
    side: str
    qty: int
    symbol: str
    price: float

    @property
    def signed_qty(self):
        """+qty for BUY, -qty for SELL."""
        # TODO 2
        ...


class Position:
    def __init__(self, symbol):
        self.symbol = symbol
        self.qty = 0            # signed: + long, - short
        self.avg_price = 0.0
        self.realized = 0.0

    def __repr__(self):
        return f"Position({self.symbol}, qty={self.qty}, avg={self.avg_price:.2f}, realized={self.realized:.2f})"

    def apply(self, fill):
        signed = fill.signed_qty
        # TODO 3: opening or adding (self.qty == 0, or same sign as signed):
        #         update avg_price as a weighted average, add signed to qty, and return
        # TODO 4: reducing: closing = min(fill.qty, abs(self.qty));
        #         direction = 1 if long else -1;
        #         realized += closing * (fill.price - avg_price) * direction; qty += signed
        # TODO 5: if qty is now 0, avg_price = 0.0; if it flipped sign, avg_price = fill.price
        ...

    def unrealized(self, mark):
        # TODO 6: qty * (mark - avg_price)
        ...


order = Order("BUY", 100, "AAPL", 190.00)
print(order)
print(order.can_fill(189.50), order.can_fill(190.50))

fill = Fill("SELL", 150, "AAPL", 13.00)
print(fill.signed_qty)

pos = Position("AAPL")
for f in [Fill("BUY", 100, "AAPL", 10.00), Fill("BUY", 100, "AAPL", 12.00),
          Fill("SELL", 150, "AAPL", 13.00), Fill("SELL", 100, "AAPL", 9.00)]:
    pos.apply(f)
    print(pos)
print(f"unrealized at 8.00: {pos.unrealized(8.00):.2f}")
```

Expected output when every TODO is done:

```
Order(side='BUY', qty=100, symbol='AAPL', limit=190.0)
True False
-150
Position(AAPL, qty=100, avg=10.00, realized=0.00)
Position(AAPL, qty=200, avg=11.00, realized=0.00)
Position(AAPL, qty=50, avg=11.00, realized=300.00)
Position(AAPL, qty=-50, avg=9.00, realized=200.00)
unrealized at 8.00: 50.00
```

Walk through it by hand: 100 @ 10 plus 100 @ 12 averages to 11. Selling 150 @ 13 locks in 150 × 2 = 300. Selling 100 @ 9 closes the last 50 at a loss of 50 × 2 = 100 (realized is now 200), then opens a 50-share short at 9. Marked at 8, the short is up 50.

:::hint
TODO 3: "same direction" can be written `(self.qty > 0) == (signed > 0)`. The new average is `(abs(self.qty) * self.avg_price + fill.qty * fill.price) / (abs(self.qty) + fill.qty)`.
:::

:::hint
TODO 5: after `self.qty += signed`, the position flipped if its sign no longer matches `direction`: `(self.qty > 0) != (direction > 0)`, checked only when `self.qty != 0`.
:::

:::hint
Debug by printing `pos` after each fill and checking it against the walk-through above.
:::
:::

```bash
git add lessons/lesson08
git commit -m "Lesson 8: classes and dataclasses; position lab"
git push
```

## Check yourself

1. What does `self` refer to inside a method?
2. What three methods does `@dataclass` write for you?
3. Why should an order book *contain* a list of orders rather than *inherit* from `list`?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Probability**

1. Both red: 3/5 × 2/4 = 6/20. Both blue: 2/5 × 1/4 = 2/20. Total 8/20 = **0.4**.
2. More than 3 rolls means no 6 in the first 3: (5/6)³ = 125/216 = **0.579**.

**Confidence intervals**

1. **2007** (June 29).
2. **13** states.
3. About **10,935 m** (roughly 11 km).
:::

:::reveal Check-yourself answers
1. The instance the method was called on: in `q.mid()`, `self` is `q`.
2. `__init__`, `__repr__` and `__eq__`.
3. Inheriting gives the book every list method, including ones that break its rules (`sort`, `insert`, `clear`). Containing a list lets the book expose only valid operations and enforce price-time priority in one place.
:::
