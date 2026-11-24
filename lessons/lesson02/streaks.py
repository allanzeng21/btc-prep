# Lesson 2 lab: coin-flip streaks
# Run from the repo root:  uv run python lessons/lesson02/streaks.py
import random

# ---------- TODO 1: ten flips as a string ----------
random.seed(99)
line = ""
for i in range(10):
    flip = random.randint(0, 1)
    # TODO: if flip is 1, add "H" to line; otherwise add "T"
    if flip == 1:
        line += "H"
    else:
        line += "T"
print(line)

# ---------- TODO 2: count heads in 1,000 flips ----------
random.seed(2912)
heads = 0
current = 0        # length of the streak we're in right now
longest = 0        # longest streak seen so far
longest_side = ""  # "H" or "T"
prev = -1          # previous flip; -1 means "no flip yet"
for i in range(1000):
    flip = random.randint(0, 1)
    # TODO 2: if it's heads, add 1 to heads
    if flip == 1:
        heads += 1

    # TODO 3: update current
    #   if flip is the same as prev, the streak grows by 1
    #   otherwise a new streak starts, so current becomes 1
    if flip == prev:
        current = current + 1
    else:
        current = 1

    # TODO 4: if current beats longest, update longest and longest_side
    if current > longest:
        longest = current
        if flip == 1:
            longest_side = "H"
        else:
            longest_side = "T"
    prev = flip
print(f"Heads: {heads}  Tails: {1000 - heads}")
print(f"Longest streak: {longest} ({longest_side})")

# ---------- TODO 5: flips until 5 heads in a row ----------
random.seed(3)
flips = 0
run = 0            # current run of heads
# TODO: write a while loop that keeps flipping while run < 5
#   each pass: flip, add 1 to flips, then either grow run or reset it to 0
while run < 5:
    flip = random.randint(0,1)
    flips += 1
    if flip == 1:
        run += 1
    else:
        run = 0

print(f"Flips until 5 heads in a row: {flips}")
