# Lesson 14 · Graphs and currency arbitrage

**Goal:** model connections (currencies, routes, dependencies) as a graph, search it with BFS and DFS, and use Bellman-Ford to find a loop of currency trades that turns $1 into more than $1.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: adjacency lists, BFS, DFS, Bellman-Ford and negative cycles | 15 |
| Worked example | 5 |
| Practice problems | 12 |
| Lab: detect an FX arbitrage loop | 18 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 1 / 0.8 = ?
2. A price goes up 20%, then down 20%. What is the total percent change?

**Conditional probability (4 min).**

1. Three cards: one red on both sides, one white on both sides, one red on one side and white on the other. You draw one at random and see a red side. What is the probability the other side is red?
2. You flip a fair coin twice. Given that at least one flip is heads, what is the probability the first flip is heads?

**Make a market (2 min).**

1. Quote a market on the **number of distinct values** showing when you roll 3 dice (1, 2 or 3).

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many miles long is the California coastline?
2. In what year was the Chicago Board Options Exchange (CBOE) founded?

:::drill

## Concept

### 1. Graphs and adjacency lists

A **graph** is a set of **nodes** (also called vertices) joined by **edges**. Edges can be **directed** (USD → EUR has its own rate, different from EUR → USD) and **weighted** (each edge carries a number). Store a graph as an **adjacency list**: a dict from each node to its neighbors.

```python
graph = {
    "USD": ["EUR", "JPY"],
    "EUR": ["USD", "GBP"],
    "JPY": ["USD"],
    "GBP": ["EUR"],
}
```

For weighted edges, store `(neighbor, weight)` pairs, or keep a flat list of `(from, to, weight)` edges, which Bellman-Ford uses.

### 2. BFS: explore in rings

**Breadth-first search** visits the start, then everything 1 step away, then everything 2 steps away, and so on. It uses a FIFO queue (your `deque` from Lesson 11) and a `seen` set so nothing is visited twice. Because it goes ring by ring, BFS finds the **shortest path in steps** in an unweighted graph. It's O(V + E): each node and edge is handled once (V nodes, E edges).

```python
from collections import deque

def steps_from(graph, start):
    dist = {start: 0}
    q = deque([start])
    while q:
        node = q.popleft()
        for nxt in graph[node]:
            if nxt not in dist:          # dist doubles as the seen set
                dist[nxt] = dist[node] + 1
                q.append(nxt)
    return dist
```

### 3. DFS: go deep first

**Depth-first search** follows one path as far as it can, then backs up. Write it with recursion or a stack. DFS doesn't find shortest paths, but it's the tool for **cycles**: in a directed graph, if DFS reaches a node that is still **on the current path**, you've found a loop. Track three states per node: unvisited, in progress (on the path), done.

### 4. Bellman-Ford and arbitrage

**Arbitrage** is a loop of trades that ends with more than you started: USD → EUR → GBP → USD turning $1 into $1.002. A loop is profitable when the **product** of its rates is > 1.

Shortest-path algorithms add weights; they don't multiply. Logarithms turn products into sums: log(a × b × c) = log a + log b + log c. So weight each edge by **−log(rate)**:

- product of rates > 1 ⟺ sum of log(rate) > 0 ⟺ sum of −log(rate) < 0.

A profitable loop becomes a **negative cycle**: a loop whose weights add up to less than zero.

**Bellman-Ford** finds shortest paths when weights can be negative. Start every distance at 0, then **relax** every edge V − 1 times: for an edge a → b with weight w, if `dist[a] + w < dist[b]`, improve `dist[b]` and remember `prev[b] = a`. After V − 1 passes, all shortest paths are final, unless there's a negative cycle. So run one more pass: **if anything still improves, a negative cycle exists.** That's O(V × E).

To recover the loop, start from a node that improved in the last pass and follow `prev` V times (that guarantees you're inside the cycle), then follow `prev` until you come back around.

**Common mistakes today:** forgetting the `seen` set (BFS loops forever on a cycle); using DFS when you need shortest steps; weighting by `log(rate)` instead of `−log(rate)` (that finds the *worst* loop); comparing floats with no tolerance, so rounding noise looks like a tiny arbitrage.

## Worked example

Type this into `lessons/lesson14/worked.py`.

```python
# Lesson 14 worked example: BFS distances and a cycle check.
from collections import deque

routes = {"SFO": ["ORD", "LAX"], "LAX": ["JFK"], "ORD": ["JFK", "BOS"], "JFK": ["LHR"], "BOS": [], "LHR": []}


def steps_from(graph, start):
    dist = {start: 0}
    q = deque([start])
    while q:
        node = q.popleft()
        for nxt in graph[node]:
            if nxt not in dist:
                dist[nxt] = dist[node] + 1
                q.append(nxt)
    return dist


def has_cycle(graph):
    state = {}                      # missing = unvisited, 1 = on path, 2 = done

    def visit(node):
        state[node] = 1
        for nxt in graph[node]:
            if state.get(nxt) == 1:
                return True
            if nxt not in state and visit(nxt):
                return True
        state[node] = 2
        return False

    return any(node not in state and visit(node) for node in graph)


print(steps_from(routes, "SFO"))
print(has_cycle(routes))
routes["LHR"].append("SFO")
print(has_cycle(routes))
```

Expected output:

```
{'SFO': 0, 'ORD': 1, 'LAX': 1, 'JFK': 2, 'BOS': 2, 'LHR': 3}
False
True
```

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson14/arbitrage.py
**Find an FX arbitrage loop.** The rates below contain one arbitrage. Find it with Bellman-Ford, print the loop and its profit, then fix the mispriced rates and confirm the arbitrage is gone.

Starter code:

```python
"""Lesson 14 lab: FX arbitrage as a negative cycle."""
import math

rates = {
    ("USD", "EUR"): 0.92, ("EUR", "USD"): 1.085,
    ("USD", "JPY"): 151.0, ("JPY", "USD"): 0.00661,
    ("EUR", "JPY"): 164.8, ("JPY", "EUR"): 0.00605,
    ("USD", "GBP"): 0.79, ("GBP", "USD"): 1.264,
    ("GBP", "JPY"): 191.9, ("JPY", "GBP"): 0.00521,
    ("EUR", "GBP"): 0.858, ("GBP", "EUR"): 1.163,
}


def build_edges(rates):
    """[(from, to, -log(rate)), ...]"""
    # TODO 1
    ...


def find_arbitrage(currencies, edges):
    """Return a loop like ['GBP', 'JPY', 'USD', 'GBP'], or None."""
    dist = {c: 0.0 for c in currencies}
    prev = {c: None for c in currencies}
    last = None
    for _ in range(len(currencies)):         # V passes: V - 1 to settle, 1 to detect
        last = None
        # TODO 2: relax every edge; if dist[a] + w < dist[b] - 1e-12, update dist[b],
        #         set prev[b] = a, and set last = b
        ...
    if last is None:
        return None
    # TODO 3: walk x = prev[x] len(currencies) times starting from last (to land inside
    #         the cycle), then collect nodes by following prev until you return to x;
    #         add x again at the end and reverse the list so it reads in trade order
    ...


def loop_profit(cycle, rates):
    """Multiply the rates around the loop: 1 unit of cycle[0] becomes this much."""
    # TODO 4: zip(cycle, cycle[1:]) gives each consecutive pair
    ...


currencies = sorted({c for pair in rates for c in pair})
print("currencies:", currencies)
for (a, b), r in sorted(rates.items())[:3]:
    print(f"{a}->{b} rate {r} weight {-math.log(r):.4f}")
cycle = find_arbitrage(currencies, build_edges(rates))
print("arbitrage loop:", " -> ".join(cycle))
m = loop_profit(cycle, rates)
print(f"1,000,000 {cycle[0]} becomes {1_000_000 * m:,.2f} {cycle[0]} ({(m - 1) * 10000:.1f} bps)")

fair = dict(rates)
fair[("USD", "JPY")] = 150.0
fair[("GBP", "JPY")] = 189.0
fair[("EUR", "JPY")] = 162.0
print("after fixing JPY rates:", find_arbitrage(currencies, build_edges(fair)))
```

Expected output when every TODO is done:

```
currencies: ['EUR', 'GBP', 'JPY', 'USD']
EUR->GBP rate 0.858 weight 0.1532
EUR->JPY rate 164.8 weight -5.1047
EUR->USD rate 1.085 weight -0.0816
arbitrage loop: GBP -> JPY -> USD -> GBP
1,000,000 GBP becomes 1,002,082.61 GBP (20.8 bps)
after fixing JPY rates: None
```

Check the loop by hand: 191.9 × 0.00661 × 0.79 ≈ 1.00208. In real markets an edge like this lasts milliseconds and the fees often eat it, which is why speed matters.

:::hint
TODO 1: `return [(a, b, -math.log(r)) for (a, b), r in rates.items()]`.
:::

:::hint
TODO 3: after the walk, `cycle = [x]`, `y = prev[x]`, `while y != x: cycle.append(y); y = prev[y]`. Then `cycle.append(x)` and `cycle.reverse()`. `prev` points backward, so the list comes out in reverse trade order.
:::

:::hint
If you find a "loop" on the fair rates, your comparison has no tolerance: rounding noise of about 1e-16 is being treated as profit. Keep the `- 1e-12`.
:::
:::

```bash
git add lessons/lesson14
git commit -m "Lesson 14: graphs; Bellman-Ford FX arbitrage lab"
git push
```

## Check yourself

1. Why does BFS find the shortest path in steps, but DFS doesn't?
2. Why weight edges by −log(rate) instead of the rate itself?
3. How does Bellman-Ford know a negative cycle exists?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 0.8 = 4/5, so 1 / 0.8 = 5/4 = **1.25**.
2. 1.2 × 0.8 = 0.96: a **4% loss**, not zero.

**Conditional probability**

1. There are 3 red sides, equally likely to be the one you see. Two are on the red-red card, so **2/3 ≈ 0.667**. (The tempting answer 1/2 counts cards instead of sides.)
2. "At least one head" leaves HH, HT, TH. The first flip is heads in two of them: **2/3 ≈ 0.667**.

**Make a market**

1. All different: 6 × 5 × 4 / 216 = 120/216. All the same: 6/216. Exactly two distinct values: 90/216. Expected value = (1 × 6 + 2 × 90 + 3 × 120) / 216 = 546/216 ≈ **2.53**. A market like **2.4 @ 2.7** works.

**Confidence intervals**

1. **840 miles** (NOAA general coastline length).
2. **1973** (April 26, 1973).
:::

:::reveal Check-yourself answers
1. BFS reaches every node at distance k before any node at distance k + 1, so the first time it reaches a node is by a shortest route. DFS can wander down a long path and reach a node that way first.
2. Shortest-path algorithms add weights, and a loop's profit is a product. Logs turn the product into a sum, and the minus sign turns "product > 1" into "sum < 0", a negative cycle.
3. Without negative cycles, all distances are final after V − 1 passes. If an extra pass still improves a distance, some loop keeps lowering the total, so a negative cycle exists.
:::
