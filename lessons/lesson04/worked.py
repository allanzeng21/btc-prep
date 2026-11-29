# Lesson 4 worked example: split a fill string, then total its notional value.
# Type the code from the lesson below this line.
line = " appl 100 189.50 "

parts = line.strip().split()
print(parts)

symbol = parts[0].upper()
qty = int(parts[1])
price = float(parts[2])

notional = qty * price
print(f"{symbol}: {qty} @ {price:,.2f} = ${notional:,.2f}")
