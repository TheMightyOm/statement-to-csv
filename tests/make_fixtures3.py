"""Layouts modelled on common US bank statement structures (fake data, generic names)."""
import json, random, os, html
from make_fixtures import OUT, money, gen_txns, expected, write_html, header
random.seed(11)

# L10: separate sections, all amounts shown positive, no running balance, section totals
rows, close = gen_txns(26, 4, 1, 2026, 5000.00)
dep = [r for r in rows if r['amount'] > 0]; wd = [r for r in rows if r['amount'] < 0]
def sect(title, rs):
    t = "".join(f"<tr><td>{r['m']:02d}/{r['d']:02d}/{r['y']%100:02d}</td><td>{html.escape(r['desc'])}</td><td class='n'>{abs(r['amount']):,.2f}</td></tr>" for r in rs)
    return (f"<h3 style='font-size:11pt;margin:16px 0 0'>{title}</h3><table><tr><th>Date</th><th>Description</th><th class='n'>Amount</th></tr>{t}"
            f"<tr><td></td><td><b>Total {title.lower()}</b></td><td class='n'><b>${sum(abs(r['amount']) for r in rs):,.2f}</b></td></tr></table>")
write_html("L10-sections-positive-amounts", header("Tenth Sample Bank", "April 1, 2026 to April 30, 2026") +
           f"<p>Beginning balance on April 1, 2026 ${5000:,.2f}</p><p>Ending balance on April 30, 2026 ${close:,.2f}</p>" +
           sect("Deposits and other additions", dep) + sect("Withdrawals and other subtractions", wd))
expected("L10-sections-positive-amounts", dep + wd, 5000.00, close, has_balance=False,
         notes="sections: deposits then withdrawals; balance check only via totals")

# L11: daily ending balance shown only on the last transaction of each day; check-number column
rows, close = gen_txns(40, 8, 1, 2026, 950.25)
out = []
for i, r in enumerate(rows):
    last_of_day = i == len(rows) - 1 or (rows[i+1]['m'], rows[i+1]['d']) != (r['m'], r['d'])
    num = str(1000 + i) if i % 9 == 4 else ""
    if num: r['desc'] = "Check"
    dep_s = f"{r['amount']:,.2f}" if r['amount'] > 0 else ""; wd_s = f"{-r['amount']:,.2f}" if r['amount'] < 0 else ""
    out.append(f"<tr><td>{r['m']}/{r['d']}</td><td>{num}</td><td>{html.escape(r['desc'])}</td><td class='n'>{dep_s}</td><td class='n'>{wd_s}</td><td class='n'>{money(r['balance']) if last_of_day else ''}</td></tr>")
    r['_bal_shown'] = last_of_day
write_html("L11-daily-ending-balance", header("Eleventh Sample Bank", "August 1, 2026 - August 31, 2026") +
           f"<p>Beginning balance on 8/1 ${950.25:,.2f} &nbsp; Ending balance on 8/31 ${close:,.2f}</p>"
           "<table><tr><th>Date</th><th>Number</th><th>Description</th><th class='n'>Deposits/ Additions</th><th class='n'>Withdrawals/ Subtractions</th><th class='n'>Ending daily balance</th></tr>"
           + "".join(out) + "</table>")
exp = {"name": "L11-daily-ending-balance", "opening": 950.25, "closing": close, "has_balance": True, "partial_balance": True,
       "rows": [{"date": f"{r['y']:04d}-{r['m']:02d}-{r['d']:02d}", "description": r['desc'] if r['desc'] != "Check" else "Check " + str(1000 + i),
                 "amount": r['amount'], **({"balance": r['balance']} if r['_bal_shown'] else {"balance": None})} for i, r in enumerate(rows)]}
json.dump(exp, open(os.path.join(OUT, "L11-daily-ending-balance.json"), "w"), indent=1)

# L12: MM/DD dates, Beginning Balance row inside the table, Ending Balance row at the end, page noise lines
rows, close = gen_txns(34, 11, 2, 2026, 2210.00)
t = "".join(f"<tr><td>{r['m']:02d}/{r['d']:02d}</td><td>{html.escape(r['desc'])}</td><td class='n'>{money(r['amount'])}</td><td class='n'>{r['balance']:,.2f}</td></tr>" for r in rows)
write_html("L12-in-table-begin-end", header("Twelfth Sample Bank", "November 02, 2026 through December 01, 2026") +
           "<p class='muted'>TRANSACTION DETAIL</p>"
           f"<table><tr><th>Date</th><th>Description</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>"
           f"<tr><td></td><td>Beginning Balance</td><td></td><td class='n'>${2210:,.2f}</td></tr>{t}"
           f"<tr><td></td><td>Ending Balance</td><td></td><td class='n'>${close:,.2f}</td></tr></table>"
           "<p class='muted'>Page 1 of 1</p>")
expected("L12-in-table-begin-end", rows, 2210.00, close)
print("ok")
