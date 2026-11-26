"""Lesson 3 lab: trade math as functions."""


# TODO 1: notional = qty * price
def notional(qty: int, price: float) -> float:
    """Return the dollar value of qty shares at price."""
    return qty * price



# TODO 2: round-trip P&L
# side is "BUY" (you bought first, sold later) or "SELL" (short: sold first, bought back later).
# fee is dollars PER SHARE, charged on BOTH trades, so total fee = 2 * qty * fee.
#   BUY:  (exit_price - entry) * qty - total fee
#   SELL: (entry - exit_price) * qty - total fee
#   any other side: return None
def pnl(side: str, qty: int, entry: float, exit_price: float, fee: float = 0.0) -> float:
    """Return round-trip P&L in dollars, after fees."""
    total_fee = 2 * qty * fee
    if side == "BUY":
        total = (exit_price - entry) * qty - total_fee
        return total
    elif side == "SELL":
        total = (entry - exit_price) * qty - total_fee
        return total
    else:
        return None
        


# TODO 3: VWAP of two fills = total dollars / total shares
# If total shares is 0, return None (dividing by 0 would crash).
def vwap2(qty1: int, px1: float, qty2: int, px2: float) -> float:
    """Return the volume-weighted average price of two fills."""
    total_dollars = (qty1 * px1) + (qty2 * px2)
    total_shares = qty1 + qty2
    if total_shares == 0:
        return None
    vwap = total_dollars / total_shares
    return vwap
    


print("TODO 1")
print(notional(100, 189.50))
print(f"{notional(250, 42.17):,.2f}")

print("TODO 2")
print(pnl("BUY", 100, 50.0, 52.0))
print(pnl("SELL", 100, 50.0, 52.0))
print(pnl("BUY", 100, 50.0, 52.0, fee=0.01))
print(pnl("HOLD", 100, 50.0, 52.0))

print("TODO 3")
print(f"{vwap2(100, 10.00, 300, 10.40):.2f}")
print(vwap2(0, 10.00, 0, 10.40))

print("TODO 4")
# You bought 100 @ 10.00 and 300 @ 10.40, then sold all 400 @ 10.60, paying $0.005/share each way.
# Step 1: avg = vwap2(...) of the two buys
# Step 2: result = pnl(...) using avg as the entry, with fee passed as a KEYWORD argument
# Step 3: print f"Avg entry ${avg:.2f} | P&L ${result:,.2f}"
# Step 4: short = pnl(...) with the same numbers but side "SELL", printed as f"If short instead: P&L ${short:,.2f}"
avg = vwap2(100, 10.00, 300, 10.40)
result = pnl("BUY", 400, avg, 10.60, 0.005)
print(f"Avg entry ${avg:.2f} | PnL ${result:,.2f}")
short = pnl("SELL", 400, avg, 10.60, 0.005)
print(f"If short instead: PnL ${short:,.2f}")
