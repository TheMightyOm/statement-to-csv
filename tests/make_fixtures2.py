"""Harder synthetic fixtures (all fake data). Same output format as make_fixtures.py."""
import json, random, os, html
from make_fixtures import OUT, CSS, PAYEES, MON, money, gen_txns, expected, write_html, header
random.seed(7)

# L7: newest-first ordering with balance column
rows, close = gen_txns(28, 6, 1, 2026, 3200.00)
rev = list(reversed(rows))
t = "".join(f"<tr><td>{r['m']:02d}/{r['d']:02d}/{r['y']}</td><td>{html.escape(r['desc'])}</td><td class='n'>{money(r['amount'])}</td><td class='n'>{money(r['balance'])}</td></tr>" for r in rev)
write_html("L7-newest-first", header("Seventh Sample Bank", "06/01/2026 - 07/15/2026") +
           f"<p>Beginning balance {money(3200.00)}</p><p>Ending balance {money(close)}</p>"
           f"<table><tr><th>Date</th><th>Description</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>{t}</table>")
expected("L7-newest-first", rev, 3200.00, close)

# L8: UK style DD/MM/YYYY, pound signs, Paid out / Paid in / Balance, date shown once per day,
#     balance brought forward row, page break with repeated header and footer text
rows, close = gen_txns(60, 2, 3, 2026, 1875.50)
def r8(r, show):
    d = f"{r['d']:02d}/{r['m']:02d}/{r['y']}" if show else ""
    po = money(-r['amount']) if r['amount'] < 0 else ""
    pi = money(r['amount']) if r['amount'] > 0 else ""
    return f"<tr><td>{d}</td><td>{html.escape(r['desc'])}</td><td class='n'>{po}</td><td class='n'>{pi}</td><td class='n'>{money(r['balance'])}</td></tr>"
def table(chunk, first):
    out, prev = [], None
    for r in chunk:
        key = (r['y'], r['m'], r['d']); out.append(r8(r, key != prev)); prev = key
    bf = f"<tr><td></td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class='n'>{money(1875.50)}</td></tr>" if first else ""
    return f"<table><tr><th>Date</th><th>Description</th><th class='n'>Paid out</th><th class='n'>Paid in</th><th class='n'>Balance</th></tr>{bf}{''.join(out)}</table>"
body = (header("Eighth Sample Building Society", "03/02/2026 to 28/03/2026").replace("$", "£") +
        "<p>Your account summary</p><table class='sum'><tr><td>Money in</td><td class='n'>£" + f"{sum(r['amount'] for r in rows if r['amount']>0):,.2f}" + "</td></tr>"
        "<tr><td>Money out</td><td class='n'>£" + f"{-sum(r['amount'] for r in rows if r['amount']<0):,.2f}" + "</td></tr></table>" +
        table(rows[:30], True) + "<p class='muted'>Page 1 of 2 &nbsp; continued overleaf</p><div style='page-break-after:always'></div>" +
        "<div class='muted'>Eighth Sample Building Society - statement continued</div>" + table(rows[30:], False) +
        f"<p>Closing balance £{close:,.2f}</p><p class='muted'>Page 2 of 2</p>")
write_html("L8-uk-dmy-once-per-day", body)
expected("L8-uk-dmy-once-per-day", rows, 1875.50, close)

# L9: trailing minus amounts, "Transaction Date" header, unrelated summary amounts first, letter-spaced text
rows, close = gen_txns(18, 9, 2, 2026, 640.00)
t = "".join(f"<tr><td>{r['m']:02d}/{r['d']:02d}/{r['y']%100:02d}</td><td style='letter-spacing:0.6px'>{html.escape(r['desc'])}</td><td class='n'>{money(r['amount'],'trail')}</td><td class='n'>{money(r['balance'],'trail')}</td></tr>" for r in rows)
write_html("L9-trailing-minus-2digit-year", header("Ninth Sample Bank", "September 2026") +
           "<table class='sum'><tr><td>Total deposits</td><td class='n'>1,111.11</td></tr><tr><td>Total withdrawals</td><td class='n'>2,222.22</td></tr><tr><td>Fees this period</td><td class='n'>0.00</td></tr></table>"
           f"<p>Starting balance {money(640.00)} &nbsp; Ending balance {money(close,'trail')}</p>"
           f"<table><tr><th>Transaction Date</th><th>Description</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>{t}</table>")
expected("L9-trailing-minus-2digit-year", rows, 640.00, close)
print("ok")
