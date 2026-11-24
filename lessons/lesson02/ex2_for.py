# Lesson 2 worked example: ex2_for
# Type the example here (no pasting).
best_bid_cents = 18950
tick_cents = 5

for level in range(5):
    price_cents = best_bid_cents - level * tick_cents
    print(f"level {level}: ${price_cents / 100:.2f}")

total = 0 
for size in range (100, 501, 100):
    total += size
print("Total shares across levels:",  total)
