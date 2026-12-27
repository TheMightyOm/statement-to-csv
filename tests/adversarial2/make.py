#!/usr/bin/env python3
"""Adversarial tester #2: realistic statement layouts nobody has tested yet.

Writes <name>.html, <name>.pdf (headless Chrome) and <name>.json (expected result) into this folder.
All names, merchants, banks and account numbers are invented.

Expected JSON:
  rows        transactions in document order: date (ISO), description, amount (+ in / - out for bank
              accounts; as printed for card statements: charges +, payments -), balance (or null)
  has_balance whether a running balance is printed
  opening / closing  statement opening and closing balance (null if not printed)
  exclude     description fragments that must NOT appear in the output (pending items, summaries...)
  card        true for card statements (signs kept as printed)
  notes       what the layout is testing
Usage: python3 make.py [name-filter]
"""
import html, json, os, random, subprocess, sys, datetime as dt

OUT = os.path.dirname(os.path.abspath(__file__))
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

BASE_CSS = """
body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; margin: 0; }
h1 { font-size: 14pt; margin: 0 0 4px 0; }
h2 { font-size: 11pt; margin: 14px 0 4px 0; }
.small { font-size: 7.5pt; color: #444; }
.box { border: 1px solid #999; padding: 6px 8px; margin: 6px 0; }
table { border-collapse: collapse; }
table.tx { width: 100%; margin-top: 4px; }
table.tx th { text-align: left; font-weight: bold; border-bottom: 1px solid #333; padding: 3px 5px; vertical-align: bottom; }
table.tx td { padding: 2px 5px; vertical-align: top; }
table.tx th.r, table.tx td.r { text-align: right; white-space: nowrap; }
table.tx tr.title td { font-weight: bold; padding-top: 8px; }
table.tx tr.tot td { border-top: 1px solid #999; font-weight: bold; }
table.kv td { padding: 1px 10px 1px 0; }
table.kv td.r { text-align: right; }
.pb { page-break-before: always; }
"""


def m(v):
    return f"{abs(v):,.2f}"


def e(s):
    return html.escape(s)


def doc(body, css="", page="letter", margin="0.5in"):
    return ("<!DOCTYPE html><html><head><meta charset='utf-8'><style>@page { size: " + page + "; margin: " + margin + "; }"
            + BASE_CSS + css + "</style></head><body>" + body + "</body></html>")


def tbl(heads, rows, aligns, cls="tx", wrap=None):
    """heads: list of header html; rows: list of lists of cell text, or ('title', text) / ('tot', [cells]) / ('raw', html).
    aligns: string of 'l'/'r' per column. wrap: optional function applied to every cell text (escaped html)."""
    w = wrap or e
    n = len(heads)
    out = [f"<table class='{cls}'><thead><tr>"]
    for h, a in zip(heads, aligns):
        out.append(f"<th class='{'r' if a == 'r' else ''}'>{h}</th>")
    out.append("</tr></thead><tbody>")
    for r in rows:
        if isinstance(r, tuple) and r[0] == 'title':
            out.append(f"<tr class='title'><td colspan='{n}'>{w(r[1])}</td></tr>")
            continue
        if isinstance(r, tuple) and r[0] == 'raw':
            out.append(r[1])
            continue
        cls_tr = ''
        if isinstance(r, tuple) and r[0] == 'tot':
            cls_tr, r = 'tot', r[1]
        out.append(f"<tr class='{cls_tr}'>")
        for c, a in zip(r, aligns):
            out.append(f"<td class='{'r' if a == 'r' else ''}'>{'' if c is None else w(c)}</td>")
        out.append("</tr>")
    out.append("</tbody></table>")
    return ''.join(out)


def row(date, desc, amount, balance=None):
    return {"date": date, "description": desc, "amount": round(amount, 2), "balance": None if balance is None else round(balance, 2)}


def exp(rows, opening=None, closing=None, has_balance=True, notes="", exclude=None, card=False, **kw):
    d = {"rows": rows, "opening": opening, "closing": closing, "has_balance": has_balance, "exclude": exclude or [],
         "card": card, "notes": notes}
    d.update(kw)
    return d


def run_bal(opening, txns):
    """txns: list of (..., amount) -> balances list"""
    b, out = opening, []
    for a in txns:
        b = round(b + a, 2)
        out.append(b)
    return out


LAYOUTS = {}


def layout(fn):
    LAYOUTS[fn.__name__] = fn
    return fn


# ------------------------------------------------------------------------------------------------ 01
@layout
def a01_card_cardholder_groups():
    """Citi-style card: vertical summary with Payments/Credits/Purchases, transactions grouped by
    cardholder with per-cardholder totals, separate Fees and Interest sections."""
    pays = [("12/05", "12/05", "ONLINE PAYMENT, THANK YOU", -1482.19), ("12/09", "12/10", "RETURN HOMEGOODS #0412 BURLINGTON MA", -36.50)]
    jordan = [("11/28", "11/29", "TRADER JOE'S #519 CAMBRIDGE MA", 64.18), ("12/02", "12/03", "SHELL OIL 5744 SOMERVILLE MA", 48.20),
              ("12/07", "12/08", "NETFLIX.COM LOS GATOS CA", 15.49), ("12/12", "12/13", "AMTRAK .COM 2210 WASHINGTON DC", 189.00),
              ("12/18", "12/19", "STAR MARKET 4410 BOSTON MA", 112.63), ("12/22", "12/23", "AMAZON MKTPL*ZR48T19 SEATTLE WA", 182.60)]
    sam = [("12/01", "12/02", "DUNKIN #348812 MEDFORD MA", 7.45), ("12/06", "12/08", "STEAM GAMES 425-889-9642 WA", 29.99),
           ("12/14", "12/15", "CVS/PHARMACY #01231 MEDFORD MA", 23.17), ("12/20", "12/21", "UBER *TRIP HELP.UBER.COM CA", 31.80),
           ("12/24", "12/26", "TARGET 00011452 EVERETT MA", 95.53)]
    interest = [("12/26", "", "INTEREST CHARGED TO STANDARD PURCH", 8.42)]
    prev = 1482.19
    purchases = round(sum(x[3] for x in jordan + sam), 2)
    new = round(prev + sum(x[3] for x in pays) + purchases + 8.42, 2)
    fmt = lambda v: ('-$' if v < 0 else '$') + m(v)
    summ = f"""<table class='kv'>
<tr><td>Previous balance</td><td class='r'>${m(prev)}</td></tr>
<tr><td>Payments</td><td class='r'>-${m(1482.19)}</td></tr>
<tr><td>Credits</td><td class='r'>-${m(36.50)}</td></tr>
<tr><td>Purchases</td><td class='r'>+${m(purchases)}</td></tr>
<tr><td>Cash advances</td><td class='r'>+$0.00</td></tr>
<tr><td>Fees</td><td class='r'>+$0.00</td></tr>
<tr><td>Interest</td><td class='r'>+$8.42</td></tr>
<tr><td><b>New balance</b></td><td class='r'><b>${m(new)}</b></td></tr></table>"""
    rows = [('title', 'Payments, Credits and Adjustments')] + [[a, b, c, fmt(d)] for a, b, c, d in pays]
    rows += [('title', 'Standard Purchases'), ('title', 'JORDAN AVERY Card ending in 4417')]
    rows += [[a, b, c, fmt(d)] for a, b, c, d in jordan]
    rows += [('tot', ['', '', 'JORDAN AVERY Total', fmt(sum(x[3] for x in jordan))])]
    rows += [('title', 'SAM AVERY Card ending in 8820')] + [[a, b, c, fmt(d)] for a, b, c, d in sam]
    rows += [('tot', ['', '', 'SAM AVERY Total', fmt(sum(x[3] for x in sam))])]
    rows += [('title', 'Fees Charged'), ('tot', ['', '', 'Total fees charged for this period', '$0.00'])]
    rows += [('title', 'Interest Charged')] + [[a, b, c, fmt(d)] for a, b, c, d in interest]
    rows += [('tot', ['', '', 'Total interest charged for this period', '$8.42'])]
    rows += [('title', '2026 totals year-to-date'), ['', '', 'Total fees charged in 2026', '$0.00'], ['', '', 'Total interest charged in 2026', '$54.20']]
    body = f"""<h1>Cobalt Rewards+ Card</h1><div>Jordan Avery &nbsp; Account number ending in: 4417</div>
<div>Billing Period: 11/27/26-12/26/26</div><div class='box'><b>Account Summary</b>{summ}
<div>Minimum payment due: $41.00 &nbsp; Payment due date: 01/22/27</div></div>
<h2>Account activity</h2>""" + tbl(['Sale Date', 'Post Date', 'Description', 'Amount'], rows, 'llll'.replace('llll', 'lllr'))
    exp_rows = [row('2026-' + a.replace('/', '-'), c, d) for a, b, c, d in pays + jordan + sam + interest]
    return doc(body), exp(exp_rows, prev, new, has_balance=False, card=True,
                          notes="Card: vertical summary, cardholder groups with subtotals, fees/interest sections, YTD totals")


# ------------------------------------------------------------------------------------------------ 02
@layout
def a02_wallet_gross_fee_net():
    """PayPal-style activity: Currency | Amount (gross) | Fees | Total (net)."""
    tx = [("12/02/2026", "Payment from Riley Chen - Invoice 1041", 250.00, -7.55), ("12/04/2026", "Express Checkout Payment to Vellum Books", -36.20, 0.0),
          ("12/09/2026", "Transfer to bank account ending 2201", -400.00, 0.0), ("12/14/2026", "Payment from Morgan Ruiz", 120.00, -3.78),
          ("12/20/2026", "Refund to Dana Lee", -45.00, 1.31), ("12/28/2026", "Payment from Kit Alvarez", 80.00, -2.62)]
    opening = 412.30
    nets = [round(g + f, 2) for _, _, g, f in tx]
    closing = round(opening + sum(nets), 2)
    s = lambda v: ('-' if v < 0 else '') + m(v)
    body = f"""<h1>Northwind Pay</h1><div>Monthly account statement</div><div>Statement period: December 1, 2026 - December 31, 2026</div>
<div class='box'><table class='kv'><tr><td>Beginning balance</td><td class='r'>${m(opening)}</td></tr><tr><td>Ending balance</td><td class='r'>${m(closing)}</td></tr></table></div>
<h2>Activity</h2>""" + tbl(['Date', 'Description', 'Currency', 'Amount', 'Fees', 'Total'],
                           [[d, ds, 'USD', s(g), s(f), s(round(g + f, 2))] for d, ds, g, f in tx], 'lllrrr')
    rows = [row(f"{d[6:]}-{d[:2]}-{d[3:5]}", ds, round(g + f, 2)) for d, ds, g, f in tx]
    return doc(body), exp(rows, opening, closing, has_balance=False, notes="Gross/Fee/Net columns: net (Total) is the transaction amount")


# ------------------------------------------------------------------------------------------------ 03
@layout
def a03_au_cr_dr_balances():
    """Commonwealth-style Australian statement: Debit | Credit | Balance with '$1,153.15 CR' balances, '03 Dec' dates,
    opening/closing rows in the table, card value-date continuation lines, horizontal summary with CR."""
    opening = 1240.55
    tx = [("03 Dec", "Coles 0418 Kew", "Card xx2291 Value Date: 30/11/2026", -87.40), ("05 Dec", "Transfer from J Nguyen Rent share", "", 650.00),
          ("08 Dec", "Direct Debit 402118 Origin Energy", "", -212.90), ("10 Dec", "Woolworths 3321 Hawthorn", "Card xx2291 Value Date: 08/12/2026", -64.75),
          ("15 Dec", "Transfer to Savings NetBank", "", -1500.00), ("16 Dec", "Direct Debit 118822 Telstra", "", -70.60),
          ("18 Dec", "Salary ACME PTY LTD", "", 3120.00), ("22 Dec", "BPAY Yarra Valley Water", "", -188.35),
          ("27 Dec", "Myki Top Up Richmond", "", -50.00), ("31 Dec", "Credit Interest", "", 0.42)]
    bals = run_bal(opening, [t[3] for t in tx])
    closing = bals[-1]
    bal = lambda v: '$' + m(v) + (' CR' if v >= 0 else ' DR')
    rows = [["01 Dec 2026", "OPENING BALANCE", "", "", bal(opening)]]
    for (d, ds, cont, a), b in zip(tx, bals):
        rows.append([d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', bal(b)])
        if cont:
            rows.append(['', cont, '', '', ''])
    rows.append(["31 Dec 2026", "CLOSING BALANCE", "", "", bal(closing)])
    deb = sum(-t[3] for t in tx if t[3] < 0)
    cre = sum(t[3] for t in tx if t[3] > 0)
    body = f"""<h1>Kestrel Bank Australia</h1><div>Smart Access &nbsp; BSB 063-118 &nbsp; Account 1048 2291</div>
<div>Statement Period 1 Dec 2026 - 31 Dec 2026</div>
<div class='box'><table class='kv'><tr><td>Opening balance</td><td>Total debits</td><td>Total credits</td><td>Closing balance</td></tr>
<tr><td>{bal(opening)}</td><td>${m(deb)}</td><td>${m(cre)}</td><td>{bal(closing)}</td></tr></table></div>""" + \
        tbl(['Date', 'Transaction', 'Debit', 'Credit', 'Balance'], rows, 'llrrr')
    er = [row('2026-12-' + d[:2], (ds + ' ' + cont).strip(), a, b) for (d, ds, cont, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, closing, notes="AU: CR/DR balances with $, dd Mon dates, value-date continuation lines, in-table opening/closing rows")


# ------------------------------------------------------------------------------------------------ 04
@layout
def a04_ca_bilingual_accents():
    """RBC-style Canadian: Withdrawals ($) | Deposits ($) | Balance ($), date only on the first row of a day,
    balance only on the last row of a day, French accents in descriptions, '= $' closing line."""
    opening = 2310.45
    tx = [("02 Dec", "Dépôt de paie / Payroll Deposit SOCIÉTÉ GÉNÉRALE ÉNERGIE", 2425.00), ("02 Dec", "Achat PDV - Épicerie Métro Côte-des-Neiges", -86.12),
          ("05 Dec", "Paiement facture - Hydro-Québec", -142.37), ("09 Dec", "Virement Interac - Zoé Lefèbvre", 60.00),
          ("09 Dec", "Retrait GAB / ATM withdrawal - Succursale Plateau", -100.00), ("16 Dec", "Dépôt de paie / Payroll Deposit SOCIÉTÉ GÉNÉRALE ÉNERGIE", 2425.00),
          ("19 Dec", "Prélèvement - Assurance Auto Héritage", -118.44), ("23 Dec", "Achat PDV - Pharmacie Côté Nº 214", -34.89),
          ("31 Dec", "Frais mensuels / Monthly fee", -4.00)]
    bals = run_bal(opening, [t[2] for t in tx])
    closing = bals[-1]
    rows = [["01 Dec", "Opening Balance", "", "", m(opening)]]
    er = []
    for i, ((d, ds, a), b) in enumerate(zip(tx, bals)):
        first = i == 0 or tx[i - 1][0] != d
        last = i == len(tx) - 1 or tx[i + 1][0] != d
        rows.append([d if first else '', ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b) if last else ''])
        er.append(row('2026-12-' + d[:2], ds, a, b if last else None))
    rows.append(["31 Dec", "Closing Balance", "", "", m(closing)])
    dep = sum(t[2] for t in tx if t[2] > 0)
    wd = sum(-t[2] for t in tx if t[2] < 0)
    body = f"""<h1>Banque Laurentide / Laurentide Bank</h1><div>Your account statement / Relevé de compte</div>
<div>From December 1, 2026 to December 31, 2026</div>
<div class='box'><table class='kv'><tr><td>Your opening balance on December 1, 2026</td><td class='r'>${m(opening)}</td></tr>
<tr><td>Total deposits into your account</td><td class='r'>+ {m(dep)}</td></tr>
<tr><td>Total withdrawals from your account</td><td class='r'>- {m(wd)}</td></tr>
<tr><td>Your closing balance on December 31, 2026</td><td class='r'>= ${m(closing)}</td></tr></table></div>""" + \
        tbl(['Date', 'Description', 'Withdrawals ($)', 'Deposits ($)', 'Balance ($)'], rows, 'llrrr')
    return doc(body), exp(er, opening, closing, notes="CA bilingual: accents, date only on first row of day, balance only on last row of day")


# ------------------------------------------------------------------------------------------------ 05
@layout
def a05_ca_french_space_thousands():
    """Desjardins-style French statement: Retrait | Dépôt | Solde, '1 234,56' amounts, '02 DÉC' dates."""
    opening = 1834.20
    tx = [("02 DÉC", "Dépôt salaire Coopérative Boréale", 1912.40), ("04 DÉC", "Paiement Visa Desjardins", -1250.00),
          ("08 DÉC", "Achat Interac Épicerie Lavoie", -96.33), ("15 DÉC", "Retrait GA Caisse du Plateau", -200.00),
          ("18 DÉC", "Dépôt salaire Coopérative Boréale", 1912.40), ("29 DÉC", "Frais de service", -7.95)]
    bals = run_bal(opening, [t[2] for t in tx])
    fr = lambda v: f"{abs(v):,.2f}".replace(',', ' ').replace('.', ',')
    rows = [["01 DÉC", "Solde reporté", "", "", fr(opening)]] + [[d, ds, fr(a) if a < 0 else '', fr(a) if a > 0 else '', fr(b)] for (d, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Caisse populaire du Plateau</h1><div>Relevé de compte - Épargne avec opérations</div><div>Période du 1 décembre 2026 au 31 décembre 2026</div>
<div class='box'>Solde au début : {fr(opening)} $ &nbsp;&nbsp; Solde à la fin : {fr(bals[-1])} $</div>""" + \
        tbl(['Date', 'Description', 'Retrait', 'Dépôt', 'Solde'], rows, 'llrrr')
    er = [row('2026-12-' + d[:2], ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="French Canadian: French headers, space thousands + decimal comma, French month abbreviations")


# ------------------------------------------------------------------------------------------------ 06
@layout
def a06_brokerage_cash_activity():
    """Brokerage cash activity: Quantity and Price columns between description and amount."""
    opening = 5000.00
    tx = [("12/02", "Bought", "AAPL APPLE INC", "10.000", "$192.33", -1923.30), ("12/05", "Dividend", "VTI VANGUARD TOTAL STOCK MKT", "", "", 41.27),
          ("12/09", "Sold", "MSFT MICROSOFT CORP", "-5.000", "$418.10", 2090.50), ("12/15", "Interest", "BANK SWEEP INTEREST", "", "", 3.12),
          ("12/20", "Fee", "ADR CUSTODY FEE TSM", "", "", -0.75), ("12/28", "Deposit", "ACH TRANSFER FROM CHECKING", "", "", 1000.00)]
    bals = run_bal(opening, [t[5] for t in tx])
    s = lambda v: ('-' if v < 0 else '') + m(v)
    rows = [[d, t, ds, q, p, s(a), m(b)] for (d, t, ds, q, p, a), b in zip(tx, bals)]
    body = f"""<h1>Harbor Point Brokerage</h1><div>Individual account ****7731</div><div>Statement period: December 1, 2026 - December 31, 2026</div>
<div class='box'><table class='kv'><tr><td>Beginning cash balance</td><td class='r'>${m(opening)}</td></tr><tr><td>Ending cash balance</td><td class='r'>${m(bals[-1])}</td></tr></table></div>
<h2>Cash activity</h2>""" + tbl(['Date', 'Transaction', 'Description', 'Quantity', 'Price', 'Amount', 'Balance'], rows, 'lllrrrr')
    er = [row('2026-' + d.replace('/', '-'), (t + ' ' + ds), a, b) for (d, t, ds, q, p, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Brokerage: Quantity/Price numeric columns that are not money moves; 'Beginning cash balance' label",
                          desc_note="description = Transaction + Description columns")


# ------------------------------------------------------------------------------------------------ 07
@layout
def a07_timestamps_space_minus():
    """Credit-union e-statement: date cells carry a time ('12/03/2026 14:22'), amounts '- 12.00' / '+ 1,500.00'
    with a space after the sign, negative balances '- 45.00'."""
    opening = 320.00
    tx = [("12/01/2026 08:14", "POS PURCHASE CORNER MARKET 0042", -18.37), ("12/01/2026 17:52", "ACH DEBIT CITY WATER UTIL", -96.20),
          ("12/03/2026 14:22", "ATM WITHDRAWAL 1180 MAIN ST", -260.00), ("12/04/2026 09:01", "OVERDRAFT FEE", -25.00),
          ("12/05/2026 06:30", "ACH CREDIT PAYROLL BRIGHTLINE LOGISTICS", 1500.00), ("12/11/2026 12:47", "SHARE TRANSFER TO SAVINGS 01", -300.00),
          ("12/19/2026 19:05", "POS PURCHASE FUEL DEPOT 18", -41.60), ("12/31/2026 23:59", "DIVIDEND", 0.31)]
    bals = run_bal(opening, [t[2] for t in tx])
    sg = lambda v: ('- ' if v < 0 else '+ ') + m(v)
    bs = lambda v: ('- ' if v < 0 else '') + m(v)
    rows = [[d, ds, sg(a), bs(b)] for (d, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Riverbend Federal Credit Union</h1><div>Share Draft Checking ****0918</div><div>Statement period 12/01/2026 - 12/31/2026</div>
<div class='box'>Beginning Balance ${m(opening)} &nbsp;&nbsp;&nbsp; Ending Balance ${m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Amount', 'Balance'], rows, 'llrr')
    er = [row(f"{d[6:10]}-{d[:2]}-{d[3:5]}", ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Time stamps in the date cell; '- 12.00' sign-space amounts; negative balances")


# ------------------------------------------------------------------------------------------------ 08
@layout
def a08_overdrawn_mixed_markers():
    """Overdrawn balances printed three ways in one statement: '-45.00', '37.00 OD' and an 'OD' opening/closing."""
    opening = -20.00
    tx = [("03 Dec", "Card payment Tesco Stores 2291", -25.00), ("05 Dec", "Salary Halden Engineering Ltd", 1450.00),
          ("06 Dec", "Standing order Rent Flat 2", -1300.00), ("10 Dec", "Direct debit Leeds City Council", -142.00),
          ("14 Dec", "Unarranged overdraft fee", -6.00), ("18 Dec", "Transfer from savings", 200.00), ("22 Dec", "Card payment Argos 0412", -194.60)]
    bals = run_bal(opening, [t[2] for t in tx])
    styles = ['minus', 'pos', 'pos', 'od', 'od', 'pos', 'minus']
    fmtb = lambda v, st: (m(v) + ' OD') if (v < 0 and st == 'od') else (('-' if v < 0 else '') + m(v))
    rows = [[d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', fmtb(b, st)] for (d, ds, a), b, st in zip(tx, bals, styles)]
    body = f"""<h1>Pennine Building Society</h1><div>Current Account &nbsp; Sort code 40-12-77 &nbsp; Account 31904417</div>
<div>Statement period 1 December 2026 to 31 December 2026</div>
<div class='box'>Opening balance £{m(opening)} OD<br>Closing balance £{m(bals[-1])} OD</div>""" + \
        tbl(['Date', 'Description', 'Debit', 'Credit', 'Balance'], rows, 'llrrr')
    er = [row('2026-12-' + d[:2], ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="OD suffix on summary opening/closing, '-' prefix and 'OD' suffix mixed in the balance column")


# ------------------------------------------------------------------------------------------------ 09
@layout
def a09_reference_amountlike():
    """Business account with a Ref No. column right before Debit, holding amount-looking references like 8812.40."""
    opening = 12450.00
    tx = [("12/01", "WIRE IN GALLOWAY SUPPLY CO", "8812.40", 4200.00), ("12/03", "ACH PMT PAYROLL SVC", "INV-1002", -6180.55),
          ("12/05", "CHECK DEPOSIT", "0045.10", 1180.00), ("12/08", "ACH DEBIT IRS USATAXPYMT", "2026.12", -1422.18),
          ("12/12", "CARD 4471 OFFICE DEPOT", "77310", -219.40), ("12/16", "WIRE IN NORTHFIELD DESIGN", "1234.56", 2750.00),
          ("12/22", "ACH DEBIT LANDLORD LLC RENT", "3100.00", -3100.00), ("12/30", "MONTHLY SERVICE FEE", "", -15.00)]
    bals = run_bal(opening, [t[3] for t in tx])
    rows = [[d, ds, r, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (d, ds, r, a), b in zip(tx, bals)]
    body = f"""<h1>Granite Commerce Bank</h1><div>Business Checking ****5520</div><div>Statement period December 1, 2026 through December 31, 2026</div>
<div class='box'>Beginning balance ${m(opening)} &nbsp;&nbsp; Ending balance ${m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Ref No.', 'Debit', 'Credit', 'Balance'], rows, 'lllrrr')
    er = [row('2026-' + d.replace('/', '-'), ds, a, b) for (d, ds, r, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Reference column with amount-like values (8812.40, 3100.00) adjacent to Debit")


# ------------------------------------------------------------------------------------------------ 10
@layout
def a10_balance_words_in_descriptions():
    """Two pages. Page 2 starts with a 'Balance forward' carry row. Real transactions whose descriptions contain
    balance words: 'NEW BALANCE ATHLETICS' (a merchant) and 'PREVIOUS BALANCE ADJ - FEE REVERSAL' (a credit).
    The ending balance is printed under the table on page 2."""
    rnd = random.Random(10)
    opening = 1850.00
    merchants = ["SAFEWAY #1182", "CHEVRON 0091", "SPOTIFY USA", "WALGREENS #3310", "COSTCO WHSE #0412", "PG&E WEB ONLINE", "COMCAST CABLE",
                 "VENMO PAYMENT", "CHIPOTLE 1772", "HOME DEPOT #6620", "LYFT RIDE", "AMAZON.COM*2K4", "TRADER JOES #188", "SHELL OIL 5520"]
    tx = []
    day = 1
    for i in range(30):
        day = min(31, 1 + i)
        if i == 6:
            tx.append((f"12/{day:02d}", "NEW BALANCE ATHLETICS #221 BOSTON MA", -89.99))
        elif i == 22:
            tx.append((f"12/{day:02d}", "PREVIOUS BALANCE ADJ - FEE REVERSAL", 25.00))
        elif i in (4, 19):
            tx.append((f"12/{day:02d}", "DIRECT DEP NORTHSTAR HEALTH PAYROLL", 2140.00))
        else:
            tx.append((f"12/{day:02d}", rnd.choice(merchants), -round(rnd.uniform(4, 180), 2)))
    bals = run_bal(opening, [t[2] for t in tx])
    mk = lambda lst: [[d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (d, ds, a), b in lst]
    pairs = list(zip(tx, bals))
    hd = ['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance']
    p1, p2 = pairs[:18], pairs[18:]
    body = f"""<h1>Sierra Pacific Bank</h1><div>Everyday Checking ****3301</div><div>Statement period: December 1, 2026 - December 31, 2026</div>
<div class='box'>Beginning balance on 12/1 ${m(opening)}</div><h2>Transaction history</h2>""" + tbl(hd, mk(p1), 'llrrr') + \
        "<div class='small'>Continued on next page</div><div class='pb'></div><div class='small'>Everyday Checking ****3301 &nbsp; Page 2 of 2</div>" + \
        tbl(hd, [['', 'Balance forward', '', '', m(p1[-1][1])]] + mk(p2), 'llrrr') + \
        f"<div class='box'>Ending balance on 12/31 ${m(bals[-1])}</div>"
    er = [row('2026-' + d.replace('/', '-'), ds, a, b) for (d, ds, a), b in pairs]
    return doc(body), exp(er, opening, bals[-1], notes="'New Balance' merchant before the Ending balance line; 'Previous balance adj' real credit; page-2 balance forward row")


# ------------------------------------------------------------------------------------------------ 11
@layout
def a11_landscape_booking_value_dates():
    """Landscape page, German-bank-in-English layout: Booking Date | Value Date | Transaction Details | Cheque No. |
    Branch | Debit | Credit | Balance; dd.mm.yyyy dates; value date differs from booking date."""
    opening = 8420.15
    tx = [("01.12.2026", "02.12.2026", "SEPA Credit Transfer Kranich Logistik GmbH Invoice 2026-118", "", "0412", 3150.00),
          ("02.12.2026", "02.12.2026", "Card payment REWE Markt Berlin-Mitte", "", "0412", -64.88),
          ("04.12.2026", "05.12.2026", "Cheque paid", "004417", "0119", -500.00),
          ("08.12.2026", "08.12.2026", "Direct debit Stadtwerke Energie", "", "0412", -138.40),
          ("13.12.2026", "15.12.2026", "SEPA Credit Transfer Vogel & Partner", "", "0412", 920.00),
          ("17.12.2026", "17.12.2026", "Standing order Rent Lindenstrasse 4", "", "0412", -1450.00),
          ("21.12.2026", "22.12.2026", "Cheque paid", "004418", "0230", -275.50),
          ("28.12.2026", "28.12.2026", "Account maintenance fee", "", "0412", -9.90),
          ("31.12.2026", "31.12.2026", "Credit interest", "", "0412", 1.84)]
    bals = run_bal(opening, [t[5] for t in tx])
    rows = [["", "", "Balance brought forward", "", "", "", "", m(opening)]]
    rows += [[b, v, ds, c, br, m(a) if a < 0 else '', m(a) if a > 0 else '', m(bl)] for (b, v, ds, c, br, a), bl in zip(tx, bals)]
    rows += [["", "", "Balance carried forward", "", "", "", "", m(bals[-1])]]
    body = f"""<h1>Hanse Merchant Bank AG</h1><div>Business current account &nbsp; IBAN DE00 0000 0000 0012 3456 78</div>
<div>Statement period 01.12.2026 - 31.12.2026</div>""" + \
        tbl(['Booking Date', 'Value Date', 'Transaction Details', 'Cheque No.', 'Branch', 'Debit', 'Credit', 'Balance'], rows, 'lllllrrr')
    er = [row(f"{b[6:]}-{b[3:5]}-{b[:2]}", ds if not c else f"{ds}", a, bl) for (b, v, ds, c, br, a), bl in zip(tx, bals)]
    return doc(body, page="letter landscape"), exp(er, opening, bals[-1],
                                                   notes="Landscape; 'Booking Date' (not a known header word) + 'Value Date'; Cheque No./Branch columns; expected date = booking date",
                                                   desc_note="cheque rows may legitimately read 'Cheque paid 004417'")


# ------------------------------------------------------------------------------------------------ 12
@layout
def a12_pending_section_online_printout():
    """Online-banking activity printout: 'Current balance' / 'Available balance' only (no opening/closing, no
    running balance), a Pending section above Posted with the same columns. Pending rows must not be counted."""
    pend = [("12/30/2026", "SQ *BLUE BOTTLE COFFEE OAKLAND CA", -6.75), ("12/30/2026", "LYFT *RIDE TUE 8PM", -18.40), ("12/29/2026", "ZELLE FROM PARK J", 40.00)]
    posted = [("12/29/2026", "AMAZON MKTPLACE PMTS", -42.19), ("12/28/2026", "ONLINE TRANSFER TO SAVINGS ...6612", -250.00),
              ("12/26/2026", "PAYROLL DIRECT DEP CEDAR & OAK LLC", 1876.34), ("12/24/2026", "WHOLEFDS OAK 10442", -88.13),
              ("12/22/2026", "PG&E WEB ONLINE", -134.77), ("12/20/2026", "ATM WITHDRAWAL 2201 BROADWAY", -100.00),
              ("12/17/2026", "NETFLIX.COM", -15.49), ("12/15/2026", "VENMO CASHOUT", 64.00), ("12/12/2026", "SHELL OIL 57442", -51.08),
              ("12/11/2026", "PAYROLL DIRECT DEP CEDAR & OAK LLC", 1876.34), ("12/08/2026", "RENT PAYMENT AVALON PROPERTY", -2100.00),
              ("12/03/2026", "TRADER JOE'S #212", -73.55)]
    s = lambda v: ('-$' if v < 0 else '$') + m(v)
    body = """<h1>Bayline Bank</h1><div>Total Checking (...4410) &nbsp; Account activity &nbsp; Printed 12/30/2026</div>
<div class='box'><table class='kv'><tr><td>Current balance</td><td class='r'>$3,210.55</td><td>Available balance</td><td class='r'>$3,225.40</td></tr></table></div>
<h2>Pending transactions</h2><div class='small'>Pending transactions may change and are not yet included in your current balance.</div>""" + \
        tbl(['Date', 'Description', 'Amount'], [[d, ds, s(a)] for d, ds, a in pend], 'llr') + "<h2>Posted transactions</h2>" + \
        tbl(['Date', 'Description', 'Amount'], [[d, ds, s(a)] for d, ds, a in posted], 'llr')
    er = [row(f"{d[6:]}-{d[:2]}-{d[3:5]}", ds, a) for d, ds, a in posted]
    return doc(body), exp(er, None, None, has_balance=False, exclude=["BLUE BOTTLE", "LYFT *RIDE", "ZELLE FROM PARK"],
                          notes="Pending section (same columns) must be excluded; newest first; no balances anywhere")


# ------------------------------------------------------------------------------------------------ 13
@layout
def a13_long_single_page_170_rows():
    """One very tall page with 170 rows, quarter statement, MM/DD dates, running balance."""
    rnd = random.Random(13)
    opening = 5000.00
    start = dt.date(2026, 10, 1)
    tx = []
    for i in range(170):
        d = start + dt.timedelta(days=int(i * 91 / 170))
        if i % 23 == 5:
            tx.append((d, "DIRECT DEPOSIT HALCYON MEDIA PAYROLL", 2310.00))
        elif i % 37 == 11:
            tx.append((d, "MOBILE CHECK DEPOSIT", round(rnd.uniform(50, 400), 2)))
        else:
            tx.append((d, rnd.choice(["POS DEBIT KROGER #448", "ACH DEBIT GEICO AUTO", "POS DEBIT SHELL 0091", "ATM WITHDRAWAL", "POS DEBIT CVS 8812",
                                      "ACH DEBIT SPECTRUM", "POS DEBIT CHICK-FIL-A 0221", "POS DEBIT TARGET T-1182", "ZELLE TO MORGAN P", "POS DEBIT USPS 2210"]),
                       -round(rnd.uniform(3, 140), 2)))
    bals = run_bal(opening, [t[2] for t in tx])
    rows = [[d.strftime('%m/%d'), ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (d, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Prairie State Bank</h1><div>Quarterly statement &nbsp; Savings Plus ****8810</div><div>October 1, 2026 through December 31, 2026</div>
<div class='box'>Beginning balance ${m(opening)} &nbsp;&nbsp; Ending balance ${m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], rows, 'llrrr')
    er = [row(d.isoformat(), ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body, page="8.5in 34in"), exp(er, opening, bals[-1], notes="170 rows on one 34-inch page")


# ------------------------------------------------------------------------------------------------ 14
@layout
def a14_every_word_separate_item():
    """Every word is its own text run (inline-block spans), as some PDF generators emit. Header words too."""
    opening = 742.18
    tx = [("12/02", "PURCHASE AUTHORIZED ON 12/01 SAFEWAY #1211 PORTLAND OR", -54.21), ("12/04", "ONLINE TRANSFER FROM SAVINGS REF #IB0K2Q", 500.00),
          ("12/07", "RECURRING PAYMENT PORTLAND GENERAL ELEC", -118.40), ("12/11", "ATM WITHDRAWAL 1500 SE HAWTHORNE BLVD", -80.00),
          ("12/15", "PAYROLL DEPOSIT FERNWOOD ROASTERS INC", 1422.67), ("12/19", "CHECK 1182", -300.00),
          ("12/23", "PURCHASE AUTHORIZED ON 12/22 POWELLS BOOKS PORTLAND OR", -36.95), ("12/30", "MONTHLY SERVICE FEE", -10.00)]
    bals = run_bal(opening, [t[2] for t in tx])
    wrap = lambda s: ' '.join(f"<span class='w'>{e(w)}</span>" for w in s.split(' '))
    rows = [[d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (d, ds, a), b in zip(tx, bals)]
    heads = [wrap(h) for h in ['Posting Date', 'Transaction Description', 'Withdrawals', 'Deposits', 'Ending Daily Balance']]
    body = f"""<h1>{wrap('Cascadia Savings Bank')}</h1><div>{wrap('Statement period December 1, 2026 - December 31, 2026')}</div>
<div class='box'>{wrap('Beginning balance $' + m(opening))} &nbsp;&nbsp; {wrap('Ending balance $' + m(bals[-1]))}</div>""" + \
        tbl(heads, rows, 'llrrr', wrap=wrap)
    er = [row('2026-' + d.replace('/', '-'), ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body, css=".w { display: inline-block; }"), exp(er, opening, bals[-1], notes="Every word a separate PDF text item")


# ------------------------------------------------------------------------------------------------ 15
@layout
def a15_amount_columns_left_of_description():
    """Debit and Credit columns sit LEFT of the description; Balance at the far right."""
    opening = 960.00
    tx = [("12/01/2026", "Card purchase - Fresh Fields Grocery", -72.45), ("12/04/2026", "Salary - Tidewater Marine Services", 1980.00),
          ("12/09/2026", "Electricity - Coastal Power Co-op", -110.30), ("12/14/2026", "Cash withdrawal - Branch 18", -200.00),
          ("12/20/2026", "Transfer in - J. Okafor", 150.00), ("12/28/2026", "Insurance premium - Harbourline Mutual", -96.10)]
    bals = run_bal(opening, [t[2] for t in tx])
    rows = [[d, m(a) if a < 0 else '', m(a) if a > 0 else '', ds, m(b)] for (d, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Tidewater Community Bank</h1><div>Savings account 0099-118-2</div><div>Statement period 12/01/2026 to 12/31/2026</div>
<div class='box'>Opening balance {m(opening)} &nbsp;&nbsp; Closing balance {m(bals[-1])}</div>""" + \
        tbl(['Date', 'Debit', 'Credit', 'Description', 'Balance'], rows, 'lrrlr')
    er = [row(f"{d[6:]}-{d[:2]}-{d[3:5]}", ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Debit/Credit columns left of Description")


# ------------------------------------------------------------------------------------------------ 16
@layout
def a16_fee_footnote_table():
    """Main table with fees inside it, plus a 'Fee summary' mini-table in the footnote area that repeats the fees
    (Date | Fee | Amount) with totals for the period and year-to-date. The mini-table must not add rows."""
    opening = 410.00
    tx = [("12/02", "POS DEBIT GROCERY OUTLET 118", -62.30), ("12/05", "ACH CREDIT PAYROLL BLUE HERON CLINIC", 1210.00),
          ("12/09", "ACH DEBIT RENT PINE COURT APTS", -1350.00), ("12/14", "CHECK 1043", -240.00), ("12/14", "OVERDRAFT ITEM FEE ITEM 1043", -35.00),
          ("12/19", "ACH CREDIT PAYROLL BLUE HERON CLINIC", 1210.00), ("12/31", "MONTHLY MAINTENANCE FEE", -12.00)]
    bals = run_bal(opening, [t[2] for t in tx])
    rows = [[d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (d, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Lakeshore National Bank</h1><div>Basic Checking ****2206</div><div>Statement period December 1, 2026 - December 31, 2026</div>
<div class='box'>Beginning balance ${m(opening)} &nbsp;&nbsp; Ending balance ${m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], rows, 'llrrr') + \
        """<div class='box small' style='margin-top:30px'><b>Fee summary</b> &nbsp; Fees shown here are already included in the transactions above.""" + \
        tbl(['Date', 'Fee', 'Amount'], [["12/14", "Overdraft item fee", "35.00"], ["12/31", "Monthly maintenance fee", "12.00"],
                                        ('tot', ["", "Total fees for this period", "47.00"]), ["", "Total fees year-to-date", "112.00"]], 'llr') + \
        "<div>* You can avoid the monthly maintenance fee with a $500 minimum daily balance.</div></div>"
    er = [row('2026-' + d.replace('/', '-'), ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], exclude=["Overdraft item fee", "Monthly maintenance fee"],
                          notes="Fee summary mini-table in footnote repeats fees; must not be counted")


# ------------------------------------------------------------------------------------------------ 17
@layout
def a17_multi_currency_sections():
    """Wise-style multi-currency statement: a EUR section and a USD section, each with its own opening/closing
    balance and running balance. One CSV should contain both, with balances continuing per currency."""
    eur_open, usd_open = 1200.00, 300.00
    eur = [("3 December 2026", "Card transaction Albert Heijn Amsterdam", -43.18), ("8 December 2026", "Received money from L. de Vries", 250.00),
           ("15 December 2026", "Converted EUR to USD", -500.00), ("22 December 2026", "Card transaction NS Reizigers", -18.40)]
    usd = [("15 December 2026", "Converted EUR to USD", 541.35), ("18 December 2026", "Sent money to Hollow Pine Studio", -620.00),
           ("27 December 2026", "Card transaction Delta Air Lines", -164.20)]
    eb = run_bal(eur_open, [t[2] for t in eur])
    ub = run_bal(usd_open, [t[2] for t in usd])
    sec = lambda sym, lst, bals: [[d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', sym + m(b)] for (d, ds, a), b in zip(lst, bals)]
    body = f"""<h1>Meridian Money</h1><div>Multi-currency account statement &nbsp; 1 December 2026 - 31 December 2026</div>
<h2>EUR balance</h2><div class='box'>Opening balance €{m(eur_open)} &nbsp;&nbsp; Closing balance €{m(eb[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Money out', 'Money in', 'Balance'], sec('€', eur, eb), 'llrrr') + \
        f"""<h2>USD balance</h2><div class='box'>Opening balance ${m(usd_open)} &nbsp;&nbsp; Closing balance ${m(ub[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Money out', 'Money in', 'Balance'], sec('$', usd, ub), 'llrrr')
    mo = lambda d: dt.datetime.strptime(d, "%d %B %Y").date().isoformat()
    er = [row(mo(d), ds, a, b) for (d, ds, a), b in zip(eur, eb)] + [row(mo(d), ds, a, b) for (d, ds, a), b in zip(usd, ub)]
    return doc(body), exp(er, eur_open, eb[-1], notes="Two currencies, each with own opening/closing; expected opening/closing = first (EUR) section",
                          multi_currency=True)


# ------------------------------------------------------------------------------------------------ 18
@layout
def a18_card_category_column_rewards_box():
    """Discover-style card: a Cashback rewards box (with its own 'Opening balance' / 'New balance') printed above the
    account summary, and a Merchant Category column between description and amount."""
    prev = 820.10
    tx = [("12/01", "12/01", "INTERNET PAYMENT - THANK YOU", "Payments and Credits", -820.10), ("12/03", "12/04", "WEGMANS #071 ROCHESTER NY", "Supermarkets", 96.42),
          ("12/06", "12/07", "SUNOCO 0472 PITTSFORD NY", "Gasoline", 41.15), ("12/10", "12/10", "HULU 877-8244858 CA", "Services", 17.99),
          ("12/13", "12/14", "BARNES & NOBLE #2210", "Merchandise", 58.30), ("12/18", "12/19", "PANERA BREAD #601822", "Restaurants", 14.86),
          ("12/21", "12/22", "BEST BUY 00011452", "Merchandise", 249.99), ("12/24", "12/26", "AMC ONLINE #9640", "Services", 33.69)]
    new = round(prev + sum(t[4] for t in tx), 2)
    purch = round(sum(t[4] for t in tx if t[4] > 0), 2)
    s = lambda v: ('-$' if v < 0 else '$') + m(v)
    body = f"""<h1>Lantern Card</h1><div>Account ending in 6620 &nbsp; Open to close date: 11/27/2026 - 12/26/2026</div>
<div class='box'><b>Cashback Bonus</b><table class='kv'><tr><td>Opening balance</td><td class='r'>$110.00</td></tr>
<tr><td>Earned this period</td><td class='r'>$15.12</td></tr><tr><td>Redeemed this period</td><td class='r'>$0.00</td></tr>
<tr><td>New balance</td><td class='r'>$125.12</td></tr></table></div>
<div class='box'><b>Account Summary</b><table class='kv'><tr><td>Previous Balance</td><td class='r'>${m(prev)}</td></tr>
<tr><td>Payments and Credits</td><td class='r'>-${m(820.10)}</td></tr><tr><td>Purchases</td><td class='r'>+${m(purch)}</td></tr>
<tr><td>Interest Charged</td><td class='r'>+$0.00</td></tr><tr><td><b>New Balance</b></td><td class='r'><b>${m(new)}</b></td></tr></table></div>""" + \
        tbl(['Trans. Date', 'Post Date', 'Description', 'Merchant Category', 'Amount'], [[a, b, c, d, s(v)] for a, b, c, d, v in tx] +
            [('tot', ['', '', 'Total purchases this period', '', s(purch)])], 'llllr')
    er = [row('2026-' + a.replace('/', '-'), c, v) for a, b, c, d, v in tx]
    return doc(body), exp(er, prev, new, has_balance=False, card=True,
                          notes="Rewards box with Opening/New balance printed before the real account summary; Merchant Category column")


# ------------------------------------------------------------------------------------------------ 19
@layout
def a19_dr_cr_type_column():
    """Amounts always positive with a separate Dr/Cr column."""
    opening = 2204.60
    tx = [("02/12/2026", "BACS CREDIT MARLOW TIMBER LTD", 1640.00), ("03/12/2026", "DIRECT DEBIT THAMES WATER", -38.50),
          ("07/12/2026", "CARD SAINSBURYS S/MKT 0442", -71.26), ("13/12/2026", "STANDING ORDER MORTGAGE", -925.00),
          ("18/12/2026", "FASTER PAYMENT FROM A PATEL", 45.00), ("23/12/2026", "CARD JOHN LEWIS 0118", -149.99)]
    bals = run_bal(opening, [t[2] for t in tx])
    rows = [["", "BALANCE BROUGHT FORWARD", "", "", m(opening)]] + [[d, ds, 'DR' if a < 0 else 'CR', m(a), m(b)] for (d, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Chiltern &amp; Vale Bank plc</h1><div>Sort code 30-91-12 &nbsp; Account 44102291</div><div>Statement period 01/12/2026 to 31/12/2026</div>""" + \
        tbl(['Date', 'Narrative', 'Dr/Cr', 'Amount', 'Balance'], rows, 'lllrr')
    er = [row(f"{d[6:]}-{d[3:5]}-{d[:2]}", ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, None, notes="Unsigned amounts; direction in a separate Dr/Cr column")


# ------------------------------------------------------------------------------------------------ 20
@layout
def a20_swiss_apostrophe_thousands():
    """Swiss statement in English: 1'234.56 thousands separator, dd.mm.yyyy dates, Value date column right of Credit."""
    opening = 14820.35
    tx = [("01.12.2026", "Salary Alpenblick Engineering AG", 7450.00, "01.12.2026"), ("03.12.2026", "Rent December Wohnbau Zug", -2380.00, "03.12.2026"),
          ("05.12.2026", "Debit card Migros Zug", -84.55, "04.12.2026"), ("11.12.2026", "Health insurance Helvetia Kranken", -412.70, "11.12.2026"),
          ("16.12.2026", "Transfer to savings", -3000.00, "16.12.2026"), ("22.12.2026", "Debit card Coop Pronto", -23.10, "21.12.2026"),
          ("31.12.2026", "Account fee", -5.00, "31.12.2026")]
    bals = run_bal(opening, [t[2] for t in tx])
    sw = lambda v: f"{abs(v):,.2f}".replace(',', "'")
    rows = [[d, ds, sw(a) if a < 0 else '', sw(a) if a > 0 else '', vd, sw(b)] for (d, ds, a, vd), b in zip(tx, bals)]
    body = f"""<h1>Bank Rigi AG</h1><div>Private account CHF &nbsp; IBAN CH00 0000 0000 1234 5678 9</div><div>Statement period 01.12.2026 - 31.12.2026</div>
<div class='box'>Opening balance CHF {sw(opening)} &nbsp;&nbsp; Closing balance CHF {sw(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Debit', 'Credit', 'Value date', 'Balance'], rows, 'llrrlr')
    er = [row(f"{d[6:]}-{d[3:5]}-{d[:2]}", ds, a, b) for (d, ds, a, vd), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Swiss 1'234.56 amounts; value-date column between Credit and Balance")


# ------------------------------------------------------------------------------------------------ 21
@layout
def a21_yen_no_decimals():
    """Japanese bank English statement: whole-yen amounts with no decimals, yyyy/mm/dd dates."""
    opening = 482000
    tx = [("2026/12/01", "Salary Kitsune Systems KK", 385000), ("2026/12/03", "Rent Sakura Heights", -98000), ("2026/12/07", "ATM withdrawal Lawson", -20000),
          ("2026/12/12", "Card Lawson Shibuya", -1280), ("2026/12/20", "Utilities Tokyo Gas", -7843), ("2026/12/27", "Transfer from Yamada T", 12000)]
    bals = run_bal(opening, [t[2] for t in tx])
    y = lambda v: f"{abs(v):,.0f}"
    rows = [[d, ds, y(a) if a < 0 else '', y(a) if a > 0 else '', y(b)] for (d, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Hoshi Trust Bank</h1><div>Ordinary deposit account (JPY) 001-2290118</div><div>Statement period 2026/12/01 - 2026/12/31</div>
<div class='box'>Opening balance ¥{y(opening)} &nbsp;&nbsp; Closing balance ¥{y(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], rows, 'llrrr')
    er = [row(d.replace('/', '-'), ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Zero-decimal currency (JPY): no amount has a decimal point")


# ------------------------------------------------------------------------------------------------ 22
@layout
def a22_card_foreign_amount_column():
    """Card statement with Foreign Amount and Exch. Rate columns ('45.00 EUR', '1.0874')."""
    prev = 312.44
    tx = [("12/02", "PAYMENT RECEIVED - THANK YOU", "", "", -312.44), ("12/04", "HOTEL LE MARAIS PARIS", "412.00 EUR", "1.0874", 448.01),
          ("12/05", "RATP PARIS", "16.90 EUR", "1.0874", 18.38), ("12/07", "FOREIGN TRANSACTION FEE", "", "", 13.99),
          ("12/11", "WHOLE FOODS MKT #10210", "", "", 61.27), ("12/15", "LONDON UNDERGROUND TFL", "22.40 GBP", "1.2650", 28.34),
          ("12/19", "APPLE.COM/BILL", "", "", 2.99)]
    new = round(prev + sum(t[4] for t in tx), 2)
    s = lambda v: ('-' if v < 0 else '') + m(v)
    body = f"""<h1>Summit Travel Card</h1><div>Account ending 3318 &nbsp; Statement closing date December 26, 2026</div>
<div class='box'>Previous balance ${m(prev)} &nbsp;&nbsp; New balance ${m(new)}</div>""" + \
        tbl(['Date', 'Description', 'Foreign Amount', 'Exch. Rate', 'Amount (USD)'], [[a, b, c, d, s(v)] for a, b, c, d, v in tx], 'llrrr')
    er = [row('2026-' + a.replace('/', '-'), b, v) for a, b, c, d, v in tx]
    return doc(body), exp(er, prev, new, has_balance=False, card=True, notes="Foreign Amount column holds amount-like values with currency suffix")


# ------------------------------------------------------------------------------------------------ 23
@layout
def a23_section_notes_and_interest():
    """Sections with an explanatory note line between the section title and the repeated header row; amounts
    printed unsigned in every section; an 'Interest earned' section after withdrawals."""
    opening = 1000.00
    dep = [("12/04", "Mobile deposit", 220.00), ("12/15", "Payroll Juniper Foods", 1650.00)]
    wd = [("12/02", "Debit card Kroger 0311", 54.10), ("12/09", "Online bill pay Ameren Electric", 133.42), ("12/21", "Zelle to Casey M", 75.00)]
    fee = [("12/31", "Paper statement fee", 2.00)]
    inte = [("12/31", "Interest earned", 0.18)]
    closing = round(opening + sum(a for _, _, a in dep) - sum(a for _, _, a in wd) - 2.00 + 0.18, 2)
    T = lambda lst: [[d, ds, m(a)] for d, ds, a in lst]
    H = ['Date', 'Description', 'Amount']
    body = f"""<h1>Ozark Valley Bank</h1><div>Advantage Checking ****7781</div><div>Statement period December 1, 2026 to December 31, 2026</div>
<div class='box'>Beginning balance on December 1, 2026 ${m(opening)}<br>Ending balance on December 31, 2026 ${m(closing)}</div>
<h2>Deposits and other additions</h2><div class='small'>Includes transfers from your linked accounts.</div>""" + tbl(H, T(dep), 'llr') + \
        """<h2>Withdrawals and other subtractions</h2><div class='small'>Includes debit card, bill pay and Zelle payments.</div>""" + tbl(H, T(wd), 'llr') + \
        """<h2>Service fees</h2>""" + tbl(H, T(fee), 'llr') + """<h2>Interest earned</h2>""" + tbl(H, T(inte), 'llr')
    er = [row('2026-' + d.replace('/', '-'), ds, a) for d, ds, a in dep] + [row('2026-' + d.replace('/', '-'), ds, -a) for d, ds, a in wd] + \
         [row('2026-12-31', 'Paper statement fee', -2.00), row('2026-12-31', 'Interest earned', 0.18)]
    return doc(body), exp(er, opening, closing, has_balance=False, notes="Unsigned sections; note line between title and header; interest section after fees")


# ------------------------------------------------------------------------------------------------ 24
@layout
def a24_uk_balance_on_date():
    """UK app-bank statement: 'Balance on 1 December 2026' instead of opening/closing words; (GBP) headers."""
    opening = 1000.00
    tx = [("01/12/2026", "Pret A Manger London", -6.45), ("02/12/2026", "Salary Fenwick Digital", 2310.00), ("05/12/2026", "Rent to R Hughes", -950.00),
          ("13/12/2026", "TfL Travel Charge", -8.10), ("19/12/2026", "Octopus Energy", -96.00), ("28/12/2026", "Refund Asos", 34.99)]
    bals = run_bal(opening, [t[2] for t in tx])
    s = lambda v: ('-' if v < 0 else '') + m(v)
    body = f"""<h1>Flint</h1><div>Personal account &nbsp; Sort code 04-00-75 &nbsp; Account 19283746</div>
<div class='box'><table class='kv'><tr><td>Balance on 1 December 2026</td><td class='r'>£{m(opening)}</td></tr>
<tr><td>Total money in</td><td class='r'>£{m(sum(t[2] for t in tx if t[2] > 0))}</td></tr>
<tr><td>Total money out</td><td class='r'>-£{m(sum(-t[2] for t in tx if t[2] < 0))}</td></tr>
<tr><td>Balance on 31 December 2026</td><td class='r'>£{m(bals[-1])}</td></tr></table></div>""" + \
        tbl(['Date', 'Description', '(GBP) Amount', '(GBP) Balance'], [[d, ds, s(a), m(b)] for (d, ds, a), b in zip(tx, bals)], 'llrr')
    er = [row(f"{d[6:]}-{d[3:5]}-{d[:2]}", ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="'Balance on <date>' summary labels; dd/mm dates with no day > 12 on first rows")


# ------------------------------------------------------------------------------------------------ 25
@layout
def a25_weekday_dates():
    """Dates printed with the weekday: 'Wed 3 Dec'."""
    opening = 640.00
    days = [(3, "Wed"), (5, "Fri"), (8, "Mon"), (12, "Fri"), (17, "Wed"), (23, "Tue")]
    descs = [("Tesco Express Clapham", -12.80), ("Salary Orchard Analytics", 1890.00), ("Thames Water DD", -41.20),
             ("Uber Eats", -23.45), ("Transfer to Savings Pot", -300.00), ("Boots Victoria", -9.99)]
    tx = [(f"{wd} {d} Dec", ds, a, d) for (d, wd), (ds, a) in zip(days, descs)]
    bals = run_bal(opening, [t[2] for t in tx])
    rows = [[d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (d, ds, a, _), b in zip(tx, bals)]
    body = f"""<h1>Kite Bank</h1><div>Current account statement &nbsp; 1 Dec 2026 - 31 Dec 2026</div>
<div class='box'>Opening balance £{m(opening)} &nbsp;&nbsp; Closing balance £{m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Money out', 'Money in', 'Balance'], rows, 'llrrr')
    er = [row(f"2026-12-{dd:02d}", ds, a, b) for (d, ds, a, dd), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Weekday-prefixed dates")


# ------------------------------------------------------------------------------------------------ 26
@layout
def a26_colour_only_signs():
    """E-wallet statement where money out is shown only in red (no minus sign), money in in green; summary has
    Total in / Total out but no opening or closing balance, no running balance."""
    tx = [("02 Dec 2026", "Top up from bank ****2201", 200.00), ("04 Dec 2026", "Deliveroo", -18.90), ("06 Dec 2026", "Netflix", -10.99),
          ("10 Dec 2026", "Payment from Sam Wu", 25.00), ("15 Dec 2026", "Amazon UK Marketplace", -42.30), ("21 Dec 2026", "Trainline", -61.40),
          ("29 Dec 2026", "Cashback reward", 1.75)]
    tin = sum(a for _, _, a in tx if a > 0)
    tout = sum(-a for _, _, a in tx if a < 0)
    rows = ''.join(f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r' style='color:{'#c00' if a < 0 else '#080'}'>£{m(a)}</td></tr>" for d, ds, a in tx)
    body = f"""<h1>Pocketly</h1><div>Wallet statement &nbsp; December 2026</div>
<div class='box'>Total in £{m(tin)} &nbsp;&nbsp; Total out £{m(tout)}</div><div class='small'>Money out is shown in red.</div>""" + \
        tbl(['Date', 'Description', 'Amount'], [('raw', rows)], 'llr')
    mo = lambda d: dt.datetime.strptime(d, "%d %b %Y").date().isoformat()
    er = [row(mo(d), ds, a) for d, ds, a in tx]
    return doc(body), exp(er, None, None, has_balance=False, notes="Sign only in colour; Total in/out summary could be cross-checked")


# ------------------------------------------------------------------------------------------------ 27
@layout
def a27_money_in_before_out_type_codes():
    """Lloyds-style: Type code column and Money In BEFORE Money Out; 'STATEMENT OPENING BALANCE' row; 'dd Mon yy' dates."""
    opening = 1240.12
    tx = [("02 Dec 26", "CO-OP GROUP 070512", "DEB", -14.62), ("03 Dec 26", "NORTHERN RAIL PAYROLL", "BGC", 1988.40),
          ("05 Dec 26", "BRITISH GAS", "DD", -84.00), ("09 Dec 26", "A JONES RENT", "SO", -725.00), ("14 Dec 26", "M PATEL", "FPI", 60.00),
          ("20 Dec 26", "GREGGS PLC 1180", "DEB", -4.85), ("29 Dec 26", "SKY DIGITAL", "DD", -42.00)]
    bals = run_bal(opening, [t[3] for t in tx])
    rows = [["01 Dec 26", "STATEMENT OPENING BALANCE", "", "", "", m(opening)]]
    rows += [[d, ds, ty, m(a) if a > 0 else '', m(a) if a < 0 else '', m(b)] for (d, ds, ty, a), b in zip(tx, bals)]
    rows += [["31 Dec 26", "STATEMENT CLOSING BALANCE", "", "", "", m(bals[-1])]]
    body = f"""<h1>Albion Bank</h1><div>Classic Account &nbsp; Sort Code 30-99-50 &nbsp; Account Number 01928374</div><div>01 December 2026 to 31 December 2026</div>
<div class='box'>Money In £{m(sum(t[3] for t in tx if t[3] > 0))} &nbsp; Money Out £{m(sum(-t[3] for t in tx if t[3] < 0))} &nbsp; Balance on 31 December 2026 £{m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Type', 'Money In (£)', 'Money Out (£)', 'Balance (£)'], rows, 'lllrrr')
    er = [row('2026-12-' + d[:2], ds, a, b) for (d, ds, ty, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Money In column left of Money Out; type codes; in-table STATEMENT OPENING/CLOSING rows",
                          desc_note="type code (DEB/BGC) may be appended")


# ------------------------------------------------------------------------------------------------ 28
@layout
def a28_paid_in_withdrawn():
    """NatWest-style headers: 'Paid In(£)' and 'Withdrawn(£)'; BROUGHT FORWARD row."""
    opening = 512.77
    tx = [("01 DEC 2026", "OnLine Transaction  FROM E LEWIS", 120.00), ("03 DEC 2026", "Card Transaction  WAITROSE 0123", -48.60),
          ("07 DEC 2026", "Direct Debit  EE LIMITED", -32.00), ("12 DEC 2026", "Automated Credit  HARBOUR ARTS SALARY", 2104.50),
          ("16 DEC 2026", "Standing Order  RENT 14 ELM ROAD", -1100.00), ("24 DEC 2026", "Cash Withdrawal  LINK ATM 0442", -60.00)]
    bals = run_bal(opening, [t[2] for t in tx])
    rows = [["01 DEC 2026", "BROUGHT FORWARD", "", "", m(opening)]] + [[d, ds, m(a) if a > 0 else '', m(a) if a < 0 else '', m(b)] for (d, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Westgate Bank</h1><div>Select Account &nbsp; Sort Code 60-01-44 &nbsp; Account No 77120933</div><div>Period 01 DEC 2026 to 31 DEC 2026</div>
<div class='box'>Previous Balance £{m(opening)} &nbsp; Paid In £{m(sum(t[2] for t in tx if t[2] > 0))} &nbsp; Withdrawn £{m(sum(-t[2] for t in tx if t[2] < 0))} &nbsp; New Balance £{m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Paid In(£)', 'Withdrawn(£)', 'Balance(£)'], rows, 'llrrr')
    er = [row('2026-12-' + d[:2], ' '.join(ds.split()), a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="'Withdrawn' column header word; summary on one line with Previous/New Balance")


# ------------------------------------------------------------------------------------------------ 26b
@layout
def a26b_colour_only_signs_no_note():
    """Same wallet statement as a26 without the note line: the only sign information is colour."""
    tx = [("02 Dec 2026", "Top up from bank ****2201", 200.00), ("04 Dec 2026", "Deliveroo", -18.90), ("06 Dec 2026", "Netflix", -10.99),
          ("10 Dec 2026", "Payment from Sam Wu", 25.00), ("15 Dec 2026", "Amazon UK Marketplace", -42.30), ("21 Dec 2026", "Trainline", -61.40),
          ("29 Dec 2026", "Cashback reward", 1.75)]
    tin = sum(a for _, _, a in tx if a > 0)
    tout = sum(-a for _, _, a in tx if a < 0)
    rows = ''.join(f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r' style='color:{'#c00' if a < 0 else '#080'}'>£{m(a)}</td></tr>" for d, ds, a in tx)
    body = f"""<h1>Pocketly</h1><div>Wallet statement &nbsp; December 2026</div>
<div class='box'>Total in £{m(tin)} &nbsp;&nbsp; Total out £{m(tout)}</div>""" + tbl(['Date', 'Description', 'Amount'], [('raw', rows)], 'llr')
    mo = lambda d: dt.datetime.strptime(d, "%d %b %Y").date().isoformat()
    return doc(body), exp([row(mo(d), ds, a) for d, ds, a in tx], None, None, has_balance=False, notes="Sign only in colour, no note line")


# ------------------------------------------------------------------------------------------------ 29
@layout
def a29_low_balances_under_100():
    """Student account whose opening and closing balances are under 100 (42.10 and 8.75); signed amounts, no running balance."""
    opening = 42.10
    tx = [("12/02/2026", "CAMPUS DINING HALL CARD", -12.00), ("12/05/2026", "TRANSFER FROM PARENT ACCT", 100.00),
          ("12/11/2026", "BOOKSTORE TEXTBOOK", -63.35), ("12/19/2026", "BUS PASS RENEWAL", -58.00)]
    closing = round(opening + sum(t[2] for t in tx), 2)
    s = lambda v: ('-' if v < 0 else '') + m(v)
    body = f"""<h1>Campus Credit Union</h1><div>Student Checking ****0071</div><div>Statement period 12/01/2026 - 12/31/2026</div>
<div class='box'>Beginning balance ${m(opening)} &nbsp;&nbsp; Ending balance ${m(closing)}</div>""" + \
        tbl(['Date', 'Description', 'Amount'], [[d, ds, s(a)] for d, ds, a in tx], 'llr')
    er = [row(f"{d[6:]}-{d[:2]}-{d[3:5]}", ds, a) for d, ds, a in tx]
    return doc(body), exp(er, opening, closing, has_balance=False, notes="Opening/closing below 100 look like dd.dd dates to the summary reader")


# ------------------------------------------------------------------------------------------------ 30
@layout
def a30_unicode_minus():
    """Typographic minus sign (U+2212) on money out and on a negative balance, as some app banks print."""
    opening = 85.40
    tx = [("01 Dec 2026", "Card payment Lidl GB", -23.18), ("02 Dec 2026", "Direct debit Vodafone", -82.00), ("05 Dec 2026", "Salary Brookfield Care", 1620.00),
          ("09 Dec 2026", "Card payment Shell Bristol", -55.10), ("16 Dec 2026", "Transfer to J Ahmed", -400.00), ("29 Dec 2026", "Refund Zara UK", 29.99)]
    bals = run_bal(opening, [t[2] for t in tx])
    U = '\u2212'
    s = lambda v: (U if v < 0 else '+') + '£' + m(v)
    b = lambda v: (U if v < 0 else '') + '£' + m(v)
    body = f"""<h1>Brightwater</h1><div>Current account &nbsp; Sort code 23-11-80 &nbsp; Account 66120933</div><div>1 December 2026 - 31 December 2026</div>
<div class='box'>Opening balance £{m(opening)} &nbsp;&nbsp; Closing balance £{m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Amount', 'Balance'], [[d, ds, s(a), b(bl)] for (d, ds, a), bl in zip(tx, bals)], 'llrr')
    mo = lambda d: dt.datetime.strptime(d, "%d %b %Y").date().isoformat()
    return doc(body), exp([row(mo(d), ds, a, bl) for (d, ds, a), bl in zip(tx, bals)], opening, bals[-1], notes="U+2212 minus on amounts and balances")


# ------------------------------------------------------------------------------------------------ 31
@layout
def a31_za_space_thousands_cr_suffix():
    """FNB-style South African statement: '12 345.67Cr' (space thousands, dot decimal, Cr on credits, debits unmarked),
    and an 'Accrued Bank Charges' column to the right of Balance."""
    opening = 8420.15
    tx = [("02 Dec", "Magtape Credit Salary Kudu Mining", 18250.00, ""), ("03 Dec", "POS Purchase Checkers Sandton", -1345.20, "3.50"),
          ("05 Dec", "Debit Order Discovery Health", -4210.00, ""), ("09 Dec", "FNB App Payment To Landlord Rent", -9500.00, "4.95"),
          ("14 Dec", "ATM Cash Rosebank Mall", -1000.00, "11.00"), ("20 Dec", "Internet Pmt From T Mokoena", 650.00, ""),
          ("31 Dec", "#Monthly Account Fee", -199.00, "")]
    bals = run_bal(opening, [t[2] for t in tx])
    za = lambda v: f"{abs(v):,.2f}".replace(',', ' ')
    amt = lambda v: za(v) + ('Cr' if v > 0 else '')
    bal = lambda v: za(v) + ('Cr' if v >= 0 else 'Dr')
    rows = [[d, ds, amt(a), bal(b), ch] for (d, ds, a, ch), b in zip(tx, bals)]
    body = f"""<h1>Springbok National Bank</h1><div>Gold Cheque Account 62 0012 3456</div><div>Statement Period : 01 December 2026 to 31 December 2026</div>
<div class='box'>Opening Balance {bal(opening)} &nbsp;&nbsp; Closing Balance {bal(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Amount', 'Balance', 'Accrued Bank Charges'], rows, 'llrrr')
    er = [row('2026-12-' + d[:2], ds, a, b) for (d, ds, a, ch), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Space thousands with dot decimal; Cr-only marking; Accrued Bank Charges column (info only)")


# ------------------------------------------------------------------------------------------------ 32
@layout
def a32_ledger_balance_header():
    """West-African-style statement whose balance column is headed 'Ledger Balance'; Trans. Date and Value Date."""
    opening = 254300.00
    tx = [("02-Dec-2026", "03-Dec-2026", "TRF FROM ADEBAYO O/SALARY DEC", 0, 385000.00), ("04-Dec-2026", "04-Dec-2026", "POS PURCHASE SHOPRITE IKEJA", 18450.75, 0),
          ("09-Dec-2026", "09-Dec-2026", "ATM WDL LEKKI PHASE 1", 40000.00, 0), ("15-Dec-2026", "15-Dec-2026", "TRF TO IKEDI CONSTRUCTION LTD", 150000.00, 0),
          ("21-Dec-2026", "22-Dec-2026", "AIRTIME PURCHASE MTN", 2000.00, 0), ("31-Dec-2026", "31-Dec-2026", "SMS ALERT CHARGES DEC", 120.00, 0)]
    bals = run_bal(opening, [c - d for _, _, _, d, c in tx])
    rows = [[t, v, ds, m(d) if d else '', m(c) if c else '', m(b)] for (t, v, ds, d, c), b in zip(tx, bals)]
    body = f"""<h1>Lagoon Trust Bank Plc</h1><div>Current Account 0123456789</div><div>Statement Period: 01-Dec-2026 to 31-Dec-2026</div>
<div class='box'>Opening Balance {m(opening)} &nbsp;&nbsp; Closing Balance {m(bals[-1])}</div>""" + \
        tbl(['Trans. Date', 'Value Date', 'Narration', 'Debits', 'Credits', 'Ledger Balance'], rows, 'lllrrr')
    mo = lambda d: dt.datetime.strptime(d, "%d-%b-%Y").date().isoformat()
    er = [row(mo(t), ds, c - d, b) for (t, v, ds, d, c), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="'Ledger Balance' header; dd-Mon-yyyy dates")


# ------------------------------------------------------------------------------------------------ 33
@layout
def a33_fake_bold_double_drawn():
    """Header row, opening/closing lines and the summary drawn twice with a 0.4pt offset (fake bold, as line-printer
    style generators do), so pdf.js returns every bold word twice at almost the same spot."""
    opening = 1500.00
    tx = [("12/02", "POS DEBIT HARRIS TEETER #88", -61.12), ("12/05", "DIRECT DEPOSIT BLUE RIDGE TEXTILES", 1745.00), ("12/09", "CHECK 2210", -400.00),
          ("12/14", "ACH DEBIT DUKE ENERGY", -152.38), ("12/22", "ATM WITHDRAWAL 5 POINTS", -100.00), ("12/31", "INTEREST PAID", 0.42)]
    bals = run_bal(opening, [t[2] for t in tx])
    fb = lambda s: f"<span class='fb'>{e(s)}<span class='fb2'>{e(s)}</span></span>"
    heads = [fb(h) for h in ['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance']]
    rows = [('raw', f"<tr><td></td><td>{fb('BEGINNING BALANCE')}</td><td></td><td></td><td class='r'>{fb(m(opening))}</td></tr>")]
    rows += [[d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (d, ds, a), b in zip(tx, bals)]
    rows += [('raw', f"<tr><td></td><td>{fb('ENDING BALANCE')}</td><td></td><td></td><td class='r'>{fb(m(bals[-1]))}</td></tr>")]
    body = f"""<h1>Piedmont Mill Bank</h1><div>Statement period 12/01/2026 - 12/31/2026</div>""" + tbl(heads, rows, 'llrrr')
    css = ".fb { position: relative; display: inline-block; } .fb2 { position: absolute; left: 0.4pt; top: 0; }"
    er = [row('2026-' + d.replace('/', '-'), ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body, css=css), exp(er, opening, bals[-1], notes="Fake bold: header and balance lines double-drawn 0.4pt apart")


# ------------------------------------------------------------------------------------------------ 34
@layout
def a34_uk_carried_forward_every_page():
    """HSBC-style UK statement over 3 pages with no summary box: each page ends 'BALANCE CARRIED FORWARD' and the next
    starts 'BALANCE BROUGHT FORWARD'; date only on the first row of a day, balance only on the last row of a day,
    payment type codes (VIS, DD, CR, ))), BP) at the start of the details."""
    rnd = random.Random(34)
    opening = 2140.66
    types = [("VIS", "TESCO STORES 2291"), ("VIS", "PRET A MANGER"), (")))", "COSTA COFFEE"), ("DD", "BRITISH GAS"), ("DD", "TV LICENCE MBP"),
             ("BP", "J SMITH ROOM RENT"), ("VIS", "AMAZON.CO.UK"), (")))", "TFL TRAVEL CH"), ("VIS", "SAINSBURYS S/MKTS"), ("DD", "VIRGIN MEDIA")]
    tx = []
    day = 1
    for i in range(44):
        if i % 3 == 0:
            day += 1 if day < 30 else 0
        if i in (5, 27):
            tx.append((day, "CR", "ORBIT LOGISTICS SALARY", 2210.00))
        else:
            t, dsc = rnd.choice(types)
            tx.append((day, t, dsc, -round(rnd.uniform(2, 90), 2)))
    bals = run_bal(opening, [t[3] for t in tx])
    per_page = [tx[:16], tx[16:32], tx[32:]]
    hd = ['Date', 'Payment type and details', 'Paid out', 'Paid in', 'Balance']
    body = """<h1>Thameside Bank plc</h1><div>Mr A Example &nbsp; Sort Code 40-11-62 &nbsp; Account Number 91827364</div>
<div>Your Statement 1 December to 31 December 2026</div>"""
    idx = 0
    er = []
    bal_before = opening
    for pi, chunk in enumerate(per_page):
        if pi:
            body += f"<div class='pb'></div><div class='small'>Sort Code 40-11-62 &nbsp; Account Number 91827364 &nbsp; Sheet {pi + 1}</div>"
        rows = [['', 'BALANCE BROUGHT FORWARD', '', '', m(bal_before)]]
        for j, t in enumerate(chunk):
            gi = idx + j
            first = gi == 0 or tx[gi - 1][0] != t[0]
            last = gi == len(tx) - 1 or tx[gi + 1][0] != t[0] or j == len(chunk) - 1
            dstr = f"{t[0]:02d} Dec 26"
            rows.append([dstr if first or j == 0 else '', f"{t[1]} {t[2]}", m(t[3]) if t[3] < 0 else '', m(t[3]) if t[3] > 0 else '', m(bals[gi]) if last else ''])
            er.append(row(f"2026-12-{t[0]:02d}", f"{t[1]} {t[2]}", t[3], bals[gi] if last else None))
        idx += len(chunk)
        bal_before = bals[idx - 1]
        rows.append(['', 'BALANCE CARRIED FORWARD', '', '', m(bal_before)])
        body += tbl(hd, rows, 'llrrr')
    return doc(body), exp(er, opening, bals[-1], notes="Carried forward on every page; no summary box; closing = last carried forward")


# ------------------------------------------------------------------------------------------------ 35
@layout
def a35_trailing_plus_minus():
    """Amounts with a trailing sign on both sides: '1,200.00+' and '45.00-'."""
    opening = 610.00
    tx = [("03.12.26", "Card payment Konzum Zagreb", -45.00), ("05.12.26", "Salary Adria Shipping d.o.o.", 1200.00), ("10.12.26", "Utility HEP Elektra", -88.14),
          ("15.12.26", "Cash withdrawal ATM 0412", -100.00), ("22.12.26", "Transfer from M. Kovac", 75.00), ("31.12.26", "Account maintenance", -3.50)]
    bals = run_bal(opening, [t[2] for t in tx])
    s = lambda v: m(v) + ('-' if v < 0 else '+')
    body = f"""<h1>Dalmatia Commerce Bank</h1><div>Current account (EUR) HR00 0000 0000 0000 1234 5</div><div>Statement period 01.12.2026 - 31.12.2026</div>
<div class='box'>Opening balance {m(opening)} &nbsp;&nbsp; Closing balance {m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Amount', 'Balance'], [[d, ds, s(a), m(b)] for (d, ds, a), b in zip(tx, bals)], 'llrr')
    er = [row(f"20{d[6:]}-{d[3:5]}-{d[:2]}", ds, a, b) for (d, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Trailing + for credits and trailing - for debits")


# ------------------------------------------------------------------------------------------------ 36
@layout
def a36_value_date_before_transaction_date():
    """ICICI-style column order: Value Date | Transaction Date | Cheque Number | Transaction Remarks | Withdrawal | Deposit | Balance.
    Value dates differ from transaction dates on several rows; the CSV date must be the transaction date."""
    opening = 48250.00
    tx = [("03/12/2026", "02/12/2026", "", "UPI/DMART AVENUE/PAYMENT", -2318.40), ("05/12/2026", "05/12/2026", "", "NEFT-SALARY-VERTEX SOFTLABS PVT LTD", 92500.00),
          ("08/12/2026", "06/12/2026", "000112", "CHQ PAID-MAHESH ESTATES RENT", -28000.00), ("12/12/2026", "11/12/2026", "", "ATM/CASH WDL/ANDHERI E", -10000.00),
          ("16/12/2026", "16/12/2026", "", "BIL/ONL/TATA POWER", -3140.00), ("23/12/2026", "21/12/2026", "", "UPI/SWIGGY/FOOD", -486.00),
          ("31/12/2026", "31/12/2026", "", "INT.PD:01-10-2026 TO 31-12-2026", 412.00)]
    bals = run_bal(opening, [t[4] for t in tx])
    rows = [[v, t, c, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (v, t, c, ds, a), b in zip(tx, bals)]
    body = f"""<h1>Sahyadri Bank Ltd</h1><div>Savings Account 0012 0100 4471</div><div>Statement of transactions for the period 01/12/2026 to 31/12/2026</div>
<div class='box'>Opening Balance INR {m(opening)} &nbsp;&nbsp; Closing Balance INR {m(bals[-1])}</div>""" + \
        tbl(['Value Date', 'Transaction Date', 'Cheque Number', 'Transaction Remarks', 'Withdrawal Amount (INR)', 'Deposit Amount (INR)', 'Balance (INR)'], rows, 'llllrrr')
    er = [row(f"{t[6:]}-{t[3:5]}-{t[:2]}", ds, a, b) for (v, t, c, ds, a), b in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], notes="Value Date column before Transaction Date; expected date = transaction date")


# ------------------------------------------------------------------------------------------------ 37
@layout
def a37_card_post_date_before_trans_date():
    """US Bank-style card: Post Date | Trans Date | Ref # | Transaction Description | Amount. Trans date is 1-3 days earlier."""
    prev = 645.18
    tx = [("12/02", "11/30", "2469216", "PAYMENT THANK YOU", -645.18), ("12/03", "12/01", "8811342", "KWIK TRIP 0412 EAU CLAIRE WI", 38.40),
          ("12/06", "12/04", "5520193", "FESTIVAL FOODS #31 EAU CLAIRE WI", 112.63), ("12/09", "12/08", "7712044", "SPOTIFY USA 877-778-1161 NY", 11.99),
          ("12/15", "12/12", "3390118", "MENARDS EAU CLAIRE WI", 246.70), ("12/22", "12/21", "6602251", "XCEL ENERGY 800-895-4999 MN", 98.12),
          ("12/27", "12/24", "1188420", "CULVERS OF EAU CLAIRE WI", 23.85)]
    new = round(prev + sum(t[4] for t in tx), 2)
    s = lambda v: ('-$' if v < 0 else '$') + m(v)
    body = f"""<h1>North Country Bank Visa Signature</h1><div>Account ending 9031 &nbsp; Closing Date 12/27/2026</div>
<div class='box'><table class='kv'><tr><td>Previous Balance</td><td class='r'>{s(prev)}</td></tr><tr><td>Payments</td><td class='r'>-{s(645.18)[1:]}</td></tr>
<tr><td>Purchases and Other Debits</td><td class='r'>{s(sum(t[4] for t in tx if t[4] > 0))}</td></tr><tr><td>New Balance</td><td class='r'>{s(new)}</td></tr></table></div>""" + \
        tbl(['Post Date', 'Trans Date', 'Ref #', 'Transaction Description', 'Amount'], [[p, t, r, ds, s(a)] for p, t, r, ds, a in tx], 'lllll'.replace('lllll', 'llllr'))
    er = [row('2026-' + t.replace('/', '-'), ds, a) for p, t, r, ds, a in tx]
    return doc(body), exp(er, prev, new, has_balance=False, card=True, notes="Post Date column left of Trans Date; expected date = transaction date")


# ------------------------------------------------------------------------------------------------ 38
@layout
def a38_side_by_side_deposits_withdrawals():
    """Small credit-union layout: Deposits table on the left half and Withdrawals table on the right half of the page,
    side by side at the same heights."""
    opening = 730.00
    dep = [("12/01", "Payroll Mesa Verde Schools", 1840.00), ("12/08", "Mobile deposit", 120.00), ("12/15", "Payroll Mesa Verde Schools", 1840.00),
           ("12/22", "Transfer from savings", 300.00)]
    wd = [("12/02", "Rent Canyon Ridge Apts", 1450.00), ("12/05", "Smith's Food #4410", 96.18), ("12/09", "Xcel Energy", 88.40),
          ("12/14", "Chevron 0412", 51.22), ("12/19", "Verizon Wireless", 74.99), ("12/28", "Costco #0118", 212.60)]
    closing = round(opening + sum(a for _, _, a in dep) - sum(a for _, _, a in wd), 2)
    left = tbl(['Date', 'Description', 'Amount'], [[d, ds, m(a)] for d, ds, a in dep], 'llr')
    right = tbl(['Date', 'Description', 'Amount'], [[d, ds, m(a)] for d, ds, a in wd], 'llr')
    body = f"""<h1>Mesa Verde Credit Union</h1><div>Share Draft ****4471</div><div>Statement period December 1, 2026 - December 31, 2026</div>
<div class='box'>Beginning balance ${m(opening)} &nbsp;&nbsp; Ending balance ${m(closing)}</div>
<table style='width:100%'><tr><td style='width:49%;vertical-align:top'><b>Deposits and credits</b>{left}</td><td style='width:2%'></td>
<td style='width:49%;vertical-align:top'><b>Withdrawals and debits</b>{right}</td></tr></table>"""
    er = [row('2026-' + d.replace('/', '-'), ds, a) for d, ds, a in dep] + [row('2026-' + d.replace('/', '-'), ds, -a) for d, ds, a in wd]
    return doc(body), exp(er, opening, closing, has_balance=False, notes="Deposits and withdrawals tables side by side (two columns of tables)",
                          order_free=True)


# ------------------------------------------------------------------------------------------------ 39
@layout
def a39_p2p_from_to_columns():
    """Venmo-style person-to-person statement: Date | Type | Note | From | To | Amount with '+ $25.00' / '- $12.00'."""
    tx = [("12/02/2026", "Payment", "rent split", "Avery Lin", "Jordan Park", -650.00), ("12/04/2026", "Payment", "pizza", "Sam Ortiz", "Avery Lin", 12.50),
          ("12/09/2026", "Charge", "concert tix", "Avery Lin", "Riley Kim", -88.00), ("12/14/2026", "Standard Transfer", "", "Avery Lin", "Bank ****2201", -200.00),
          ("12/20/2026", "Payment", "gas money", "Dana Wu", "Avery Lin", 30.00)]
    s = lambda v: ('- $' if v < 0 else '+ $') + m(v)
    body = """<h1>Fennel</h1><div>Account statement for Avery Lin &nbsp; December 1, 2026 - December 31, 2026</div>
<div class='box'>Beginning amount $1,040.00 &nbsp;&nbsp; Ending amount $144.50</div>""" + \
        tbl(['Date', 'Type', 'Note', 'From', 'To', 'Amount'], [[d, t, n, f, to, s(a)] for d, t, n, f, to, a in tx], 'lllllr')
    er = [row(f"{d[6:]}-{d[:2]}-{d[3:5]}", f"{t} {n} {f} {to}".replace('  ', ' ').strip(), a) for d, t, n, f, to, a in tx]
    return doc(body), exp(er, None, None, has_balance=False, notes="P2P From/To columns; description = type + note + from + to")


# ------------------------------------------------------------------------------------------------ 40
@layout
def a40_year_end_summary_table():
    """December statement with a '2026 year-end summary' table after the transactions: one row per month with Date,
    Deposits, Withdrawals and Ending balance. These monthly rows are not transactions."""
    opening = 1310.25
    tx = [("12/03", "ACH CREDIT PAYROLL ARBOR HEALTH", 2050.00), ("12/06", "DEBIT CARD KROGER #0911", -84.17), ("12/11", "ONLINE PMT CITY UTILITIES", -132.50),
          ("12/17", "ACH CREDIT PAYROLL ARBOR HEALTH", 2050.00), ("12/23", "ACH DEBIT MORTGAGE LAKEVIEW LN", -1688.00), ("12/30", "DEBIT CARD AMAZON MKTPL", -41.29)]
    bals = run_bal(opening, [t[2] for t in tx])
    rows = [[d, ds, m(a) if a < 0 else '', m(a) if a > 0 else '', m(b)] for (d, ds, a), b in zip(tx, bals)]
    rnd = random.Random(40)
    ye = []
    b = 900.00
    for mo in range(1, 13):
        dpos, wdr = round(rnd.uniform(3800, 4300), 2), round(rnd.uniform(3600, 4200), 2)
        b = round(b + dpos - wdr, 2)
        last = (dt.date(2026, mo % 12 + 1, 1) - dt.timedelta(days=1)) if mo < 12 else dt.date(2026, 12, 31)
        ye.append([last.strftime('%m/%d/%Y'), m(dpos), m(wdr), m(b)])
    body = f"""<h1>Heartland Savings Bank</h1><div>Classic Checking ****6203</div><div>Statement period: December 1, 2026 - December 31, 2026</div>
<div class='box'>Beginning balance ${m(opening)} &nbsp;&nbsp; Ending balance ${m(bals[-1])}</div>""" + \
        tbl(['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], rows, 'llrrr') + \
        "<h2>2026 year-end summary</h2>" + tbl(['Date', 'Deposits', 'Withdrawals', 'Ending balance'], ye, 'lrrr')
    er = [row('2026-' + d.replace('/', '-'), ds, a, bb) for (d, ds, a), bb in zip(tx, bals)]
    return doc(body), exp(er, opening, bals[-1], exclude=[], notes="Year-end monthly summary table after transactions must not add rows")


def main():
    flt = sys.argv[1] if len(sys.argv) > 1 else ''
    for name, fn in LAYOUTS.items():
        if flt not in name:
            continue
        h, x = fn()
        x["name"] = name
        x["doc"] = (fn.__doc__ or '').strip()
        hp = os.path.join(OUT, name + '.html')
        pp = os.path.join(OUT, name + '.pdf')
        with open(hp, 'w', encoding='utf-8') as f:
            f.write(h)
        with open(os.path.join(OUT, name + '.json'), 'w', encoding='utf-8') as f:
            json.dump(x, f, indent=1, ensure_ascii=False)
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={pp}', 'file://' + hp],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print('wrote', name, len(x['rows']), 'rows')


if __name__ == '__main__':
    main()
