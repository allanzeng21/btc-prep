# ex3.py: defaults, keyword arguments, docstring, type hints
# Type the Lesson 3 Example 3 code below (don't paste).
def position_value(qty: int, price:float, multiplier: int = 1) -> float:
    """Return the dollar value of a position

    multipler is 1 for stock and 100 for a standard US option contract.
    """
    return qty * price * multiplier

print(position_value(300,25.0))
print(position_value(3,2.50,100))
print(position_value(3,2.50, multiplier = 100))
print(position_value(price=2.50, qty = 3, multiplier = 100))
help(position_value)
