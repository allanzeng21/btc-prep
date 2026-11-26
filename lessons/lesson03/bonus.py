"""Lesson 3 optional bonus."""

# Bonus 1: rewrite this as gross(...), fees(...) and net(...), where net calls the other two.
# The printed line must stay exactly the same.
qty = 500
buy = 31.20
sell = 31.85
fee = 0.0035
gross = (sell - buy) * qty
fees = 2 * qty * fee
net = gross - fees
print(f"Gross ${gross:,.2f}  Fees ${fees:,.2f}  Net ${net:,.2f}")


# Bonus 2: write return_pct(entry: float, exit_price: float) -> float
# (50 -> 52 gives 4.0), then use a for loop with range to print the return
# for exits of 50, 51, 52, 53 and 54 against an entry of 50.
