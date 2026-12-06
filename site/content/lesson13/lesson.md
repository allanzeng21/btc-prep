# Lesson 13 · Heaps and the order book

**Goal:** use a heap to answer "what's the best price right now?" in O(1) and keep it current in O(log n) per order. Heaps sit at the core of every order book and of several standard interview questions.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: trees in brief, heaps, heapq, priority queues, lazy deletion | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: best bid / best ask with two heaps and lazy cancels | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. A position worth $48,000 falls 3.5%. How many dollars did it lose?
2. 1.06 × 1.06 = ?

**Conditional probability (4 min).**

1. You draw 2 cards from a deck. Given that the first is a heart, what is the probability the second is also a heart?
2. 30% of a desk's trades are made by algorithm A, which wins 60% of the time; the rest by algorithm B, which wins 45% of the time. A random trade won. What is the probability it came from A?

**Make a market (2 min).**

1. Quote a market on the **maximum** of 3 dice. (*Hint:* P(max ≤ k) = (k/6)³.)

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many seconds are in one day?
2. In what year was the Black-Scholes options pricing paper published?

:::drill

## Concept

### 1. Trees, briefly

A **binary tree** is a set of **nodes**, each with up to two children (left and right). The top node is the **root**. A tree with n nodes, filled level by level, has about log₂ n levels, so walking from the root to the bottom takes O(log n) steps. That's the source of every log n in today's lesson.

### 2. Heaps

A **min-heap** is a binary tree where every parent is ≤ its children. So the smallest item is always the root.

```
          1
        /   \
       3     2
      / \   /
     7   4 5
```

- **Peek at the smallest:** look at the root, O(1).
- **Push:** put the new item at the bottom, then swap it up while it's smaller than its parent: O(log n).
- **Pop the smallest:** move the last item to the root, then swap it down with its smaller child until it's in place: O(log n).

A heap is **not** sorted: 4 sits below 3, but 2 is on the other side. It keeps only the guarantee you need, which makes it cheaper than sorting.

Python stores the heap as a plain list (children of index `i` are at `2i + 1` and `2i + 2`) and gives you functions in `heapq`:

```pycon
>>> import heapq
>>> h = []
>>> for x in [5, 1, 8, 3]:
...     heapq.heappush(h, x)
...
>>> h[0]
1
>>> heapq.heappop(h)
1
>>> heapq.heappop(h)
3
>>> heapq.nlargest(2, [5, 1, 8, 3])
[8, 5]
```

### 3. Max-heaps and priority queues

`heapq` only does **min**-heaps. For a max-heap (best bid = highest price), push the **negative**: the smallest `-price` is the largest price. Push **tuples** to attach data: tuples compare item by item, so `(-99.75, "b2")` orders by price first and order ID second.

```pycon
>>> bids = []
>>> heapq.heappush(bids, (-99.50, "b1"))
>>> heapq.heappush(bids, (-99.75, "b2"))
>>> -bids[0][0], bids[0][1]
(99.75, 'b2')
```

A heap used this way is a **priority queue**: "always give me the most urgent item next". Schedulers, simulations and order books all use one.

### 4. Lazy deletion

Removing an item from the **middle** of a heap is awkward and O(n) to find. So, as in Lesson 11, don't remove it: delete the order from a `live` dict, and when a dead order reaches the top of the heap, pop it and look again. Each order is popped at most once, so the extra work averages out. The cost is memory: dead entries sit in the heap until they surface.

**Common mistakes today:** treating `h` as sorted (only `h[0]` is guaranteed); forgetting the minus sign on the way **out** of a max-heap; pushing tuples whose second item can't be compared (two equal prices followed by dicts raises `TypeError`).

## Worked example

Type this into `lessons/lesson13/worked.py`. It merges sorted tick streams with a heap, which is the O(n log k) method promised in Lesson 12.

```python
# Lesson 13 worked example: merge k sorted streams with a heap.
import heapq

streams = [[(1, "NYSE"), (4, "NYSE")], [(2, "ARCA")], [(3, "BATS"), (5, "BATS")]]

heap = []
for s, stream in enumerate(streams):
    if stream:
        heapq.heappush(heap, (stream[0][0], s, 0))   # (time, which stream, index in it)

while heap:
    time, s, i = heapq.heappop(heap)
    print(time, streams[s][i][1])
    if i + 1 < len(streams[s]):
        heapq.heappush(heap, (streams[s][i + 1][0], s, i + 1))
```

Expected output:

```
1 NYSE
2 ARCA
3 BATS
4 NYSE
5 BATS
```

The heap never holds more than one tick per stream, so each push and pop costs O(log k) for k streams.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson13/top_of_book.py
**Best bid and best ask with two heaps.** Bids go in a max-heap (via negative prices), asks in a min-heap. Cancels use lazy deletion. The **spread** is best ask − best bid.

Starter code:

```python
"""Lesson 13 lab: top of book with heaps and lazy deletion."""
import heapq


class TopOfBook:
    def __init__(self):
        self.bids = []       # (-price, order_id): a max-heap by price
        self.asks = []       # (price, order_id): a min-heap
        self.live = {}       # order_id -> (side, price), live orders only

    def add(self, order_id, side, price):
        # TODO 1: record it in live, then push onto the right heap
        ...

    def cancel(self, order_id):
        """True if a live order was cancelled; False if unknown or already gone."""
        # TODO 2: remove from live only (lazy deletion)
        ...

    def _clean(self, heap):
        # TODO 3: while the heap's top order isn't live, pop it
        ...

    def best_bid(self):
        # TODO 4: clean the bids, then return the top price (undo the minus), or None
        ...

    def best_ask(self):
        # TODO 5: the same for asks
        ...

    def show(self, label):
        bid, ask = self.best_bid(), self.best_ask()
        spread = None if bid is None or ask is None else round(ask - bid, 2)
        print(f"{label:<22} bid {bid}  ask {ask}  spread {spread}")


book = TopOfBook()
book.show("empty")
book.add("b1", "BUY", 99.50)
book.add("b2", "BUY", 99.75)
book.add("a1", "SELL", 100.25)
book.add("a2", "SELL", 100.10)
book.add("b3", "BUY", 99.60)
book.show("after adds")
book.cancel("b2")
book.show("cancel b2")
book.cancel("a2")
book.cancel("a1")
book.show("cancel a2, a1")
print("cancel a1 again:", book.cancel("a1"))
print("heap sizes:", len(book.bids), len(book.asks))
```

Expected output when every TODO is done:

```
empty                  bid None  ask None  spread None
after adds             bid 99.75  ask 100.1  spread 0.35
cancel b2              bid 99.6  ask 100.1  spread 0.5
cancel a2, a1          bid 99.6  ask None  spread None
cancel a1 again: False
heap sizes: 2 0
```

The last line shows lazy deletion at work: the bid heap holds 2 entries (b1 and b3), because the cancelled b2 was popped when it surfaced. Every cancelled ask surfaced, so the ask heap is empty.

:::hint
TODO 3: `while heap and heap[0][1] not in self.live: heapq.heappop(heap)`. `heap[0][1]` is the order ID of the top entry.
:::

:::hint
TODO 4: `return -self.bids[0][0] if self.bids else None`. That's a one-line if/else, called a **conditional expression**.
:::

:::hint
If the bid after cancelling b2 still shows 99.75, `best_bid` isn't calling `_clean` first.
:::
:::

```bash
git add lessons/lesson13
git commit -m "Lesson 13: heaps; top-of-book lab with lazy deletion"
git push
```

## Check yourself

1. In a min-heap, which item is guaranteed to be at `h[0]`? Is `h[1]` guaranteed to be the second smallest?
2. How do you get a max-heap out of `heapq`?
3. What does lazy deletion trade away to make cancels cheap?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 1% is 480, so 3.5% is 3 × 480 + 240 = **$1,680**.
2. (1 + 0.06)² = 1 + 0.12 + 0.0036 = **1.1236**.

**Conditional probability**

1. 12 hearts are left among 51 cards: 12/51 ≈ **0.235**.
2. P(A and win) = 0.3 × 0.6 = 0.18. P(B and win) = 0.7 × 0.45 = 0.315. P(A | win) = 0.18 / 0.495 ≈ **0.364**.

**Make a market**

1. P(max = k) = (k³ − (k−1)³) / 216: 1, 7, 19, 37, 61, 91 out of 216 for k = 1..6. The expected max = (1 + 14 + 57 + 148 + 305 + 546) / 216 = 1071 / 216 ≈ **4.96**. A market like **4.5 @ 5.5** is reasonable: the max is usually 5 or 6.

**Confidence intervals**

1. **86,400 seconds** (24 × 60 × 60).
2. **1973** (Fischer Black and Myron Scholes, 1973).
:::

:::reveal Check-yourself answers
1. The smallest item. No: `h[1]` and `h[2]` are both children of the root, and either could hold the second smallest.
2. Push negated keys (`-price`) and negate again when reading them out.
3. Memory, and some delayed work: dead entries stay in the heap until they reach the top and get popped.
:::
