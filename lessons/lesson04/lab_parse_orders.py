# Lesson 4 lab: parse order strings like "BUY 100 AAPL @ 189.50"


def is_price(text):
    """Return True if text looks like a positive decimal number, e.g. "189.50" or "140"."""
    # TODO 4a: remove at most ONE "." from text, then check the rest is all digits.
    number = text 
    number = number.replace(".", "", 1)
    return number.isdigit()



def parse_order(line):
    """Turn "BUY 100 AAPL @ 189.50" into ['BUY', 100, 'AAPL', 189.5].

    Return None if the line is malformed.
    """
    # TODO 1: strip and split the line into parts. If there aren't exactly 5 parts, return None.
    parts = line.strip().split()
    if len(parts) != 5:
        return None

    # TODO 2: unpack the 5 parts into names. Make side and symbol uppercase.
    # Return None if side is not "BUY" or "SELL", or if the 4th part is not "@".
    side = parts[0].upper()
    qty = parts[1]
    symbol = parts[2].upper()
    at = parts[3]
    price = parts[4]
    if side not in ["BUY", "SELL"]:
        return None
    if at != "@":
        return None
    
    # TODO 3: quantity must be all digits and greater than 0. Convert it to int.
    if not qty.isdigit():
        return None
    qty = int(qty)
    if qty <= 0:
        return None


    # TODO 4b: use is_price to check the price, then convert it to float.
    if not is_price(price):
        return None
    price = float(price)

    # TODO 5: return the cleaned order as a list: [side, qty, symbol, price]
    return [side, qty, symbol, price]




test_lines = [
    "BUY 100 AAPL @ 189.50",
    "sell 50 msft @ 410.25",
    "  BUY 25 nvda @ 140  ",
    "BUY 100 AAPL 189.50",
    "BUY -5 AAPL @ 189.50",
    "HOLD 10 TSLA @ 250",
    "BUY 10 TSLA @ 25O.00",
    "BUY 0 NVDA @ 140",
    "BUY 10 TSLA @ 1.2.3",
]

accepted = 0
for line in test_lines:
    order = parse_order(line)
    print(f"{line.strip()} -> {order}")
    if order is not None:
        accepted = accepted + 1
print(f"accepted {accepted} of {len(test_lines)}")
