# ex2.py: return vs print
# Type the Lesson 3 Example 2 code below (don't paste).
def show_bps(rate):
    print(rate * 10000)

def to_bps(rate):
    return (rate * 10000)

a = show_bps(0.0025)
b = to_bps(0.0025)

print("a is", a)
print("b is", b)
print("b + 5 =", b+5)
print("a + 5 =", a+5)