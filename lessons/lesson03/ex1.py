# ex1.py: define a function once, call it many times
# Type the Lesson 3 Example 1 code below (don't paste).
def fee_cost(shares,fee_per_share):
    total = shares * fee_per_share
    return total

print(fee_cost(200,0.005))
print(fee_cost(1000,0.01))
big = fee_cost(5000,0.0035) + fee_cost(5000,0.0035)
print(f"Round-trip fees: ${big:,.2f}")
