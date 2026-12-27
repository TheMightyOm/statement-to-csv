"""Generate synthetic, clearly fake bank statements (HTML) plus the exact expected rows (JSON).
Chrome headless then prints each HTML to PDF (see make_fixtures.sh). No real bank or person data."""
import json, random, os, html, struct, zlib, base64

OUT = os.path.join(os.path.dirname(__file__), "fixtures")
os.makedirs(OUT, exist_ok=True)
random.seed(42)

PAYEES = ["Grocery Mart #112", "City Water Utility", "Payroll Deposit ACME Co", "Coffee Corner", "Online Transfer to Savings",
          "Fuel Stop 0042", "Hardware Depot", "Insurance Premium", "Card Refund Book Shop", "ATM Withdrawal Main St",
          "Monthly Service Fee", "Mobile Deposit", "Electric Company", "Pharmacy 22", "Restaurant Supply Co",
          "Transfer from Checking", "Interest Paid", "Streaming Service", "Office Supplies Plus", "Parking Garage"]

CSS = """
body{font-family:Helvetica,Arial,sans-serif;font-size:10pt;color:#111;margin:36px}
h1{font-size:15pt;margin:0} .muted{color:#555;font-size:9pt}
table{border-collapse:collapse;width:100%;margin-top:14px} th{text-align:left;border-bottom:1px solid #444;padding:4px 6px;font-size:9pt}
td{padding:4px 6px;vertical-align:top} td.n,th.n{text-align:right;white-space:nowrap} .sum td{padding:2px 6px}
.wrap{width:230px}
"""

def money(v, style="plain"):
    s = f"{abs(v):,.2f}"
    if style == "plain":
        return ("-" if v < 0 else "") + s
    if style == "paren":
        return f"({s})" if v < 0 else s
    if style == "crdr":
        return s + (" DR" if v < 0 else " CR")
    if style == "dollar":
        return ("-$" if v < 0 else "$") + s
    if style == "trail":
        return s + ("-" if v < 0 else "")
    raise ValueError(style)

def gen_txns(n, start_month, start_day, year, opening, cross_year=False, long_desc=False):
    rows, bal = [], opening
    m, d, y = start_month, start_day, year
    for i in range(n):
        d += random.choice([0, 1, 1, 2, 3])
        if d > 28:
            d -= 28; m += 1
            if m > 12:
                m = 1; y += 1
        payee = random.choice(PAYEES)
        if long_desc and i % 4 == 1:
            payee = payee + " REF " + str(100000 + i * 7919) + " Card ending 0000 Purchase authorised on previous day"
        amt = round(random.choice([-1, -1, -1, 1]) * random.uniform(3, 1800), 2)
        if "Deposit" in payee or "Interest" in payee or "Refund" in payee or "from" in payee:
            amt = abs(amt)
        bal = round(bal + amt, 2)
        rows.append({"y": y, "m": m, "d": d, "desc": payee, "amount": amt, "balance": bal})
    return rows, bal

MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]

def expected(name, rows, opening, closing, has_balance=True, notes=""):
    exp = {"name": name, "opening": opening, "closing": closing, "has_balance": has_balance, "notes": notes,
           "rows": [{"date": f"{r['y']:04d}-{r['m']:02d}-{r['d']:02d}", "description": r["desc"], "amount": r["amount"],
                     **({"balance": r["balance"]} if has_balance else {})} for r in rows]}
    with open(os.path.join(OUT, name + ".json"), "w") as f:
        json.dump(exp, f, indent=1)

def write_html(name, body):
    with open(os.path.join(OUT, name + ".html"), "w") as f:
        f.write(f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body>{body}</body></html>")

def header(title, period):
    return (f"<h1>{title}</h1><div class='muted'>SAMPLE STATEMENT - NOT A REAL BANK - generated test data</div>"
            f"<div class='muted'>Account holder: Test Customer &nbsp; Account: ****0000</div><div>Statement period: {period}</div>")

# L1: Date | Description | Withdrawals | Deposits | Balance ; MM/DD/YYYY ; 3 pages
rows, close = gen_txns(70, 10, 1, 2026, 2450.00)
t = "".join(f"<tr><td>{r['m']:02d}/{r['d']:02d}/{r['y']}</td><td>{html.escape(r['desc'])}</td>"
            f"<td class='n'>{money(-r['amount']) if r['amount']<0 else ''}</td><td class='n'>{money(r['amount']) if r['amount']>0 else ''}</td>"
            f"<td class='n'>{money(r['balance'])}</td></tr>" for r in rows)
write_html("L1-debit-credit-columns", header("First Sample Bank", "10/01/2026 to 12/31/2026") +
           f"<table class='sum'><tr><td>Beginning balance</td><td class='n'>{money(2450.00)}</td></tr><tr><td>Ending balance</td><td class='n'>{money(close)}</td></tr></table>"
           f"<table><tr><th>Date</th><th>Description</th><th class='n'>Withdrawals</th><th class='n'>Deposits</th><th class='n'>Balance</th></tr>{t}</table>")
expected("L1-debit-credit-columns", rows, 2450.00, close)

# L2: "Dec 03" dates (year from period), single signed Amount column, $ signs, crosses into January
rows, close = gen_txns(30, 12, 2, 2026, 812.40, cross_year=True)
t = "".join(f"<tr><td>{MON[r['m']-1]} {r['d']:02d}</td><td>{html.escape(r['desc'])}</td><td class='n'>{money(r['amount'],'dollar')}</td><td class='n'>{money(r['balance'],'dollar')}</td></tr>" for r in rows)
write_html("L2-signed-amount-year-rollover", header("Second Sample Credit Union", "December 2, 2026 - January 31, 2027") +
           f"<p>Previous balance {money(812.40,'dollar')} &nbsp; New balance {money(close,'dollar')}</p>"
           f"<table><tr><th>Date</th><th>Transaction details</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>{t}</table>")
expected("L2-signed-amount-year-rollover", rows, 812.40, close)

# L3: DD Mon YYYY, long wrapping descriptions, CR/DR suffix, balance column
rows, close = gen_txns(24, 3, 1, 2026, 15000.00, long_desc=True)
t = "".join(f"<tr><td>{r['d']:02d} {MON[r['m']-1]} {r['y']}</td><td class='wrap'>{html.escape(r['desc'])}</td><td class='n'>{money(r['amount'],'crdr')}</td><td class='n'>{money(r['balance'])}</td></tr>" for r in rows)
write_html("L3-wrapped-desc-crdr", header("Third Sample Bank plc", "01 Mar 2026 to 31 Mar 2026") +
           f"<p>Opening balance {money(15000.00)} &nbsp;&nbsp; Closing balance {money(close)}</p>"
           f"<table><tr><th>Date</th><th>Details</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>{t}</table>")
expected("L3-wrapped-desc-crdr", rows, 15000.00, close)

# L4: credit card, Trans date | Post date | Description | Amount ; payments in parentheses ; no balance
rows = []
m, d = 11, 3
for i in range(22):
    d += random.choice([0, 1, 2])
    if d > 28: d -= 28; m += 1
    desc = random.choice(PAYEES[:9] + ["PAYMENT - THANK YOU"])
    amt = round(random.uniform(4, 400), 2)
    if desc.startswith("PAYMENT"): amt = -round(random.uniform(200, 900), 2)
    rows.append({"y": 2026, "m": m, "d": d, "desc": desc, "amount": amt, "balance": None})
t = "".join(f"<tr><td>{r['m']:02d}/{r['d']:02d}</td><td>{r['m']:02d}/{min(r['d']+1,28):02d}</td><td>{html.escape(r['desc'])}</td><td class='n'>{money(r['amount'],'paren')}</td></tr>" for r in rows)
write_html("L4-credit-card-paren", header("Sample Card Services", "Nov 3, 2026 - Dec 2, 2026") +
           f"<table><tr><th>Trans date</th><th>Post date</th><th>Description</th><th class='n'>Amount</th></tr>{t}</table>")
expected("L4-credit-card-paren", rows, None, None, has_balance=False, notes="credit card: charges positive, payments negative")

# L5: generic PDF table (not a statement): price list
items = [("Hex bolt M8", "HB-08", 120, 0.35), ("Washer 8mm", "WS-08", 500, 0.04), ("Bracket steel", "BR-22", 40, 3.90),
         ("Hinge brass 2in", "HG-02", 60, 2.15), ("Wood screw 1.5in", "WS-15", 900, 0.06), ("Anchor plug", "AP-06", 300, 0.09)]
t = "".join(f"<tr><td>{a}</td><td>{b}</td><td class='n'>{c}</td><td class='n'>{d:,.2f}</td></tr>" for a, b, c, d in items)
write_html("L5-generic-price-list", "<h1>Sample Supplier Price List</h1><div class='muted'>SAMPLE - generated test data</div>"
           f"<table><tr><th>Item</th><th>SKU</th><th class='n'>Qty</th><th class='n'>Unit price</th></tr>{t}</table>")
with open(os.path.join(OUT, "L5-generic-price-list.json"), "w") as f:
    json.dump({"name": "L5-generic-price-list", "table": [["Item", "SKU", "Qty", "Unit price"]] + [[a, b, str(c), f"{d:,.2f}"] for a, b, c, d in items]}, f, indent=1)

# L6: image-only PDF (simulated scan: no text layer)
w, h = 400, 120
raw = b"".join(b"\x00" + bytes([200 if (20 < x < 380 and (y % 20) < 4) else 255 for x in range(w)]) for y in range(h))
png = b"\x89PNG\r\n\x1a\n"
def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
png += chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 0, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
write_html("L6-scanned-image-only", f"<img src='data:image/png;base64,{base64.b64encode(png).decode()}' width='600'>")
with open(os.path.join(OUT, "L6-scanned-image-only.json"), "w") as f:
    json.dump({"name": "L6-scanned-image-only", "expect": "no-text"}, f)
print("ok")
