# Lesson 21 · Probability I: expected value, conditioning, Bayes

**Goal:** solve the probability puzzles trading interviews and competitions are built on: count cleanly, condition correctly, update with Bayes, and reach for **linearity of expectation**, the single most useful trick. Then check your paper answers by simulation.

## Today's plan

| Part | Minutes |
|---|---|
| Drill | 10 |
| Concept: sample spaces and counting, conditioning, Bayes, linearity, first-step analysis | 15 |
| Worked example | 5 |
| Practice problems: 5 timed puzzles | 15 |
| Lab: Monty Hall, rolls until a 6, two envelopes | 15 |

## Drill

**Mental math (4 min).** One round of Zetamac with the larger ranges. Then by hand:

1. 7/8 and 13/16 as decimals?
2. √3 and √30 (2 places)?
3. 1.05³ (3 places)?

**Expected value (4 min).**

1. You flip a coin until you get heads. What is the expected number of flips?
2. You pay $1 to roll a die and win the face value in dollars, but a 1 pays nothing. What is your expected profit per game?

**Hidden-card market (2 min).** 5 rounds with a friend: the card is from 1–10 and **neither** of you looks. You make the market, they trade, then you may buy or sell one more unit at **their** market. Who has the edge?

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many teeth does an adult human normally have (including wisdom teeth)?
2. In what year did the first US ETF (SPY) begin trading?

:::drill

## Concept

### 1. Sample spaces and counting

Start every problem by writing down the **sample space**: all the equally likely outcomes. Then probability = favorable / total. The counting tools:

- **Product rule:** k independent choices with n₁, n₂, … options give n₁ × n₂ × … outcomes. Three dice: 6³ = 216.
- **Permutations:** order n distinct things in n! ways.
- **Combinations:** choose k of n, ignoring order: C(n, k) = n! / (k!(n − k)!). In Python, `math.comb(52, 5)`.

**Complements** save time: P(at least one 6 in 4 rolls) = 1 − P(no 6) = 1 − (5/6)⁴.

### 2. Conditioning and Bayes

P(A | B) = P(A and B) / P(B): shrink the world to where B happened. **Bayes' rule** flips a condition around:

P(H | E) = P(E | H) · P(H) / P(E)

Read it as: **posterior ∝ likelihood × prior**. In practice, use counts: imagine 1,000 cases, split by the hypothesis, then by the evidence, and read the answer off the table (as in the Lesson 15 drill). Most errors come from ignoring the prior (the **base rate**).

### 3. Linearity of expectation

E[X + Y] = E[X] + E[Y], **always**, even when X and Y depend on each other. To find the expected number of something, write it as a sum of **indicator** variables (1 if an event happens, 0 if not) and add up their probabilities:

> Expected number of fixed points in a random shuffle of n cards: card i stays in place with probability 1/n; there are n cards; so the answer is n × 1/n = **1**, for every n.

You never had to work out the full, messy distribution.

### 4. First-step analysis

For "how long until…" problems, condition on the **first step** and write an equation. Expected flips until heads, E:

E = 1 + (1/2)·0 + (1/2)·E  ⟹  E = 2

You spend one flip; half the time you're done, and half the time you're back where you started. For "two heads in a row" you need a state for "just saw an H". The worked example does it.

**Common mistakes today:** treating outcomes as equally likely when they aren't (the sum of 2 dice); ignoring the base rate; double-counting "at least one"; assuming independence without checking.

## Worked example

Expected flips to get **two heads in a row**, by first-step analysis, then by simulation. Type this into `lessons/lesson21/worked.py`.

Let E₀ be the expected flips from scratch and E₁ the expected flips after one head:

- E₁ = 1 + ½·0 + ½·E₀ (flip: an H finishes it, a T sends you back to the start)
- E₀ = 1 + ½·E₁ + ½·E₀

Substituting: E₀ = 1 + ½(1 + ½E₀) + ½E₀ ⟹ E₀ = 1.5 + 0.75E₀ ⟹ **E₀ = 6**.

```python
# Lesson 21 worked example: flips until HH, checked by simulation.
import random

random.seed(1)


def flips_until_hh():
    flips = 0
    streak = 0
    while streak < 2:
        flips += 1
        if random.random() < 0.5:
            streak += 1
        else:
            streak = 0
    return flips


n = 100_000
print(sum(flips_until_hh() for _ in range(n)) / n)
```

Expected output:

```
6.00659
```

## Practice problems

**Timed: 3 minutes per problem, on paper first.** Write the exact answer as a Python number (`7 / 16` is fine) and Check. The answers stay hidden until you pass. These are classic puzzles in the style of the Green Book's probability chapter. Afterwards, do the book's own chapter problems under the same 3-minute rule.

:::problems practice

## Lab

:::lab lessons/lesson21/simulate.py
**Paper first, then simulate.** For each puzzle, write your paper answer at the top of the file as a comment **before** running anything. Then check it.

1. **Monty Hall.** A car is behind one of 3 doors. You pick one; the host, who knows where the car is, opens a different door with a goat. Should you switch?
2. **Rolls until a 6.** Expected number of rolls of a die to see a 6.
3. **Two envelopes.** One envelope has twice as much money as the other. You open one and see an amount. "The other is equally likely to be double or half, so switching gains 25% on average." Where is the flaw? Simulate with amounts x and 2x, where x is chosen from {10, 20, 40, 80}.

Starter code:

```python
"""Lesson 21 lab: check paper answers by simulation."""
import random

random.seed(21)
N = 200_000


def monty(switch):
    car = random.randrange(3)
    pick = random.randrange(3)
    # TODO 1: the host opens a door that is neither your pick nor the car
    #         (random.choice from a list comprehension); if switch, move your
    #         pick to the remaining closed door; return whether you win
    ...


stay = sum(monty(False) for _ in range(N)) / N
swap = sum(monty(True) for _ in range(N)) / N
print(f"Monty Hall: stay {stay:.4f}  switch {swap:.4f}  (paper: 1/3 and 2/3)")


def rolls_until_six():
    # TODO 2: count rolls of random.randint(1, 6) until a 6
    ...


avg = sum(rolls_until_six() for _ in range(N)) / N
print(f"rolls until a 6: {avg:.3f}  (paper: 6)")


def envelopes(switch):
    x = random.choice([10, 20, 40, 80])
    pair = [x, 2 * x]
    random.shuffle(pair)
    mine, other = pair
    # TODO 3: return the other envelope if switch, else mine
    ...


keep = sum(envelopes(False) for _ in range(N)) / N
swap_env = sum(envelopes(True) for _ in range(N)) / N
print(f"two envelopes: keep {keep:.2f}  always switch {swap_env:.2f}  (paper: equal, 56.25)")
```

Expected output when every TODO is done:

```
Monty Hall: stay 0.3344  switch 0.6661  (paper: 1/3 and 2/3)
rolls until a 6: 5.984  (paper: 6)
two envelopes: keep 56.32  always switch 56.11  (paper: equal, 56.25)
```

The simulated numbers wobble around the exact ones by about 0.001–0.01: that's sampling noise with 200,000 runs. Keeping and always switching are equal. The paradox's flaw is assuming "double or half, 50/50" whatever amount you see. With a real distribution of amounts, seeing 160 means the other envelope is certainly 80, and seeing 10 means it's certainly 20.

:::hint
TODO 1: `opened = random.choice([d for d in range(3) if d != pick and d != car])`. To switch, `pick = next(d for d in range(3) if d != pick and d != opened)`. `next(...)` takes the first item from a generator.
:::

:::hint
TODO 2: a `while True:` loop with a counter, returning when the roll is 6.
:::

:::hint
If your random numbers are consumed in a different order (e.g. you roll before choosing), your simulated numbers won't match the expected output exactly, but they should still be close to the paper answers. That's fine.
:::
:::

```bash
git add lessons/lesson21
git commit -m "Lesson 21: probability I; simulation checks"
git push
```

## Check yourself

1. State linearity of expectation. Does it need independence?
2. In Bayes' rule, what are the prior and the likelihood?
3. Why does switching win 2/3 of the time in Monty Hall?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
**Mental math**

1. 7/8 = **0.875**; 13/16 = **0.8125**.
2. √3 ≈ **1.73**; √30 ≈ **5.48**.
3. 1.05² = 1.1025, × 1.05 = **1.158** (1.157625).

**Expected value**

1. **2** (1/p with p = 1/2).
2. Winnings average (0 + 2 + 3 + 4 + 5 + 6) / 6 = 20/6 ≈ 3.33, minus the $1: **+$2.33** per game.

**Hidden-card market**

Nobody has information, so fair value is 5.5 for both of you. Whoever quotes gives the other side a free choice ("option"), but with no information that option is worth nothing on average; the edge comes from bad quotes. If either market is off-center, the other player wins by trading against it.

**Confidence intervals**

1. **32 teeth** (32 permanent teeth).
2. **1993** (January 22, 1993).
:::

:::reveal Check-yourself answers
1. E[X + Y] = E[X] + E[Y] for any random variables. No independence needed. That's why it's so powerful.
2. The prior is P(H), your belief before the evidence. The likelihood is P(E | H), how probable the evidence is if H is true.
3. Your first pick is right 1/3 of the time. The host's choice is forced to reveal a goat, so when your pick was wrong (2/3), the remaining door must have the car.
:::
