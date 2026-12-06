# Lesson 40 · Full mock competition + review

**Goal:** a full dress rehearsal under competition conditions. Run a timed mock with every part of the event: a mental-math and probability sprint, a research sprint, the bot scored on **seeds it has never seen**, and a live case round. Then a final review and your **competition-day checklist**.

## Today's plan

| Part | Minutes |
|---|---|
| Drill (Green Book set, 3 min each) | 10 |
| Concept: how the mock runs, and the scorecard | 5 |
| Worked example | 5 |
| Practice problems | 10 |
| Mock block 1: mental math and probability sprint | 15 |
| Mock block 2: research sprint | 45 |
| Mock block 3: bot scorecard (lab) | 20 |
| Mock block 4: live case round with partners | 20 |
| Review and checklist | 20 |

## Drill

1. (3 min) Two dice: what's the probability the product is even?
2. (3 min) You flip a fair coin until you see two heads in a row. Expected number of flips?
3. (3 min) Market-making round: 3-dice sum, with a partner who knows one die. Record P&L.

**Confidence intervals (1 min).** Give a 90% range for each.

1. How many weeks are in a standard 365-day year (to 1 decimal)?
2. How many miles is the driving distance from Berkeley, CA to Los Angeles, CA?

:::drill

## Concept

### How the mock runs

Treat it as the real thing: phone away, a timer for each block, no looking up answers. You may use the code you've written (`lessons/helpers.py`, your Lesson 33–39 files). That's the point of having built them.

1. **Sprint (15 min):** two 2-minute Zetamac rounds, then the Green Book problems you missed in earlier drills, re-solved at speed. Log the scores on this site's Drills page.
2. **Research sprint (45 min):** redo Checkpoint 3's `research_data.csv` (Lesson 24) **from scratch, using only your helpers**. You already know what's planted, so the test is speed: aim to clean the data, find both relationships and write the half-page answer in 45 minutes.
3. **Bot scorecard (20 min):** the lab below. Your Lesson 35 bot on held-out seeds and three regimes.
4. **Live case round (20 min):** Lesson 39's news round with partners.

### The scorecard

A bot is only "ready" if it holds up on seeds you **never tuned on**, in harsher conditions than you tested, and **never breaks the risk rule**. A higher mean that breaches a drawdown limit once is worse than a smaller, steady one: in a competition a breach can disqualify you, or wipe out a day.

**Common mistakes on the day:** changing code without rerunning the tests; trading before reading the rules on limits and scoring; chasing a loss; spending the research time cleaning instead of answering.

## Worked example

A drawdown check on one P&L path. Type this into `lessons/lesson40/worked.py`.

```python
# Lesson 40 worked example: max drawdown along a P&L path.
path = [0, 120, 80, 200, 50, 90, 260, 150]
peak, max_dd = path[0], 0
for x in path:
    peak = max(peak, x)
    max_dd = max(max_dd, peak - x)
print(f"final {path[-1]}, peak {peak}, max drawdown {max_dd}")
```

Expected output:

```
final 150, peak 260, max drawdown 150
```

The worst drop was from 200 to 50, before the path reached its peak of 260.

## Practice problems

:::problems practice

## Lab

:::lab lessons/lesson40/final.py
**The final bot scorecard.** Your Lesson 34 and 35 bots on **20 held-out seeds** (100–119; you tuned on 0–19) in three regimes: calm, the Lesson 35 "tough" market, and a **harsh** one with twice the informed flow and twice the jumps. The risk rule: max drawdown of at most 1,500 in every run.

Starter code:

```python
"""Lesson 40 lab: the final bot scorecard on seeds you have never tuned on."""
import statistics
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "lesson35"))
from bot_v2 import MarketMakerV2, run
from mm_bot import MarketMaker

REGIMES = {
    "calm": {},
    "tough": {"informed_share": 0.10, "jump_prob": 0.002},
    "harsh": {"informed_share": 0.20, "jump_prob": 0.004},
}
HELD_OUT = range(100, 120)      # never used for tuning
DD_LIMIT = 1500                 # the competition-style risk rule: max drawdown per run


def scorecard(name, bot_class, **kw):
    print(name)
    passed = True
    for regime, ex in REGIMES.items():
        bots = [run(s, bot_class=bot_class, exchange_kw=ex, **kw) for s in HELD_OUT]
        # TODO 1: pnls = each bot's P&L; worst_dd = the largest max_drawdown;
        #         ok = worst_dd <= DD_LIMIT; passed stays True only if every regime is ok
        ...
        print(f"  {regime:<6} mean {statistics.mean(pnls):>8.1f}  worst {min(pnls):>8.1f}  "
              f"positive {sum(p > 0 for p in pnls):>2}/20  worst max DD {worst_dd:>7.1f}  {'ok' if ok else 'BREACH'}")
    print(f"  verdict: {'READY' if passed else 'NOT READY'}")


if __name__ == "__main__":
    scorecard("v1 (Lesson 34)", MarketMaker)
    scorecard("v2 (Lesson 35)", MarketMakerV2)
```

```bash
uv run python lessons/lesson40/final.py
```

It takes about half a minute. Expected output when the TODO is done, with the reference bots:

```
v1 (Lesson 34)
  calm   mean     84.8  worst  -1016.6  positive 14/20  worst max DD  1166.1  ok
  tough  mean   -356.3  worst  -2531.0  positive  8/20  worst max DD  2360.1  BREACH
  harsh  mean  -1116.6  worst  -2673.5  positive  3/20  worst max DD  2637.4  BREACH
  verdict: NOT READY
v2 (Lesson 35)
  calm   mean    571.2  worst   -306.6  positive 18/20  worst max DD   614.1  ok
  tough  mean    551.4  worst   -925.0  positive 17/20  worst max DD  1011.9  ok
  harsh  mean    271.9  worst  -1045.0  positive 13/20  worst max DD  1107.0  ok
  verdict: READY
```

What it shows:

- **v1** makes money only in the calm market, and breaks the drawdown rule in the other two.
- **v2** stays profitable on average in all three, including the harsh one it was never tuned for, and its worst drawdown (1,107) is inside the limit. Its worst single runs still lose up to about 1,000: "ready" doesn't mean every run wins.
- If **your** v2's numbers differ (you tuned it differently in Lesson 35), that's expected. Judge it by the verdict, not by matching these numbers.

:::hint
TODO 1: `pnls = [b.pnl() for b in bots]`, `worst_dd = max(b.max_drawdown for b in bots)`, `ok = worst_dd <= DD_LIMIT`, `passed = passed and ok`.
:::

:::hint
If your v2 says NOT READY, look at which regime breaches. Lower `kill_loss` or raise `widen` (Lesson 35), then rerun on the **same** held-out seeds only once: every rerun after tuning uses up their honesty.
:::
:::

```bash
git add lessons/lesson40
git commit -m "Lesson 40: full mock competition"
git push
```

### Review (20 minutes)

Fill in a one-page sheet:

| Block | Score / P&L | What went wrong | One fix before the event |
|---|---|---|---|
| Sprint | | | |
| Research | | | |
| Bot | | | |
| Case round | | | |

Then pick the **two weakest** areas and plan the remaining days around them: Zetamac and the drill problems for speed, Lessons 24 and 38 for research, Lessons 34–35 for the bot, Lessons 26–27 and 39 for market making.

### Competition-day checklist

**The week before**

- [ ] Laptop charged, charger packed; Python and `uv` work offline; `uv run python lessons/lesson40/final.py` runs.
- [ ] `lessons/helpers.py` has your cleaning, lead-lag, backtest, Sharpe and time-split functions, each tested.
- [ ] Your playbook (Lessons 35 and 39) printed or on one screen: quote rules, limits, kill switch, news rule.
- [ ] Read the competition's rules on position limits, scoring and allowed tools. Change your bot's limits to match.

**On the day**

- [ ] Read each round's rules **twice** before trading. Write down the limits.
- [ ] Set your fair value before you quote; move it on news first.
- [ ] Keep a running P&L and position. Stop and reassess after any loss bigger than you planned for.
- [ ] Research: answer first (signal, out-of-sample strength, costs, risk it's spurious), polish later.
- [ ] Between rounds: one thing to repeat, one thing to change. Nothing else.

## Check yourself

1. Why score the bot on seeds 100–119 instead of the seeds you tuned on?
2. A bot has the highest mean P&L but breaches the drawdown limit once in 60 runs. Is it ready?
3. Your research sprint ran out of time while you were still cleaning. What do you change?

## Optional bonus

:::problems bonus

## Answer key

:::reveal Drill answers
1. The product is odd only if both dice are odd: 1/4. So even has probability **3/4**.
2. **6**. With E0 from scratch and E1 after one head: E0 = 1 + ½E1 + ½E0 and E1 = 1 + ½·0 + ½E0, so E0 = 6.
3. Compare with your Lesson 27 game.

**Confidence intervals**

1. **52.1 weeks** (365 / 7 ≈ 52.14).
2. **380 miles** (about 380 miles via I-5).
:::

:::reveal Check-yourself answers
1. Parameters tuned on seeds 0–19 fit their luck as well as the real market behavior. Fresh seeds give an honest estimate, as a test set does in Lesson 36.
2. No. A breach can mean disqualification or a loss far beyond the average gain. Fix the risk control first, then retest.
3. Time-box cleaning (15–20 minutes), use your helper functions, and write the answer with what you have. A clear partial answer beats a perfect dataset.
:::
