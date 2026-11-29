# Lesson 4 practice problems. Write every solution yourself.
# Run: uv run python lessons/lesson04/practice.py


# P1 · clean_symbol(raw): return the ticker with outer spaces removed, in uppercase.
# print(clean_symbol("  aapl "))  -> AAPL
# print(clean_symbol("Msft"))     -> MSFT
def clean_symbol(raw):
    return raw.strip().upper()




# P2 · running_max(prices): new list where item i is the highest price seen up to index i.
# print(running_max([100, 102, 101, 105, 103]))  -> [100, 102, 102, 105, 105]
# print(running_max([50]))                       -> [50]
# print(running_max([]))                         -> []
def running_max(prices):
    if prices == []:
        return []
    out = []
    best = prices[0]
    for p in prices:
        if p > best:
            best = p
        out.append(best)
    return out



# P3 · Predict, then run. Write your prediction as a comment above each print,
# then uncomment the block and run it.
a = [10, 20, 30]
b = a
b[0] = 99
#[99, 20, 30]
print(a)
#
c = a.copy()
c.append(40)
# [10, 20, 30, 40]
print(a, c)
#
s = "TSLA"
t = s.lower()
print(s, t)
#
x = [1, 2]
y = x.append(3)
print(x, y)
#
prices = [100, 101, 102, 103]
recent = prices[1:3]
recent[0] = 0
print(prices, recent)


# P4 · vwap(fills): fills is a list of [qty, price] lists.
# Return sum(qty * price) / sum(qty), or None if fills is empty.
# print(vwap([[100, 10.0], [300, 12.0]]))      -> 11.5
# print(vwap([[200, 189.50], [200, 190.50]]))  -> 190.0
# print(vwap([]))                              -> None
def vwap(fills):
    if fills == []:
        return None
    total_qty = 0
    total_notional = 0
    for f in fills:
        total_qty = total_qty + f[0]
        total_notional = total_notional + f[0] * f[1]
    return total_notional / total_qty


# P5 · Find and fix the bug. Expected after the fix:
# ['BUY 10 AAPL']
# ['SELL 5 MSFT']
# (Buggy version prints ['BUY 10 AAPL'] then ['BUY 10 AAPL', 'SELL 5 MSFT'].)
def add_fill(fill, book=None):
    if book is None:
        book = []
    book.append(fill)
    return book
#
# print(add_fill("BUY 10 AAPL"))
# print(add_fill("SELL 5 MSFT")