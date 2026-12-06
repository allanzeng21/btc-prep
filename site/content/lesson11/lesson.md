# Lesson 11 · Lists, stacks, queues, hash tables

**Goal:** know what's happening inside a list, a deque and a dict, so you can say why each operation is fast or slow. Then build one price level of an order book: a first-in-first-out queue with instant cancels.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: arrays vs linked nodes, stacks and queues, deque, hash tables | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: a FIFO price level with O(1) cancel-by-ID | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges from Lesson 10. Then by hand:

1. What is 2.5% of 1,840?
2. 0.35 × 0.6 = ?

*Method for decimals:* multiply as whole numbers, then count the decimal places. 35 × 6 = 210, and two plus one places gives 0.210.

**Conditional probability (4 min).**

1. You roll two dice. Given that the sum is 8, what is the probability that one die shows a 3?
2. Box A has 2 gold coins. Box B has 1 gold and 1 silver. You pick a box at random and draw a gold coin. What is the probability the other coin in that box is gold?

**Make a market (2 min).**

1. Quote a market on the sum of 3 dice. Then: your friend has peeked at **one** of the dice and is eager to buy. How do you change your quote, and why?

**Confidence intervals (1 min).** Give a 90% range for each.

1. In what year did the Wall Street Crash of Black Tuesday happen?
2. What is the boiling point of water at sea level, in degrees Fahrenheit?

:::drill

## Concept

### 1. A list is an array of slots

A Python `list` is a **dynamic array**: one block of memory with the items side by side. Python can find item `i` by arithmetic (start + i × slot size), so indexing is O(1). The price of that layout: inserting or deleting anywhere but the end means shifting every item after it.

| Operation on a list of n | Cost | Why |
|---|---|---|
| `xs[i]`, `xs[i] = v` | O(1) | arithmetic on the address |
| `xs.append(v)`, `xs.pop()` | O(1) amortized | the end is free |
| `xs.insert(0, v)`, `xs.pop(0)` | O(n) | everything shifts over |
| `v in xs`, `xs.remove(v)` | O(n) | must scan |

A **linked list** is the opposite trade: each item is a separate **node** pointing to the next. Adding or removing at a node you already hold is O(1), but reaching item `i` means following i pointers, O(n). Python has no built-in linked list; you'll rarely need one, but interviewers like asking why.

### 2. Stacks and queues

- A **stack** is last-in, first-out (**LIFO**), like a pile of plates. A list is a perfect stack: `append` to push, `pop()` to take the top.
- A **queue** is first-in, first-out (**FIFO**), like a line at a counter. Orders resting at one price on an exchange form a FIFO queue: whoever arrived first trades first.

A list is a bad queue, because `pop(0)` is O(n). Use `collections.deque` ("deck", a double-ended queue), which is O(1) at both ends:

```pycon
>>> from collections import deque
>>> q = deque()
>>> q.append("A1"); q.append("B1"); q.append("C1")
>>> q.popleft()
'A1'
>>> q[0]
'B1'
>>> len(q)
2
```

### 3. Hash tables: how a dict is O(1)

A dict is a **hash table**: an array of buckets. To store `d["AAPL"] = 189.5`, Python computes `hash("AAPL")` (a big integer that is always the same for the same value), reduces it to a bucket number, and puts the pair there. A lookup recomputes the hash and jumps straight to that bucket, so it doesn't scan.

- A **collision** is two keys landing in the same bucket. Python then probes other buckets in a fixed pattern. With a good hash function collisions are rare, so lookups stay O(1) on average (O(n) in a pathological worst case).
- When the table gets about two-thirds full, Python **resizes**: it allocates a bigger array and reinserts everything. Like list growth, that's rare, so inserts are amortized O(1).
- Keys must be **hashable**: their hash can never change. That's why a list can't be a dict key or set member but a tuple can.

A `set` is the same structure with keys only.

### 4. Combining structures

Real systems combine structures to get each operation fast. A price level needs "who's first?" (a queue) **and** "cancel order B1" (a lookup by ID). A deque alone makes cancel O(n), since you'd scan for B1. A dict alone doesn't record arrival order explicitly. Use **both**: the deque holds arrival order, the dict maps ID → order. To cancel, find the order through the dict in O(1) and mark it inactive; the queue skips inactive orders when they reach the front. That trick is called **lazy deletion**.

**Common mistakes today:** using `list.pop(0)` as a queue; putting a list in a set (`TypeError: unhashable type: 'list'`); removing items from a list while looping over it.

## Worked example

Type this into `lessons/lesson11/worked.py`. A stack checks that order-entry brackets are balanced.

```python
# Lesson 11 worked example: a stack checks bracket nesting.
def nesting_depth(text):
    stack = []
    deepest = 0
    for ch in text:
        if ch == "(":
            stack.append(ch)
            deepest = max(deepest, len(stack))
        elif ch == ")":
            if not stack:
                return -1          # a ")" with nothing open
            stack.pop()
    if stack:
        return -1                  # something never closed
    return deepest


print(nesting_depth("(a(b)(c(d)))"))
print(nesting_depth("(()"))
print(nesting_depth("x"))
```

Expected output:

```
3
-1
0
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson11/price_level.py
**A FIFO price level with O(1) cancels.** All orders here rest at the same price, $100.00. Incoming sells fill them in arrival order; any order can be cancelled by its ID.

Starter code:

```python
"""Lesson 11 lab: one price level of an order book."""
from collections import deque
from dataclasses import dataclass


@dataclass
class Order:
    order_id: str
    trader: str
    qty: int
    active: bool = True


class PriceLevel:
    def __init__(self, price):
        self.price = price
        self.queue = deque()    # arrival order
        self.by_id = {}         # order_id -> Order, live orders only

    def add(self, order):
        # TODO 1: append to the queue and store in by_id
        ...

    def cancel(self, order_id):
        """Return True if a live order was cancelled, False if the ID is unknown."""
        # TODO 2: pop it from by_id (dict.pop(key, None) returns None if missing),
        #         mark it inactive, and return True; leave it in the queue (lazy deletion)
        ...

    def total_qty(self):
        return sum(o.qty for o in self.by_id.values())

    def fill(self, qty):
        """Fill up to qty against the front of the queue. Return [(order_id, filled_qty), ...]."""
        fills = []
        # TODO 3: while qty > 0 and the queue isn't empty:
        #           look at the front order (self.queue[0]);
        #           if it's inactive, popleft it and continue;
        #           take = min(qty, its qty); reduce both; record (order_id, take);
        #           if the order is used up, popleft it and delete it from by_id
        ...
        return fills


level = PriceLevel(100.00)
level.add(Order("A1", "alice", 100))
level.add(Order("B1", "bob", 50))
level.add(Order("C1", "carol", 200))
print("resting:", level.total_qty())
print("cancel B1:", level.cancel("B1"))
print("cancel B1 again:", level.cancel("B1"))
print("fills:", level.fill(120))
print("resting:", level.total_qty(), [(o.order_id, o.qty) for o in level.by_id.values()])
print("fills:", level.fill(500))
print("resting:", level.total_qty())
```

Expected output when every TODO is done:

```
resting: 350
cancel B1: True
cancel B1 again: False
fills: [('A1', 100), ('C1', 20)]
resting: 180 [('C1', 180)]
fills: [('C1', 180)]
resting: 0
```

Notice that bob's cancelled order is skipped: carol's order fills after alice's, as if bob had never been there. The second fill asks for 500 but only 180 rests, so it fills 180 and stops.

:::hint
TODO 2: `order = self.by_id.pop(order_id, None)`, then `if order is None: return False`.
:::

:::hint
TODO 3: write the inactive case first: `front = self.queue[0]`, `if not front.active: self.queue.popleft(); continue`. `continue` jumps back to the top of the `while`.
:::

:::hint
If `fills` shows `('B1', 50)`, your cancel isn't setting `active = False`, or the fill loop isn't checking it.
:::
:::

```bash
git add lessons/lesson11
git commit -m "Lesson 11: stacks, queues, hash tables; FIFO price level lab"
git push
```

## Check yourself

1. Why is `deque.popleft()` O(1) while `list.pop(0)` is O(n)?
2. Why can a tuple be a dict key but a list can't?
3. In the lab, what would cancel cost without the `by_id` dict?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 1% is 18.4, so 2.5% is 2.5 × 18.4 = **46**.
2. 35 × 6 = 210 with three decimal places: **0.21**.

**Conditional probability**

1. Sums of 8: (2,6), (3,5), (4,4), (5,3), (6,2), which are 5 equally likely outcomes. Two contain a 3: 2/5 = **0.4**.
2. Gold can come from A (probability 1/2 × 1 = 1/2) or from B (1/2 × 1/2 = 1/4). Given gold, P(box A) = (1/2) / (3/4) = 2/3 ≈ **0.667**, and in box A the other coin is gold.

**Make a market**

1. Start at 10.5 with a width of 1–2 (for example 9.5 @ 11.5). If someone who saw a die is eager to buy, they probably saw a high number, so **raise your quote and widen it**. One die moves the expected sum by up to ±2.5 (a 6 makes it 6 + 7 = 13), so something like 11 @ 14 protects you. This is **adverse selection**: the people keenest to trade with you often know something.

**Confidence intervals**

1. **1929** (October 29, 1929).
2. **212 °F** (212 °F (100 °C)).
:::

:::reveal Check-yourself answers
1. A deque keeps both ends free to change, so removing the first item doesn't move the others. A list must shift every remaining item one slot left.
2. A key's hash must never change. A tuple can't be modified, so its hash is stable; a list can change, so Python refuses to hash it.
3. O(n): you'd scan the queue to find the ID. With the dict it's O(1).
:::
