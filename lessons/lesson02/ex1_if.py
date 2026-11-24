pnl = -42.50

if pnl > 0:
    label = "winner"
elif pnl == 0:
    label = "scratch"
else:
    label = "loser"

print(f"PnL: ${pnl:,.2f} -> {label}")

big = pnl > 100 or pnl < -100
print("BigMove?",big)