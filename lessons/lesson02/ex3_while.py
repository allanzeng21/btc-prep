# Lesson 2 worked example: ex3_while
# Type the example here (no pasting).
import random

random.seed(7)

rolls = 0
while True:
    roll = random.randint(1,6)
    rolls += 1
    print("rolled", roll)
    if roll == 6:
        break

print(f"Took {rolls} rolls to get a 6!")

balance = 1000.0
years = 0
while balance < 2000:
    balance = balance * 1.07
    years += 1
print(f"At 7% a year, money doubles in {years} years")

