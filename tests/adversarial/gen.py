#!/usr/bin/env python3
"""Adversarial statement generator for Statement to CSV.

Every statement here is synthetic: fictitious banks, people, merchants and account numbers.
Each layout is modelled on a common real-world statement style. For each one this writes
NAME.html, NAME.pdf (printed by headless Chrome) and NAME.json (the expected result).

Run: python3 tests/adversarial/gen.py
"""
import json, os, subprocess, html

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
os.makedirs(OUT, exist_ok=True)

BASE_CSS = """
@page { size: Letter; margin: 0.5in; }
body { font-family: Helvetica, Arial, sans-serif; font-size: 9pt; color: #111; }
table { border-collapse: collapse; }
td, th { padding: 2px 6px; }
.r { text-align: right; }
h1 { font-size: 14pt; margin: 0 0 4px; }
h2 { font-size: 10.5pt; margin: 14px 0 4px; }
.small { font-size: 7.5pt; color: #444; }
"""


def m(v, style='plain', cur=''):
    """Format an amount. style: plain (1,234.56), neg ('-1,234.56'), paren, trail ('1,234.56-'), eu (1.234,56)"""
    a = abs(v)
    s = f"{a:,.2f}"
    if style == 'eu':
        s = s.replace(',', 'X').replace('.', ',').replace('X', '.')
    if style == 'lakh':
        whole, dec = f"{a:.2f}".split('.')
        if len(whole) > 3:
            head, tail = whole[:-3], whole[-3:]
            parts = []
            while len(head) > 2:
                parts.insert(0, head[-2:]); head = head[:-2]
            if head: parts.insert(0, head)
            whole = ','.join(parts) + ',' + tail
        s = whole + '.' + dec
    s = cur + s
    if v < 0:
        if style in ('neg', 'eu', 'lakh', 'plain'):
            s = '-' + s
        elif style == 'paren':
            s = '(' + s + ')'
        elif style == 'trail':
            s = s + '-'
    return s


def running(opening, amounts):
    out, b = [], opening
    for a in amounts:
        b = round(b + a, 2); out.append(b)
    return out


def e(s):
    return html.escape(s)


def write(name, body, expected, css=''):
    hp = os.path.join(OUT, name + '.html')
    pp = os.path.join(OUT, name + '.pdf')
    with open(hp, 'w') as f:
        f.write(f"<!doctype html><html><head><meta charset='utf-8'><style>{BASE_CSS}{css}</style></head><body>{body}</body></html>")
    prof = os.path.join(OUT, '.chrome-profile')
    for attempt in range(3):
        try:
            subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', f'--user-data-dir={prof}',
                            '--no-first-run', '--no-default-browser-check', f'--print-to-pdf={pp}', 'file://' + hp],
                           check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
            break
        except subprocess.TimeoutExpired:
            print('  chrome timed out, retrying', name)
    expected['name'] = name
    with open(os.path.join(OUT, name + '.json'), 'w') as f:
        json.dump(expected, f, indent=1)
    print('wrote', name)


def T(date, desc, amount, balance=None):
    return {'date': date, 'description': desc, 'amount': round(amount, 2), 'balance': balance}


# =====================================================================================
# A01  Sectioned US checking (Chase-like): summary box with counts, sections with positive
#      amounts, CHECKS PAID with check number first, DAILY ENDING BALANCE grid.
# =====================================================================================
def a01():
    opening = 4210.55
    dep = [('11/03', 'Payroll Deposit Example Corp PPD ID: 0000000001', 2150.00),
           ('11/17', 'Payroll Deposit Example Corp PPD ID: 0000000001', 2150.00),
           ('11/21', 'Remote Online Deposit 1', 300.00)]
    chk = [('1041', '11/08', 120.00), ('1042', '11/15', 85.50)]
    atm = [('11/02', 'Card Purchase 11/01 Corner Grocery Anytown ST Card 0000', 54.21),
           ('11/05', 'Card Purchase 11/04 Fuel Stop 22 Anytown ST Card 0000', 38.90),
           ('11/12', 'ATM Withdrawal 11/12 100 Main St Anytown ST Card 0000', 200.00),
           ('11/26', 'Card Purchase 11/25 Online Books Example.com Card 0000', 23.99)]
    ele = [('11/07', 'Example Power Co Utility Pmt PPD ID: 0000000002', 132.45),
           ('11/14', 'Zelle Payment To Sample Roommate 0000000003', 600.00),
           ('11/28', 'Example Mortgage Co Mtg Pmt PPD ID: 0000000004', 1450.00)]
    fee = [('11/30', 'Monthly Service Fee', 12.00)]
    txns = []
    for d, ds, a in dep: txns.append(T('2026-' + d.replace('/', '-'), ds, a))
    for n, d, a in chk: txns.append(T('2026-' + d.replace('/', '-'), f'Check {n}', -a))
    for d, ds, a in atm + ele + fee: txns.append(T('2026-' + d.replace('/', '-'), ds, -a))
    tot = lambda l: round(sum(x[-1] for x in l), 2)
    closing = round(opening + sum(t['amount'] for t in txns), 2)
    # daily ending balances
    by = sorted(txns, key=lambda t: t['date'])
    daily, b = [], opening
    for t in by:
        b = round(b + t['amount'], 2)
        if daily and daily[-1][0] == t['date']: daily[-1] = (t['date'], b)
        else: daily.append((t['date'], b))

    def sect(title, rows, total_label, first_money=True):
        h = f"<h2>{title}</h2><table style='width:100%'><tr><th style='text-align:left;width:60px'>DATE</th><th style='text-align:left'>DESCRIPTION</th><th class='r' style='width:90px'>AMOUNT</th></tr>"
        for i, (d, ds, a) in enumerate(rows):
            h += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{'$' if i == 0 else ''}{m(a)}</td></tr>"
        h += f"<tr><td colspan=2><b>{total_label}</b></td><td class='r'><b>${m(tot(rows))}</b></td></tr></table>"
        return h

    body = f"""
<div class='small'>Example National Bank, N.A.<br>P O Box 1209<br>Sampleville, ST 00000</div>
<h1>Example Total Checking</h1>
<div>November 1, 2026 through November 30, 2026</div>
<div>Account Number: 000000000000</div>
<h2>CHECKING SUMMARY</h2>
<table>
<tr><td></td><td class='r'>INSTANCES</td><td class='r'>AMOUNT</td></tr>
<tr><td>Beginning Balance</td><td></td><td class='r'>${m(opening)}</td></tr>
<tr><td>Deposits and Additions</td><td class='r'>3</td><td class='r'>{m(tot(dep))}</td></tr>
<tr><td>Checks Paid</td><td class='r'>2</td><td class='r'>-{m(tot(chk))}</td></tr>
<tr><td>ATM &amp; Debit Card Withdrawals</td><td class='r'>4</td><td class='r'>-{m(tot(atm))}</td></tr>
<tr><td>Electronic Withdrawals</td><td class='r'>3</td><td class='r'>-{m(tot(ele))}</td></tr>
<tr><td>Fees</td><td class='r'>1</td><td class='r'>-{m(tot(fee))}</td></tr>
<tr><td><b>Ending Balance</b></td><td class='r'>13</td><td class='r'><b>${m(closing)}</b></td></tr>
</table>
{sect('DEPOSITS AND ADDITIONS', dep, 'Total Deposits and Additions')}
<h2>CHECKS PAID</h2>
<table style='width:100%'><tr><th style='text-align:left;width:70px'>CHECK NO.</th><th style='text-align:left'>DESCRIPTION</th><th style='text-align:left;width:70px'>DATE PAID</th><th class='r' style='width:90px'>AMOUNT</th></tr>
""" + ''.join(f"<tr><td>{n}</td><td>^</td><td>{d}</td><td class='r'>${m(a)}</td></tr>" for n, d, a in chk) + f"""
<tr><td colspan=3><b>Total Checks Paid</b></td><td class='r'><b>${m(tot(chk))}</b></td></tr></table>
{sect('ATM &amp; DEBIT CARD WITHDRAWALS', atm, 'Total ATM &amp; Debit Card Withdrawals')}
{sect('ELECTRONIC WITHDRAWALS', ele, 'Total Electronic Withdrawals')}
{sect('FEES', fee, 'Total Fees')}
<h2>DAILY ENDING BALANCE</h2>
<table style='width:100%'><tr>""" + ''.join("<th style='text-align:left'>DATE</th><th class='r'>AMOUNT</th>" for _ in range(3)) + "</tr>"
    rows = [daily[i:i + 3] for i in range(0, len(daily), 3)]
    for r in rows:
        body += '<tr>' + ''.join(f"<td>{d[5:7]}/{d[8:]}</td><td class='r'>{m(v)}</td>" for d, v in r) + '</tr>'
    body += '</table>'
    write('A01-sectioned-checking', body, {
        'layout': 'US sectioned checking (Chase-like): summary box with instance counts, DEPOSITS / CHECKS PAID / ATM & DEBIT CARD WITHDRAWALS / ELECTRONIC WITHDRAWALS / FEES sections with unsigned amounts, DAILY ENDING BALANCE grid (DATE AMOUNT x3)',
        'opening': opening, 'closing': closing, 'has_balance': False, 'sign': 'bank',
        'txns': sorted(txns, key=lambda t: 0) })


# =====================================================================================
# A02  US checking "transaction detail" with Beginning Balance row, signed amounts, running
#      balance, descriptions that contain dates and amounts, zero-amount row, two pages,
#      bank return address with ZIP+4 that looks like a year.
# =====================================================================================
def a02():
    opening = 1820.40
    rows = [('11/02', 'Card Purchase 11/01 Coffee Example Anytown ST Card 0000', -4.75),
            ('11/03', 'Online Transfer To Sav ...0000 Transaction#: 12345678 11/03 50.00 Ref', -50.00),
            ('11/03', 'Zelle Payment From Sample Friend 0000000005', 45.00),
            ('11/05', 'Recurring Card Purchase 11/05 Example Streaming Card 0000', -15.49),
            ('11/06', 'ATM Fee Rebate', 0.00),
            ('11/07', 'Payroll Deposit Example Corp PPD ID: 0000000001', 2150.00),
            ('11/09', 'Check # 1043', -250.00),
            ('11/12', 'Card Purchase With Pin 11/12 Hardware Example Anytown ST Card 0000', -1204.33),
            ('11/14', 'Example Insurance Co Ins Prem PPD ID: 0000000006', -98.10),
            ('11/16', 'Card Purchase 11/14 Pizza Example 2 For 1 Anytown ST Card 0000', -21.50),
            ('11/18', 'Online Payment 9988776655 To Example Card Services 11/18', -300.00),
            ('11/20', 'Remote Online Deposit 1', 125.00),
            ('11/21', 'Payroll Deposit Example Corp PPD ID: 0000000001', 2150.00),
            ('11/23', 'Card Purchase 11/22 Grocery Example #0042 Anytown ST Card 0000', -87.62),
            ('11/24', 'Card Purchase 11/23 Fuel Example 17 Anytown ST Card 0000', -41.00),
            ('11/25', 'Venmo Payment 1000000001 Web ID: 0000000007', -60.00),
            ('11/27', 'Card Purchase 11/26 Pharmacy Example Anytown ST Card 0000', -12.99),
            ('11/28', 'Example Mortgage Co Mtg Pmt PPD ID: 0000000004', -1450.00),
            ('11/30', 'Interest Payment', 0.12)]
    bals = running(opening, [r[2] for r in rows])
    closing = bals[-1]
    txns = [T('2026-' + d.replace('/', '-'), ds, a, b) for (d, ds, a), b in zip(rows, bals)]

    def table(rs, bs, first, last):
        h = "<table style='width:100%'><tr><th style='text-align:left;width:50px'>DATE</th><th style='text-align:left'>DESCRIPTION</th><th class='r' style='width:80px'>AMOUNT</th><th class='r' style='width:90px'>BALANCE</th></tr>"
        if first: h += f"<tr><td></td><td>Beginning Balance</td><td></td><td class='r'>${m(opening)}</td></tr>"
        for (d, ds, a), b in zip(rs, bs):
            h += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a)}</td><td class='r'>{m(b)}</td></tr>"
        if last: h += f"<tr><td></td><td>Ending Balance</td><td></td><td class='r'>${m(closing)}</td></tr>"
        return h + '</table>'

    body = f"""
<div class='small'>Example National Bank, N.A.<br>PO Box 2041<br>Anytown, ST 00000-2041</div>
<h1>Example Checking</h1>
<div>November 1, 2026 through November 30, 2026 &nbsp;&nbsp; Account Number: 000000000000</div>
<h2>CHECKING SUMMARY</h2>
<table><tr><td>Beginning Balance</td><td class='r'>${m(opening)}</td></tr>
<tr><td>Ending Balance</td><td class='r'>${m(closing)}</td></tr></table>
<h2>TRANSACTION DETAIL</h2>
{table(rows[:11], bals[:11], True, False)}
<div style='page-break-before:always'></div>
<div class='small'>November 1, 2026 through November 30, 2026 &nbsp; Page 2 of 2</div>
<h2>TRANSACTION DETAIL (continued)</h2>
{table(rows[11:], bals[11:], False, True)}
"""
    write('A02-detail-zip-year', body, {
        'layout': 'US checking transaction detail (Chase-like): Beginning/Ending Balance rows, signed amounts, running balance, descriptions containing dates/amounts, zero-amount row, 2 pages; return address ZIP+4 "00000-2041"; dates MM/DD without year',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A03  BofA-like: account summary directly above sections; negative withdrawals; service fees.
# =====================================================================================
def a03():
    opening = 2534.18
    dep = [('11/03/26', 'EXAMPLE CORP DES:PAYROLL ID:000000001 INDN:SAMPLE,ALEX CO ID:0000000001 PPD', 1875.40),
           ('11/17/26', 'EXAMPLE CORP DES:PAYROLL ID:000000001 INDN:SAMPLE,ALEX CO ID:0000000001 PPD', 1875.40),
           ('11/20/26', 'Online Banking transfer from SAV 0000 Confirmation# 0000000001', 400.00)]
    wd = [('11/02/26', 'CHECKCARD 1101 CORNER MARKET ANYTOWN ST 00000000000000000000000', -63.27),
          ('11/04/26', 'EXAMPLE WIRELESS DES:BILL PAY ID:000000002 INDN:ALEX SAMPLE CO ID:0000000002 WEB', -85.00),
          ('11/09/26', 'BKOFAMERICA ATM 11/09 #000000001 WITHDRWL ANYTOWN MAIN ST', -100.00),
          ('11/15/26', 'Online Banking transfer to CHK 0000 Confirmation# 0000000002', -500.00),
          ('11/22/26', 'CHECKCARD 1121 EXAMPLE HOME CENTER ANYTOWN ST 0000000000000000000', -342.19),
          ('11/28/26', 'EXAMPLE AUTO LOAN DES:AUTO PMT ID:000000003 INDN:ALEX SAMPLE CO ID:0000000003 PPD', -389.55)]
    fees = [('11/30/26', 'Monthly Maintenance Fee', -12.00)]
    txns = [T('20' + d[6:] + '-' + d[:2] + '-' + d[3:5], ds, a) for d, ds, a in dep + wd + fees]
    td, tw, tf = round(sum(x[2] for x in dep), 2), round(sum(x[2] for x in wd), 2), round(sum(x[2] for x in fees), 2)
    closing = round(opening + td + tw + tf, 2)

    def sect(title, rs, total):
        h = f"<h2>{title}</h2><table style='width:100%'><tr><th style='text-align:left;width:60px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Amount</th></tr>"
        for d, ds, a in rs: h += f"<tr style='vertical-align:top'><td>{d}</td><td style='width:420px'>{e(ds)}</td><td class='r'>{m(a)}</td></tr>"
        return h + f"<tr><td colspan=2><b>Total {title.lower()}</b></td><td class='r'><b>{'-' if total < 0 else ''}${m(abs(total))}</b></td></tr></table>"

    body = f"""
<div class='small'>Example Bank of Commerce &nbsp; P.O. Box 15284 &nbsp; Sampletown, ST 00000</div>
<h1>Your Example Advantage Plus Banking</h1>
<div>for November 1, 2026 to November 30, 2026 &nbsp;&nbsp; Account number: 0000 0000 0000</div>
<h2>Account summary</h2>
<table>
<tr><td>Beginning balance on November 1, 2026</td><td class='r'>${m(opening)}</td></tr>
<tr><td>Deposits and other additions</td><td class='r'>{m(td)}</td></tr>
<tr><td>Withdrawals and other subtractions</td><td class='r'>{m(tw)}</td></tr>
<tr><td>Checks</td><td class='r'>-0.00</td></tr>
<tr><td>Service fees</td><td class='r'>{m(tf)}</td></tr>
<tr><td><b>Ending balance on November 30, 2026</b></td><td class='r'><b>${m(closing)}</b></td></tr>
</table>
{sect('Deposits and other additions', dep, td)}
{sect('Withdrawals and other subtractions', wd, tw)}
{sect('Service fees', fees, tf)}
"""
    write('A03-boa-signed-sections', body, {
        'layout': 'BofA-like: account summary (incl. "Service fees" line) directly above "Deposits and other additions"; withdrawals printed negative; service fees section; MM/DD/YY dates; no running balance',
        'opening': opening, 'closing': closing, 'has_balance': False, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A04  Wells-Fargo-like: two-line bottom-aligned header, check number column, deposits before
#      withdrawals, balance only on the last row of each day, Totals row.
# =====================================================================================
def a04():
    opening = 3000.00
    rows = [('11/2', '', 'Purchase authorized on 10/31 Corner Cafe Anytown ST S000000000000001 Card 0000', 0, 8.45),
            ('11/2', '', 'Purchase authorized on 11/01 Example Gas 0042 Anytown ST S000000000000002 Card 0000', 0, 44.10),
            ('11/3', '', 'Example Corp Payroll 111326 0000000001 Sample, Alex', 2250.00, 0),
            ('11/6', '1201', 'Check', 0, 175.00),
            ('11/10', '', 'Recurring Payment authorized on 11/09 Example Gym 800-555-0100 ST S000000000000003 Card 0000', 0, 39.99),
            ('11/10', '', 'Online Transfer From Sample A Ref #Ib0000001 Savings xxxxxx0000', 250.00, 0),
            ('11/17', '', 'Example Corp Payroll 111326 0000000001 Sample, Alex', 2250.00, 0),
            ('11/18', '1202', 'Check', 0, 1650.00),
            ('11/24', '', 'ATM Withdrawal authorized on 11/24 100 Main St Anytown ST 0000000 ATM ID 0000 Card 0000', 0, 200.00),
            ('11/24', '', 'Example Electric Co Online Pmt 000000001 Alex Sample', 0, 118.21),
            ('11/30', '', 'Monthly Service Fee', 0, 10.00)]
    amts = [c - w for _, _, _, c, w in rows]
    bals = running(opening, amts)
    show = [i == len(rows) - 1 or rows[i + 1][0] != rows[i][0] for i in range(len(rows))]
    closing = bals[-1]
    txns = []
    for (d, n, ds, c, w), b, s in zip(rows, bals, show):
        mm, dd = d.split('/')
        txns.append(T(f'2026-{int(mm):02d}-{int(dd):02d}', (n + ' ' + ds).strip() if n else ds, c - w, b if s else None))
    tc, tw = sum(r[3] for r in rows), sum(r[4] for r in rows)
    body = f"""
<div class='small'>Example Fargo Bank, N.A. &nbsp; Sampleton, ST 00000</div>
<h1>Everyday Example Checking</h1>
<div>Statement period activity summary &nbsp; Account number: 0000000000</div>
<table>
<tr><td>Beginning balance on 11/1</td><td class='r'>${m(opening)}</td></tr>
<tr><td>Deposits/Credits</td><td class='r'>{m(tc)}</td></tr>
<tr><td>Withdrawals/Debits</td><td class='r'>- {m(tw)}</td></tr>
<tr><td><b>Ending balance on 11/30</b></td><td class='r'><b>${m(closing)}</b></td></tr>
</table>
<div style='margin-top:6px'>November 1, 2026 - November 30, 2026</div>
<h2>Transaction history</h2>
<table style='width:100%'>
<tr style='vertical-align:bottom'><th style='text-align:left;width:40px'>Date</th><th style='text-align:left;width:45px'>Check<br>Number</th><th style='text-align:left'>Description</th><th class='r' style='width:70px'>Deposits/<br>Credits</th><th class='r' style='width:75px'>Withdrawals/<br>Debits</th><th class='r' style='width:75px'>Ending daily<br>balance</th></tr>
"""
    for (d, n, ds, c, w), b, s in zip(rows, bals, show):
        body += f"<tr style='vertical-align:top'><td>{d}</td><td>{n}</td><td style='width:330px'>{e(ds)}</td><td class='r'>{m(c) if c else ''}</td><td class='r'>{m(w) if w else ''}</td><td class='r'>{m(b) if s else ''}</td></tr>"
    body += f"""<tr><td colspan=3>Ending balance on 11/30</td><td></td><td></td><td class='r'>{m(closing)}</td></tr>
<tr><td colspan=3><b>Totals</b></td><td class='r'><b>${m(tc)}</b></td><td class='r'><b>${m(tw)}</b></td><td></td></tr></table>
<div class='small'>The Ending Daily Balance does not reflect any pending withdrawals or holds on deposited funds that may have been outstanding on your account when your transactions posted.</div>
"""
    write('A04-wf-daily-balance', body, {
        'layout': 'Wells-Fargo-like: two-line bottom-aligned header ("Deposits/ Credits", "Ending daily balance"), Check Number column, balance only on last row of each day, wrapped descriptions, Totals row, M/D dates',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns,
        'desc_note': 'Check rows: description may be "1201 Check" or "Check 1201"'})


# =====================================================================================
# A05  Capital-One-like credit card: horizontal summary strip, Trans/Post date columns,
#      "- $500.00" payments, Fees and Interest Charged sections with undated lines, New Year.
# =====================================================================================
def a05():
    prev = 1045.18
    pay = [('Dec 18', 'Dec 18', 'EXAMPLE BANK ONLINE PYMT - THANK YOU', -500.00)]
    pur = [('Dec 6', 'Dec 7', 'CORNER MARKET ANYTOWN ST', 72.14),
           ('Dec 11', 'Dec 12', 'EXAMPLE AIRLINES 0000000000000 ANYTOWN ST', 289.60),
           ('Dec 20', 'Dec 21', 'EXAMPLE STREAMING SVC 800-555-0101 ST', 15.49),
           ('Dec 29', 'Dec 30', 'CAFE EXEMPLE PARIS FR', 45.00),
           ('Jan 2', 'Jan 3', 'EXAMPLE PHARMACY #0042 ANYTOWN ST', 190.11)]
    interest = 14.21
    t_pur = round(sum(p[3] for p in pur), 2)
    new = round(prev - 500 + t_pur + interest, 2)
    mon = {'Dec': '12', 'Jan': '01'}

    def iso(s):
        a, b = s.split(); return ('2026' if a == 'Dec' else '2027') + f'-{mon[a]}-{int(b):02d}'
    txns = [T(iso(t), ds, a) for t, _, ds, a in pay + pur]
    txns.append(T('2027-01-04', 'Interest Charge on Purchases', interest))
    hdr = "<tr style='vertical-align:top'><th style='text-align:left;width:75px;white-space:nowrap'>Trans Date</th><th style='text-align:left;width:75px;white-space:nowrap'>Post Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Amount</th></tr>"
    body = f"""
<div class='small'>Example One Card Services &nbsp; Sample City, ST 00000</div>
<h1>Example Platinum Card | Account ending in 0000</h1>
<div>Dec 05, 2026 - Jan 04, 2027 | 31 days in Billing Cycle</div>
<table style='width:100%;margin-top:8px'>
<tr><td>Previous Balance</td><td>Payments</td><td>Other Credits</td><td>Transactions</td><td>Cash Advances</td><td>Fees Charged</td><td>Interest Charged</td><td>New Balance</td></tr>
<tr><td>${m(prev)}</td><td>- $500.00</td><td>- $0.00</td><td>+ ${m(t_pur)}</td><td>+ $0.00</td><td>+ $0.00</td><td>+ ${m(interest)}</td><td>= ${m(new)}</td></tr>
</table>
<h2>Payment Information</h2>
<table><tr><td>New Balance</td><td>${m(new)}</td><td style='padding-left:30px'>Minimum Payment Due</td><td>$35.00</td><td style='padding-left:30px'>Payment Due Date</td><td>Jan 31, 2027</td></tr></table>
<h2>Transactions</h2>
<div>Payments, Credits and Adjustments</div>
<table style='width:100%'>{hdr}""" + ''.join(f"<tr><td>{t}</td><td>{p}</td><td>{e(ds)}</td><td class='r'>- ${m(-a)}</td></tr>" for t, p, ds, a in pay) + f"""</table>
<div style='margin-top:8px'>Alex Sample #0000: Transactions</div>
<table style='width:100%'>{hdr}""" + ''.join(f"<tr><td>{t}</td><td>{p}</td><td>{e(ds)}</td><td class='r'>${m(a)}</td></tr>" for t, p, ds, a in pur[:3]) + \
        f"<tr style='vertical-align:top'><td>{pur[3][0]}</td><td>{pur[3][1]}</td><td>{pur[3][2]}<br><span class='small'>41.50 EUR</span><br><span class='small'>1.084337349 Exchange Rate</span></td><td class='r' style='vertical-align:top'>${m(pur[3][3])}</td></tr>" + \
        ''.join(f"<tr><td>{t}</td><td>{p}</td><td>{e(ds)}</td><td class='r'>${m(a)}</td></tr>" for t, p, ds, a in pur[4:]) + f"""
<tr><td colspan=3>Alex Sample #0000: Total Transactions</td><td class='r'>${m(t_pur)}</td></tr></table>
<h2>Fees</h2>
<table style='width:100%'><tr><td>Total Fees for This Period</td><td class='r' style='width:80px'>$0.00</td></tr></table>
<h2>Interest Charged</h2>
<table style='width:100%'>
<tr><td>Interest Charge on Purchases</td><td class='r' style='width:80px'>${m(interest)}</td></tr>
<tr><td>Interest Charge on Cash Advances</td><td class='r'>$0.00</td></tr>
<tr><td>Interest Charge on Other Balances</td><td class='r'>$0.00</td></tr>
<tr><td>Total Interest for This Period</td><td class='r'>${m(interest)}</td></tr></table>
<h2>Totals Year-to-Date</h2>
<table><tr><td>Total Fees charged in 2026</td><td>$0.00</td></tr><tr><td>Total Interest charged in 2026</td><td>$162.40</td></tr></table>
"""
    write('A05-card-horizontal-summary', body, {
        'layout': 'Capital-One-like card: horizontal summary strip (labels on one line, values below), Trans Date/Post Date, "- $500.00" payment, FX detail lines under a purchase, undated Interest Charged lines, cycle crosses New Year, "Mon D" dates',
        'opening': prev, 'closing': new, 'has_balance': False, 'sign': 'card', 'txns': txns, 'desc_note': 'FX detail lines may be appended to the description',
        'note': 'Interest charge has no date on the statement; expected dated at cycle close (2027-01-04). Card sign convention: charges positive as printed (either global sign accepted).'})


# =====================================================================================
# A06  Amex-like card: payment dates with "*" posting marker, Fees section with dated fee,
#      foreign spend detail lines, Interest section.
# =====================================================================================
def a06():
    prev = 820.00
    pay = [('11/20/26*', 'AUTOPAY PAYMENT RECEIVED - THANK YOU', -820.00)]
    chg = [('11/16/26', 'EXAMPLE GROCERS 000000 ANYTOWN ST', 112.40),
           ('11/19/26', 'EXAMPLE RIDESHARE HELP.EXAMPLE.COM CA', 23.75),
           ('11/24/26', 'HOTEL EXEMPLE LYON FR', 212.66),
           ('11/30/26', 'EXAMPLE OFFICE SUPPLY 0042 ANYTOWN ST', 58.09),
           ('12/05/26', 'EXAMPLE ONLINE MARKETPLACE SEATTLE WA', 34.99)]
    fee = [('12/12/26', 'Late Payment Fee', 29.00)]
    new = round(prev - 820 + sum(c[2] for c in chg) + 29.00, 2)
    iso = lambda d: '20' + d[6:8] + '-' + d[:2] + '-' + d[3:5]
    txns = [T(iso(d), ds, a) for d, ds, a in pay + chg + fee]
    hdr = "<tr><th style='text-align:left;width:70px'></th><th style='text-align:left'></th><th class='r' style='width:80px'>Amount</th></tr>"
    body = f"""
<div class='small'>Example Express &nbsp; Box 0000 &nbsp; Sample City ST 00000</div>
<h1>Example Gold Card</h1>
<div>Alex Sample &nbsp; Closing Date 12/14/26 &nbsp; Account Ending 0-00000</div>
<table style='margin-top:8px'>
<tr><td>New Balance</td><td class='r'>${m(new)}</td></tr>
<tr><td>Minimum Payment Due</td><td class='r'>$40.00</td></tr>
<tr><td>Payment Due Date</td><td class='r'>01/08/27</td></tr></table>
<h2>Account Summary</h2>
<table>
<tr><td>Previous Balance</td><td class='r'>${m(prev)}</td></tr>
<tr><td>Payments/Credits</td><td class='r'>-$820.00</td></tr>
<tr><td>New Charges</td><td class='r'>+${m(sum(c[2] for c in chg))}</td></tr>
<tr><td>Fees</td><td class='r'>+$29.00</td></tr>
<tr><td>Interest Charged</td><td class='r'>+$0.00</td></tr>
<tr><td><b>New Balance</b></td><td class='r'><b>${m(new)}</b></td></tr></table>
<h2>Detail</h2>
<div class='small'>*Indicates posting date</div>
<h2>Payments</h2>
<table style='width:100%'><tr><th style='text-align:left;width:70px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Amount</th></tr>
""" + ''.join(f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>-${m(-a)}</td></tr>" for d, ds, a in pay) + """</table>
<h2>New Charges</h2>
<table style='width:100%'><tr><th style='text-align:left;width:70px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Amount</th></tr>
""" + ''.join(
        (f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>${m(a)}</td></tr>" if 'LYON' not in ds else
         f"<tr style='vertical-align:top'><td>{d}</td><td>{e(ds)}<br><span class='small'>Foreign Spend Amount: 195.00 Euros &nbsp; Commission Amount: 0.00 &nbsp; Currency Exchange Rate: 1.0906</span></td><td class='r'>${m(a)}</td></tr>")
        for d, ds, a in chg) + f"""<tr><td colspan=2>Total New Charges</td><td class='r'>${m(sum(c[2] for c in chg))}</td></tr></table>
<h2>Fees</h2>
<table style='width:100%'><tr><th style='text-align:left;width:70px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Amount</th></tr>
""" + ''.join(f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>${m(a)}</td></tr>" for d, ds, a in fee) + """<tr><td colspan=2>Total Fees for this Period</td><td class='r'>$29.00</td></tr></table>
<h2>Interest Charged</h2>
<table style='width:100%'><tr><td>Total Interest Charged for this Period</td><td class='r' style='width:80px'>$0.00</td></tr></table>
"""
    write('A06-card-posting-star-fees', body, {
        'layout': 'Amex-like card: payment date printed "11/20/26*" (posting-date marker), Payments / New Charges / Fees sections each with Date Description Amount header, foreign spend detail line, statement crosses Nov/Dec',
        'opening': prev, 'closing': new, 'has_balance': False, 'sign': 'card', 'txns': txns, 'desc_note': 'FX detail lines may be appended to the description',
        'note': 'Card sign convention: charges positive as printed (either global sign accepted).'})


# =====================================================================================
# A07  UK HSBC-like: "Paid out / Paid in", payment-type codes, BALANCE BROUGHT/CARRIED FORWARD,
#      date only on first row of the day, balance only at end of day, overdrawn "D" suffix.
# =====================================================================================
def a07():
    opening = 312.40
    rows = [('02 Nov 26', 'VIS', 'EXAMPLE COFFEE LONDON', -3.20),
            ('02 Nov 26', ')))', 'EXAMPLE SUPERMARKET', -24.67),
            ('03 Nov 26', 'DD', 'EXAMPLE ENERGY LTD', -96.00),
            ('03 Nov 26', 'DD', 'EXAMPLE COUNCIL TAX', -142.00),
            ('03 Nov 26', 'SO', 'SAMPLE A RENT SHARE', -150.00),
            ('05 Nov 26', 'VIS', 'EXAMPLE RAIL TICKETS', -38.90),
            ('14 Nov 26', 'CR', 'EXAMPLE EMPLOYER LTD SALARY', 1850.00),
            ('14 Nov 26', 'ATM', 'CASH EXAMPLE BANK NOV14', -60.00),
            ('21 Nov 26', 'BP', 'SAMPLE B GIFT', -25.00),
            ('28 Nov 26', 'DD', 'EXAMPLE MOBILE LTD', -18.00),
            ('28 Nov 26', 'VIS', 'EXAMPLE BOOKSHOP', -12.99)]
    bals = running(opening, [r[3] for r in rows])
    show = [i == len(rows) - 1 or rows[i + 1][0] != rows[i][0] for i in range(len(rows))]
    closing = bals[-1]
    M = {'Nov': '11'}
    txns = []
    for (d, ty, ds, a), b, s in zip(rows, bals, show):
        dd, mo, yy = d.split()
        txns.append(T(f'20{yy}-{M[mo]}-{dd}', ds, a, b if s else None))

    def bal(b):
        return f"{m(abs(b))} D" if b < 0 else m(b)
    body = f"""
<div class='small'>Example Bank UK plc &nbsp; 1 Sample Street &nbsp; Exampleton EX1 1AA</div>
<h1>Your Statement</h1>
<div>Example Advance Account &nbsp; 1 to 30 November 2026 &nbsp; Sortcode 00-00-00 &nbsp; Account Number 00000000</div>
<h2>Your Bank Account details</h2>
<table><tr><td>Opening Balance</td><td class='r'>£{m(opening)}</td></tr>
<tr><td>Payments In</td><td class='r'>£{m(1850)}</td></tr>
<tr><td>Payments Out</td><td class='r'>£{m(round(sum(-r[3] for r in rows if r[3] < 0), 2))}</td></tr>
<tr><td>Closing Balance</td><td class='r'>£{m(closing)}</td></tr></table>
<h2>Your Bank Account details</h2>
<table style='width:100%'>
<tr><th style='text-align:left;width:60px'>Date</th><th style='text-align:left' colspan=2>Payment type and details</th><th class='r' style='width:75px'>Paid out</th><th class='r' style='width:75px'>Paid in</th><th class='r' style='width:80px'>Balance</th></tr>
<tr><td>01 Nov 26</td><td colspan=2>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class='r'>{bal(opening)}</td></tr>
"""
    prev = None
    for (d, ty, ds, a), b, s in zip(rows, bals, show):
        body += f"<tr><td>{d if d != prev else ''}</td><td style='width:30px'>{e(ty)}</td><td>{e(ds)}</td><td class='r'>{m(-a) if a < 0 else ''}</td><td class='r'>{m(a) if a > 0 else ''}</td><td class='r'>{bal(b) if s else ''}</td></tr>"
        prev = d
    body += f"<tr><td>30 Nov 26</td><td colspan=2>BALANCE CARRIED FORWARD</td><td></td><td></td><td class='r'>{bal(closing)}</td></tr></table>"
    write('A07-uk-paidout-overdrawn-D', body, {
        'layout': 'UK HSBC-like: Date / Payment type and details / Paid out / Paid in / Balance; type codes (VIS, ))), DD, SO, CR, ATM, BP) in own column; BALANCE BROUGHT/CARRIED FORWARD rows; date only on first row of day; balance at end of day only; overdrawn balance printed "123.45 D"',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns,
        'desc_note': 'Description may include the payment type code (e.g. "VIS EXAMPLE COFFEE LONDON"); accepted either way.'})


# =====================================================================================
# A08  Credit-union style two-line header where the date label wraps ("Transaction" / "Date")
#      and units sit on the second line ("($)").
# =====================================================================================
def a08():
    opening = 980.25
    rows = [('11/01/2026', 'Deposit Example Payroll', 0, 1420.00),
            ('11/03/2026', 'POS Purchase Example Grocer #12 Anytown', 76.31, 0),
            ('11/06/2026', 'Share Draft #00311', 450.00, 0),
            ('11/10/2026', 'ACH Debit Example Phone Co', 64.99, 0),
            ('11/15/2026', 'Deposit Example Payroll', 0, 1420.00),
            ('11/19/2026', 'Withdrawal Transfer To Share 01', 300.00, 0),
            ('11/25/2026', 'POS Purchase Example Fuel Anytown', 51.22, 0),
            ('11/30/2026', 'Dividend Earned', 0, 0.41)]
    bals = running(opening, [c - w for _, _, w, c in rows])
    closing = bals[-1]
    txns = [T(d[6:] + '-' + d[:2] + '-' + d[3:5], ds, c - w, b) for (d, ds, w, c), b in zip(rows, bals)]
    body = f"""
<div class='small'>Example Community Credit Union &nbsp; 400 Sample Ave &nbsp; Sampleburg ST 00000</div>
<h1>Member Statement</h1>
<div>Statement Period 11/01/2026 thru 11/30/2026 &nbsp; Member Number 000000</div>
<div>Previous Balance ${m(opening)} &nbsp;&nbsp; New Balance ${m(closing)}</div>
<h2>Share Draft Checking - 0010</h2>
<table style='width:100%'>
<tr style='vertical-align:bottom'><th style='text-align:left;width:75px'>Transaction<br>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Withdrawals<br>($)</th><th class='r' style='width:80px'>Deposits<br>($)</th><th class='r' style='width:80px'>Balance<br>($)</th></tr>
"""
    for (d, ds, w, c), b in zip(rows, bals):
        body += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(w) if w else ''}</td><td class='r'>{m(c) if c else ''}</td><td class='r'>{m(b)}</td></tr>"
    body += '</table>'
    write('A08-two-line-header-units', body, {
        'layout': 'Credit union: two-line header with labels wrapping ("Transaction"/"Date", "Withdrawals"/"($)", "Deposits"/"($)", "Balance"/"($)"), bottom-aligned',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A09  European (English-language) statement: 1.234,56 amounts, DD.MM.YYYY dates, booking and
#      value date columns, EUR.
# =====================================================================================
def a09():
    opening = 2345.67
    rows = [('02.11.2026', '02.11.2026', 'SEPA Direct Debit Example Insurance N.V. Ref. 000001', -48.20),
            ('03.11.2026', '03.11.2026', 'Card payment Example Supermarkt Amsterdam', -63.45),
            ('05.11.2026', '05.11.2026', 'Salary Example B.V. November', 3120.00),
            ('06.11.2026', '07.11.2026', 'SEPA Transfer to A. Sample Rent', -1250.00),
            ('13.11.2026', '13.11.2026', 'Card payment Example Bakery Utrecht', -7.80),
            ('18.11.2026', '18.11.2026', 'ATM withdrawal Example Bank Rotterdam', -100.00),
            ('22.11.2026', '22.11.2026', 'iDEAL payment Example Webshop', -129.99),
            ('28.11.2026', '30.11.2026', 'Interest and charges Q4', -2.95)]
    bals = running(opening, [r[3] for r in rows])
    closing = bals[-1]
    txns = [T(d[6:] + '-' + d[3:5] + '-' + d[:2], ds, a, b) for (d, v, ds, a), b in zip(rows, bals)]
    body = f"""
<div class='small'>Example Bank N.V. &nbsp; Sampleplein 1 &nbsp; 0000 AA Exampledam</div>
<h1>Account statement</h1>
<div>Period 01.11.2026 - 30.11.2026 &nbsp; IBAN NL00 EXMP 0000 0000 00 &nbsp; Currency EUR</div>
<table><tr><td>Opening balance</td><td class='r'>{m(opening, 'eu')}</td></tr><tr><td>Closing balance</td><td class='r'>{m(closing, 'eu')}</td></tr></table>
<table style='width:100%;margin-top:8px'>
<tr><th style='text-align:left;width:80px;white-space:nowrap'>Booking date</th><th style='text-align:left;width:80px;white-space:nowrap'>Value date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Amount</th><th class='r' style='width:80px'>Balance</th></tr>
"""
    for (d, v, ds, a), b in zip(rows, bals):
        body += f"<tr><td>{d}</td><td>{v}</td><td>{e(ds)}</td><td class='r'>{m(a, 'eu')}</td><td class='r'>{m(b, 'eu')}</td></tr>"
    body += '</table>'
    write('A09-european-comma-decimal', body, {
        'layout': 'European English-language statement: amounts 1.234,56 (minus sign), dates DD.MM.YYYY, Booking date + Value date columns',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A10  No borders, tight columns, small font: long descriptions run right up to the amount.
# =====================================================================================
def a10():
    opening = 640.00
    rows = [('11/01', 'POS DEBIT EXAMPLE HARDWARE STORE #0042 ANYTOWN ST 000000', 124.56, 0),
            ('11/02', 'DEPOSIT', 0, 900.00),
            ('11/04', 'ACH DEBIT EXAMPLE CREDIT CARD SVCS AUTOPAY PAYMENT 000000000', 250.00, 0),
            ('11/08', 'POS DEBIT EXAMPLE COFFEE', 4.50, 0),
            ('11/12', 'ACH CREDIT EXAMPLE TAX REFUND SERVICE TREAS 310 XXTAX REF', 0, 1214.00),
            ('11/15', 'CHECK 2210', 80.00, 0),
            ('11/19', 'POS DEBIT EXAMPLE ONLINE MARKETPLACE AMZN.EXAMPLE/BILL WA SEATTLE', 1032.87, 0),
            ('11/27', 'SERVICE CHARGE', 6.00, 0)]
    bals = running(opening, [c - w for _, _, w, c in rows])
    closing = bals[-1]
    txns = [T('2026-' + d.replace('/', '-'), ds, c - w, b) for (d, ds, w, c), b in zip(rows, bals)]
    css = "table.t td, table.t th { padding: 0 2px; font-size: 7pt; font-family: Helvetica; white-space: nowrap; width: 1px; } table.t { width: auto; }"
    body = f"""
<div class='small'>Example Savings &amp; Loan</div>
<h1>Checking Statement</h1>
<div>Statement Date 11/30/2026 &nbsp; Beginning Balance {m(opening)} &nbsp; Ending Balance {m(closing)}</div>
<table class='t' style='margin-top:6px'>
<tr><th style='text-align:left'>Date</th><th style='text-align:left'>Description</th><th class='r'>Debit</th><th class='r'>Credit</th><th class='r'>Balance</th></tr>
"""
    for (d, ds, w, c), b in zip(rows, bals):
        body += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(w) if w else ''}</td><td class='r'>{m(c) if c else ''}</td><td class='r'>{m(b)}</td></tr>"
    body += '</table>'
    write('A10-tight-no-borders', body, {
        'layout': 'No borders, 7pt font, columns shrink-wrapped with 2px cell padding (about 3pt between neighbouring columns); the longest description sits on the row with the widest debit',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns}, css)


# =====================================================================================
# A11  Fintech-style UK statement: cells vertically centred (HTML default), descriptions that
#      wrap to 2-3 lines, foreign-currency detail inside description.
# =====================================================================================
def a11():
    opening = 1204.33
    rows = [('3 Nov 2026', 'Card payment to EXAMPLE SUPERMARKET LIMITED, 12 SAMPLE ROAD, EXAMPLETON, GB', -42.18),
            ('4 Nov 2026', 'Card payment to CAFE EXEMPLE, PARIS, FR. Amount: EUR 18.50. Conversion rate: 1.1388. Fee: 0.00', -16.25),
            ('7 Nov 2026', 'Transfer from SAMPLE EMPLOYER LTD, reference: NOVEMBER SALARY PAYROLL 000123', 2310.00),
            ('9 Nov 2026', 'Direct Debit to EXAMPLE MOBILE NETWORK LTD, reference: 0000000000', -21.00),
            ('15 Nov 2026', 'Card payment to EXAMPLE STREAMING SERVICE, LONDON, GB', -10.99),
            ('20 Nov 2026', 'Transfer to Alex Sample savings pot, reference: Rainy day fund for the boiler', -400.00),
            ('26 Nov 2026', 'Card payment to EXAMPLE TRAINS ONLINE, EXAMPLETON, GB. Amount: GBP 64.40', -64.40)]
    bals = running(opening, [r[2] for r in rows])
    closing = bals[-1]
    M = {'Nov': '11'}
    txns = []
    for (d, ds, a), b in zip(rows, bals):
        dd, mo, yy = d.split(); txns.append(T(f'{yy}-{M[mo]}-{int(dd):02d}', ds, a, b))
    body = f"""
<div class='small'>Example Digital Bank Ltd &nbsp; Exampleton EX2 2BB</div>
<h1>Account statement</h1>
<div>1 November 2026 - 30 November 2026 &nbsp; Sort code 00-00-00 &nbsp; Account 00000000</div>
<table style='margin:8px 0'><tr><td>Opening balance</td><td>£{m(opening)}</td><td style='padding-left:30px'>Closing balance</td><td>£{m(closing)}</td></tr></table>
<table style='width:100%'>
<tr><th style='text-align:left;width:80px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Money out</th><th class='r' style='width:80px'>Money in</th><th class='r' style='width:80px'>Balance</th></tr>
"""
    for (d, ds, a), b in zip(rows, bals):
        body += f"<tr><td>{d}</td><td style='width:270px'>{e(ds)}</td><td class='r'>{m(-a) if a < 0 else ''}</td><td class='r'>{m(a) if a > 0 else ''}</td><td class='r'>{m(b)}</td></tr>"
    body += '</table>'
    write('A11-fintech-middle-valign', body, {
        'layout': 'UK fintech-style: Money out / Money in / Balance, cells vertically centred (HTML default), long descriptions wrapping to 2-3 lines, FX detail in description',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A12  Newest-first statement crossing New Year, dates without year.
# =====================================================================================
def a12():
    opening = 1500.00
    rows = [('12/16', 'DEBIT CARD EXAMPLE TOY STORE', -86.40),
            ('12/19', 'PAYROLL EXAMPLE CORP', 1980.00),
            ('12/23', 'DEBIT CARD EXAMPLE DEPARTMENT STORE', -212.35),
            ('12/28', 'ONLINE TRANSFER TO SAVINGS', -500.00),
            ('01/02', 'PAYROLL EXAMPLE CORP', 1980.00),
            ('01/05', 'ACH EXAMPLE RENT LLC', -1650.00),
            ('01/11', 'DEBIT CARD EXAMPLE GROCER', -133.19)]
    bals = running(opening, [r[2] for r in rows])
    closing = bals[-1]
    txns = [T(('2026-' if d.startswith('12') else '2027-') + d.replace('/', '-'), ds, a, b) for (d, ds, a), b in zip(rows, bals)]
    body = f"""
<div class='small'>Example Online Bank &nbsp; Sample City ST 00000</div>
<h1>Checking account statement</h1>
<div>Statement period: 12/15/2026 - 01/14/2027</div>
<table style='margin:8px 0'><tr><td>Opening balance</td><td class='r'>{m(opening)}</td></tr><tr><td>Closing balance</td><td class='r'>{m(closing)}</td></tr></table>
<div class='small'>Transactions are listed newest first.</div>
<table style='width:100%'>
<tr><th style='text-align:left;width:50px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Amount</th><th class='r' style='width:80px'>Balance</th></tr>
"""
    for (d, ds, a), b in reversed(list(zip(rows, bals))):
        body += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a)}</td><td class='r'>{m(b)}</td></tr>"
    body += '</table>'
    rev = list(reversed(txns))
    write('A12-newest-first-new-year', body, {
        'layout': 'Newest-first checking, statement period 12/15/2026 - 01/14/2027, MM/DD dates without year, signed amount + balance',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': rev,
        'note': 'Rows listed in printed order (newest first).'})


# =====================================================================================
# A13  UK interim statement: DD/MM/YYYY where every day is <= 12.
# =====================================================================================
def a13():
    opening = 845.10
    rows = [('01/12/2026', 'EXAMPLE SUPERMARKET', -31.20, 0),
            ('02/12/2026', 'EXAMPLE EMPLOYER LTD', 0, 1650.00),
            ('03/12/2026', 'EXAMPLE ENERGY DD', -88.00, 0),
            ('05/12/2026', 'EXAMPLE LANDLORD SO', -725.00, 0),
            ('08/12/2026', 'EXAMPLE PETROL', -54.10, 0),
            ('10/12/2026', 'EXAMPLE GIFTS ONLINE', -46.99, 0),
            ('11/12/2026', 'EXAMPLE PHARMACY', -8.75, 0)]
    amts = [w + c for _, _, w, c in rows]
    bals = running(opening, amts)
    closing = bals[-1]
    txns = [T(d[6:] + '-' + d[3:5] + '-' + d[:2], ds, a, b) for (d, ds, _, _), a, b in zip(rows, amts, bals)]
    body = f"""
<div class='small'>Example Building Society &nbsp; Exampleton EX3 3CC</div>
<h1>Interim statement</h1>
<div>Sort code 00-00-00 &nbsp; Account 00000000 &nbsp; From 01/12/2026 to 12/12/2026</div>
<table style='width:100%;margin-top:8px'>
<tr><th style='text-align:left;width:75px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Paid out</th><th class='r' style='width:80px'>Paid in</th><th class='r' style='width:80px'>Balance</th></tr>
<tr><td>01/12/2026</td><td>Balance brought forward</td><td></td><td></td><td class='r'>£{m(opening)}</td></tr>
"""
    for (d, ds, w, c), b in zip(rows, bals):
        body += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(-w) if w else ''}</td><td class='r'>{m(c) if c else ''}</td><td class='r'>£{m(b)}</td></tr>"
    body += f"<tr><td>12/12/2026</td><td>Balance carried forward</td><td></td><td></td><td class='r'>£{m(closing)}</td></tr></table>"
    write('A13-uk-interim-ddmm-ambiguous', body, {
        'layout': 'UK interim statement 01/12/2026-12/12/2026: DD/MM/YYYY where every day <= 12, £ balances, Paid out/Paid in, brought/carried forward rows',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A14  Credit union: signed amounts with trailing minus, zero-amount rows, a description that
#      mentions "previous balance", and an account summary block printed AFTER the table.
# =====================================================================================
def a14():
    opening = 5120.00
    rows = [('11/01', 'TRANSFER 11/01 50.00 REF 8841 TO SHARE 0001', -50.00),
            ('11/03', 'ATM SURCHARGE REFUND', 0.00),
            ('11/04', 'POS EUR 41.50 @ 1.0843 CAFE EXEMPLE PARIS', -45.00),
            ('11/04', 'FOREIGN TRANSACTION FEE 1.00%', -0.45),
            ('11/10', 'LOAN PMT - PREVIOUS BALANCE 1,200.00 PAID IN FULL', -1200.00),
            ('11/14', 'PAYROLL EXAMPLE CORP', 1760.25),
            ('11/20', 'COURTESY PAY FEE WAIVED', 0.00),
            ('11/26', 'CHECK 3307', -310.00)]
    bals = running(opening, [r[2] for r in rows])
    closing = bals[-1]
    txns = [T('2026-' + d.replace('/', '-'), ds, a, b) for (d, ds, a), b in zip(rows, bals)]
    dep = round(sum(a for _, _, a in rows if a > 0), 2)
    wd = round(-sum(a for _, _, a in rows if a < 0), 2)
    body = f"""
<div class='small'>Example Teachers Credit Union</div>
<h1>Statement of Account</h1>
<div>Statement period 11/01/2026 to 11/30/2026 &nbsp; Account 0000000</div>
<h2>Regular Checking</h2>
<table style='width:100%'>
<tr><th style='text-align:left;width:50px'>Date</th><th style='text-align:left'>Transaction Description</th><th class='r' style='width:80px'>Amount</th><th class='r' style='width:85px'>Balance</th></tr>
<tr><td>11/01</td><td>Beginning Balance</td><td></td><td class='r'>{m(opening)}</td></tr>
"""
    for (d, ds, a), b in zip(rows, bals):
        body += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a, 'trail')}</td><td class='r'>{m(b)}</td></tr>"
    body += f"""</table>
<table style='width:100%;margin-top:6px'>
<tr><td style='width:50px'></td><td>Deposits and credits (1)</td><td class='r' style='width:80px'>{m(dep)}</td><td style='width:85px'></td></tr>
<tr><td></td><td>Withdrawals and debits (5)</td><td class='r'>{m(wd)}-</td><td></td></tr>
<tr><td></td><td>Ending Balance</td><td></td><td class='r'>{m(closing)}</td></tr></table>
"""
    write('A14-cu-trailing-minus-summary-after', body, {
        'layout': 'Credit union: trailing-minus amounts, zero-amount rows, description containing "PREVIOUS BALANCE 1,200.00", FX detail in description, Beginning Balance row inside table, summary block (deposits/withdrawals counts and totals) printed directly AFTER the table',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A15  TD-like sectioned activity with POSTING DATE as the only date column and a
#      DAILY BALANCE SUMMARY grid.
# =====================================================================================
def a15():
    opening = 2210.00
    dep = [('11/03', 'ACH DEPOSIT, EXAMPLE CORP PAYROLL 0000000001', 1600.00), ('11/17', 'ACH DEPOSIT, EXAMPLE CORP PAYROLL 0000000001', 1600.00)]
    ep = [('11/05', 'ELECTRONIC PMT-WEB, EXAMPLE CABLE CO 000000', 89.99), ('11/12', 'ELECTRONIC PMT-WEB, EXAMPLE CARD SVCS PAYMENT', 400.00)]
    ow = [('11/09', 'DBCRD PUR AP, EXAMPLE GROCERY ANYTOWN * ST', 61.48), ('11/20', 'DBCRD PUR AP, EXAMPLE FUEL ANYTOWN * ST', 35.00)]
    sc = [('11/30', 'MAINTENANCE FEE', 15.00)]
    txns = [T('2026-' + d.replace('/', '-'), ds, a) for d, ds, a in dep] + [T('2026-' + d.replace('/', '-'), ds, -a) for d, ds, a in ep + ow + sc]
    closing = round(opening + sum(t['amount'] for t in txns), 2)

    def sect(t, rs):
        h = f"<div style='margin-top:6px'><b>{t}</b></div><table style='width:100%'><tr><th style='text-align:left;width:80px;white-space:nowrap'>POSTING DATE</th><th style='text-align:left'>DESCRIPTION</th><th class='r' style='width:80px'>AMOUNT</th></tr>"
        for d, ds, a in rs: h += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a)}</td></tr>"
        return h + f"<tr><td></td><td class='r'>Subtotal:</td><td class='r'>{m(sum(x[2] for x in rs))}</td></tr></table>"
    body = f"""
<div class='small'>Example Bank, America's Most Example Bank</div>
<h1>STATEMENT OF ACCOUNT</h1>
<div>Statement Period: Nov 01 2026-Nov 30 2026 &nbsp; Primary Account #: 000-0000000</div>
<h2>ACCOUNT SUMMARY</h2>
<table><tr><td>Beginning Balance</td><td class='r'>{m(opening)}</td></tr><tr><td>Ending Balance</td><td class='r'>{m(closing)}</td></tr></table>
<h2>DAILY ACCOUNT ACTIVITY</h2>
{sect('Deposits', dep)}{sect('Electronic Payments', ep)}{sect('Other Withdrawals', ow)}{sect('Service Charges', sc)}
"""
    write('A15-posting-date-only', body, {
        'layout': 'TD-like DAILY ACCOUNT ACTIVITY: sections Deposits / Electronic Payments / Other Withdrawals / Service Charges, each with POSTING DATE | DESCRIPTION | AMOUNT header and unsigned amounts, Subtotal rows',
        'opening': opening, 'closing': closing, 'has_balance': False, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A16  Indian-style statement (English): Narration, Chq./Ref.No., Value Dt, Withdrawal Amt.,
#      Deposit Amt., Closing Balance, DD/MM/YY dates, lakh digit grouping (1,23,456.78).
# =====================================================================================
def a16():
    opening = 123456.78
    rows = [('02/11/26', 'UPI-EXAMPLE GROCERY-EXAMPLE@OKBANK-000000000001-PAYMENT', '0000412345678901', '02/11/26', 845.00, 0),
            ('05/11/26', 'NEFT CR-EXMP0000001-EXAMPLE TECH PVT LTD-SALARY NOV', 'EXMPN00000000001', '05/11/26', 0, 185000.00),
            ('07/11/26', 'ACH D- EXAMPLE MUTUAL FUND-SIP000001', '0000000000000002', '07/11/26', 10000.00, 0),
            ('15/11/26', 'POS 000000XXXXXX0000 EXAMPLE FUELS', '0000000000000003', '15/11/26', 2310.50, 0),
            ('21/11/26', 'IMPS-000000000004-A SAMPLE-EXMP-XXXXXXX0000-RENT', '0000000000000004', '21/11/26', 32000.00, 0),
            ('28/11/26', 'ATW-000000XXXXXX0000-S0000000-EXAMPLE NAGAR', '0000000000000005', '28/11/26', 5000.00, 0)]
    bals = running(opening, [c - w for *_, w, c in rows])
    closing = bals[-1]
    txns = [T('20' + d[6:] + '-' + d[3:5] + '-' + d[:2], ds, c - w, b) for (d, ds, ref, v, w, c), b in zip(rows, bals)]
    css = "table.t td, table.t th { font-size: 7.5pt; }"
    body = f"""
<div class='small'>EXAMPLE BANK LTD &nbsp; Example Nagar Branch</div>
<h1>Statement of account</h1>
<div>From : 01/11/2026 To : 30/11/2026 &nbsp; Account No : 00000000000000</div>
<table class='t' style='width:100%;margin-top:8px'>
<tr><th style='text-align:left;width:50px'>Date</th><th style='text-align:left'>Narration</th><th style='text-align:left;width:95px'>Chq./Ref.No.</th><th style='text-align:left;width:50px'>Value Dt</th><th class='r' style='width:75px'>Withdrawal Amt.</th><th class='r' style='width:75px'>Deposit Amt.</th><th class='r' style='width:80px'>Closing Balance</th></tr>
"""
    for (d, ds, ref, v, w, c), b in zip(rows, bals):
        body += f"<tr style='vertical-align:top'><td>{d}</td><td style='width:220px'>{e(ds)}</td><td>{ref}</td><td>{v}</td><td class='r'>{m(w, 'lakh') if w else ''}</td><td class='r'>{m(c, 'lakh') if c else ''}</td><td class='r'>{m(b, 'lakh')}</td></tr>"
    body += f"""</table>
<h2>STATEMENT SUMMARY</h2>
<table><tr><td>Opening Balance</td><td>Dr Count</td><td>Cr Count</td><td>Debits</td><td>Credits</td><td>Closing Bal</td></tr>
<tr><td>{m(opening, 'lakh')}</td><td>5</td><td>1</td><td>{m(sum(r[4] for r in rows), 'lakh')}</td><td>{m(185000, 'lakh')}</td><td>{m(closing, 'lakh')}</td></tr></table>
"""
    write('A16-india-lakh-grouping', body, {
        'layout': 'Indian-bank style (English): Date | Narration | Chq./Ref.No. | Value Dt | Withdrawal Amt. | Deposit Amt. | Closing Balance; DD/MM/YY; lakh grouping 1,23,456.78; horizontal summary after table',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns,
        'desc_note': 'Description should be the Narration; ref number / value date in description accepted as minor.'}, css)


# =====================================================================================
# A17  Line-printer style statement (core banking print stream): monospace, columns made of
#      spaces, each line one text run.
# =====================================================================================
def a17():
    opening = 1234.56
    rows = [('11/02', 'POS WITHDRAWAL EXAMPLE GROCERY #12', 45.12, 0),
            ('11/04', 'ACH DEPOSIT EXAMPLE CORP PAYROLL', 0, 1512.88),
            ('11/09', 'SHARE DRAFT 000417', 300.00, 0),
            ('11/15', 'ATM WITHDRAWAL 100 MAIN ST ANYTOWN', 60.00, 0),
            ('11/18', 'ACH DEPOSIT EXAMPLE CORP PAYROLL', 0, 1512.88),
            ('11/23', 'ACH WITHDRAWAL EXAMPLE AUTO FINANCE', 412.37, 0),
            ('11/30', 'DIVIDEND', 0, 0.37)]
    bals = running(opening, [c - w for _, _, w, c in rows])
    closing = bals[-1]
    txns = [T('2026-' + d.replace('/', '-'), ds, c - w, b) for (d, ds, w, c), b in zip(rows, bals)]
    L = []
    L.append('EXAMPLE FEDERAL CREDIT UNION                       STATEMENT PERIOD 11/01/26 - 11/30/26')
    L.append('PO BOX 0000  SAMPLETON ST 00000                    ACCOUNT NUMBER    0000000')
    L.append('')
    L.append('SHARE DRAFT CHECKING  ID 0010')
    L.append('DATE   DESCRIPTION                              WITHDRAWAL     DEPOSIT      BALANCE')
    L.append('       PREVIOUS BALANCE'.ljust(77) + m(opening).rjust(12)[-12:])
    for (d, ds, w, c), b in zip(rows, bals):
        L.append(f"{d}  {ds:<38} {(m(w) if w else ''):>12} {(m(c) if c else ''):>11} {m(b):>12}")
    L.append('       NEW BALANCE'.ljust(77) + m(closing).rjust(12)[-12:])
    body = "<pre style='font-family:Courier New, Courier, monospace;font-size:8pt'>" + e('\n'.join(L)) + '</pre>'
    write('A17-line-printer-monospace', body, {
        'layout': 'Line-printer style credit union statement: Courier, columns aligned with spaces, PREVIOUS BALANCE / NEW BALANCE lines, MM/DD dates',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A18  SBI-like Indian statement (English): Txn Date / Value Date / Description / Ref No. /
#      Debit / Credit / Balance, "2 Nov 2026" dates, lakh grouping, "Balance as on" opening.
# =====================================================================================
def a18():
    opening = 123456.78
    rows = [('2 Nov 2026', 'TO TRANSFER-UPI/DR/000000000001/EXAMPLE STORE', 845.00, 0),
            ('5 Nov 2026', 'BY TRANSFER-NEFT*EXMP0000001*EXAMPLE TECH PVT LTD', 0, 185000.00),
            ('7 Nov 2026', 'DEBIT-ACHDr EXAMPLE MF SIP000001', 10000.00, 0),
            ('15 Nov 2026', 'TO TRANSFER-UPI/DR/000000000003/EXAMPLE FUELS', 2310.50, 0),
            ('21 Nov 2026', 'TO TRANSFER-IMPS/000000000004/A SAMPLE/RENT', 32000.00, 0),
            ('28 Nov 2026', 'ATM WDL-ATM CASH 0000 EXAMPLE NAGAR', 5000.00, 0)]
    bals = running(opening, [c - w for _, _, w, c in rows])
    closing = bals[-1]
    MON = {'Nov': '11'}
    txns = []
    for (d, ds, w, c), b in zip(rows, bals):
        dd, mo, yy = d.split(); txns.append(T(f'{yy}-{MON[mo]}-{int(dd):02d}', ds, c - w, b))
    body = f"""
<div class='small'>EXAMPLE STATE BANK &nbsp; Branch: Example Nagar</div>
<h1>Account Statement</h1>
<div>Account Number : 00000000000 &nbsp; Statement from 1 Nov 2026 to 30 Nov 2026</div>
<div>Balance as on 1 Nov 2026 : {m(opening, 'lakh')}</div>
<table style='width:100%;margin-top:8px;font-size:7.5pt'>
<tr style='vertical-align:top'><th style='text-align:left;white-space:nowrap'>Txn Date</th><th style='text-align:left;white-space:nowrap'>Value Date</th><th style='text-align:left'>Description</th><th style='text-align:left;white-space:nowrap'>Ref No./Cheque No.</th><th class='r'>Debit</th><th class='r'>Credit</th><th class='r'>Balance</th></tr>
"""
    for (d, ds, w, c), b in zip(rows, bals):
        body += f"<tr style='vertical-align:top'><td style='white-space:nowrap'>{d}</td><td style='white-space:nowrap'>{d}</td><td style='width:210px'>{e(ds)}</td><td>TRANSFER</td><td class='r'>{m(w, 'lakh') if w else ''}</td><td class='r'>{m(c, 'lakh') if c else ''}</td><td class='r'>{m(b, 'lakh')}</td></tr>"
    body += f"</table><div style='margin-top:6px'>Balance as on 30 Nov 2026 : {m(closing, 'lakh')}</div>"
    write('A18-india-sbi-lakh', body, {
        'layout': 'SBI-like Indian statement (English): Txn Date | Value Date | Description | Ref No./Cheque No. | Debit | Credit | Balance; "2 Nov 2026" dates; lakh grouping (1,85,000.00 / 3,07,611.78); "Balance as on <date> :" opening/closing',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A19  Group sub-headings printed in the description column inside the table
#      ("Card account # XXXX XXXX XXXX 0000", "Online and mobile banking").
# =====================================================================================
def a19():
    opening = 2200.00
    groups = [('Deposits', [('11/03', 'EXAMPLE CORP PAYROLL PPD', 0, 1900.00)]),
              ('Card account # XXXX XXXX XXXX 0000', [('11/04', 'CHECKCARD 1103 EXAMPLE DINER ANYTOWN ST', 31.40, 0),
                                                       ('11/06', 'CHECKCARD 1105 EXAMPLE BOOKS ANYTOWN ST', 18.25, 0),
                                                       ('11/12', 'CHECKCARD 1111 EXAMPLE FUEL ANYTOWN ST', 52.00, 0)]),
              ('Online and mobile banking', [('11/15', 'Online transfer to SAV 0000 Conf# 000001', 250.00, 0),
                                             ('11/20', 'Mobile check deposit', 0, 120.00)]),
              ('Other', [('11/30', 'Monthly maintenance fee', 12.00, 0)])]
    flat = [r for _, rs in groups for r in rs]
    bals = running(opening, [c - w for _, _, w, c in flat])
    closing = bals[-1]
    txns = [T('2026-' + d.replace('/', '-'), ds, c - w, b) for (d, ds, w, c), b in zip(flat, bals)]
    body = f"""
<div class='small'>Example Citizens Bank &nbsp; Sampleton ST 00000</div>
<h1>Personal Checking Statement</h1>
<div>Statement period November 1, 2026 to November 30, 2026</div>
<table style='margin:6px 0'><tr><td>Beginning balance</td><td class='r'>{m(opening)}</td></tr><tr><td>Ending balance</td><td class='r'>{m(closing)}</td></tr></table>
<table style='width:100%'>
<tr><th style='text-align:left;width:50px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:75px'>Debits</th><th class='r' style='width:75px'>Credits</th><th class='r' style='width:80px'>Balance</th></tr>
"""
    i = 0
    for g, rs in groups:
        body += f"<tr><td></td><td><i>{e(g)}</i></td><td></td><td></td><td></td></tr>"
        for (d, ds, w, c) in rs:
            body += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(w) if w else ''}</td><td class='r'>{m(c) if c else ''}</td><td class='r'>{m(bals[i])}</td></tr>"; i += 1
    body += '</table>'
    write('A19-inline-group-subheadings', body, {
        'layout': 'Checking with Debits / Credits / Balance and group sub-headings ("Card account # XXXX XXXX XXXX 0000", "Online and mobile banking", "Other") printed in the description column between rows',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A20  Combined statement: checking and savings accounts in one PDF.
# =====================================================================================
def a20():
    chk_open, sav_open = 1500.00, 8000.00
    chk = [('11/03', 'PAYROLL EXAMPLE CORP', 2100.00), ('11/05', 'CARD PURCHASE EXAMPLE GROCER', -88.20),
           ('11/15', 'TRANSFER TO SAVINGS 0002', -500.00), ('11/22', 'CARD PURCHASE EXAMPLE FUEL', -45.10)]
    sav = [('11/15', 'TRANSFER FROM CHECKING 0001', 500.00), ('11/30', 'INTEREST PAYMENT', 3.34)]
    cb = running(chk_open, [r[2] for r in chk]); sb = running(sav_open, [r[2] for r in sav])
    txns = [dict(T('2026-' + d.replace('/', '-'), ds, a, b), account='checking') for (d, ds, a), b in zip(chk, cb)] + \
           [dict(T('2026-' + d.replace('/', '-'), ds, a, b), account='savings') for (d, ds, a), b in zip(sav, sb)]

    def sect(title, op, rs, bs):
        h = f"<h2>{title}</h2><table style='width:100%'><tr><th style='text-align:left;width:50px'>DATE</th><th style='text-align:left'>DESCRIPTION</th><th class='r' style='width:80px'>AMOUNT</th><th class='r' style='width:90px'>BALANCE</th></tr>"
        h += f"<tr><td></td><td>Beginning Balance</td><td></td><td class='r'>${m(op)}</td></tr>"
        for (d, ds, a), b in zip(rs, bs): h += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a)}</td><td class='r'>{m(b)}</td></tr>"
        return h + f"<tr><td></td><td>Ending Balance</td><td></td><td class='r'>${m(bs[-1])}</td></tr></table>"
    body = f"""
<div class='small'>Example National Bank</div>
<h1>Consolidated Statement</h1>
<div>November 1, 2026 through November 30, 2026</div>
<h2>CONSOLIDATED BALANCE SUMMARY</h2>
<table><tr><td>ACCOUNT</td><td>ACCOUNT NUMBER</td><td class='r'>BEGINNING BALANCE THIS PERIOD</td><td class='r'>ENDING BALANCE THIS PERIOD</td></tr>
<tr><td>Example Checking</td><td>000000000001</td><td class='r'>${m(chk_open)}</td><td class='r'>${m(cb[-1])}</td></tr>
<tr><td>Example Savings</td><td>000000000002</td><td class='r'>{m(sav_open)}</td><td class='r'>{m(sb[-1])}</td></tr>
<tr><td>Total</td><td></td><td class='r'>${m(chk_open + sav_open)}</td><td class='r'>${m(cb[-1] + sb[-1])}</td></tr></table>
{sect('EXAMPLE CHECKING 000000000001 - TRANSACTION DETAIL', chk_open, chk, cb)}
{sect('EXAMPLE SAVINGS 000000000002 - TRANSACTION DETAIL', sav_open, sav, sb)}
"""
    write('A20-combined-checking-savings', body, {
        'layout': 'Consolidated statement: checking and savings accounts in one PDF, each with Beginning/Ending Balance rows and running balance; consolidated summary table at top',
        'opening': chk_open, 'closing': cb[-1], 'has_balance': True, 'sign': 'bank', 'txns': txns,
        'note': 'Correct output keeps the two accounts apart (or at least says the PDF holds two accounts). Row-level expected values are listed in printed order.'})


# =====================================================================================
# A21  UK interim statement, DD/MM/YYYY all days <= 12, small amounts (cents > 12).
# =====================================================================================
def a21():
    opening = 412.66
    rows = [('01/12/2026', 'EXAMPLE NEWSAGENT', -2.85),
            ('02/12/2026', 'EXAMPLE COFFEE', -3.45),
            ('03/12/2026', 'EXAMPLE BUS FARE', -1.75),
            ('04/12/2026', 'EXAMPLE SANDWICH BAR', -4.95),
            ('07/12/2026', 'EXAMPLE APP STORE', -0.79),
            ('09/12/2026', 'REFUND EXAMPLE SHOP', 7.49),
            ('11/12/2026', 'EXAMPLE PARKING', -3.60)]
    bals = running(opening, [r[2] for r in rows])
    closing = bals[-1]
    txns = [T(d[6:] + '-' + d[3:5] + '-' + d[:2], ds, a, b) for (d, ds, a), b in zip(rows, bals)]
    body = f"""
<div class='small'>Example Building Society &nbsp; Exampleton EX3 3CC</div>
<h1>Interim statement</h1>
<div>Sort code 00-00-00 &nbsp; Account 00000000 &nbsp; From 01/12/2026 to 12/12/2026</div>
<table style='margin:6px 0'><tr><td>Opening balance</td><td class='r'>£{m(opening)}</td></tr><tr><td>Closing balance</td><td class='r'>£{m(closing)}</td></tr></table>
<table style='width:100%'>
<tr><th style='text-align:left;width:75px'>Date</th><th style='text-align:left'>Description</th><th class='r' style='width:80px'>Paid out</th><th class='r' style='width:80px'>Paid in</th><th class='r' style='width:80px'>Balance</th></tr>
"""
    for (d, ds, a), b in zip(rows, bals):
        body += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(-a) if a < 0 else ''}</td><td class='r'>{m(a) if a > 0 else ''}</td><td class='r'>{m(b)}</td></tr>"
    body += '</table>'
    write('A21-uk-interim-ddmm-small-amounts', body, {
        'layout': 'UK interim statement 01/12/2026-12/12/2026: DD/MM/YYYY with every day <= 12 and small amounts (pence > 12), £ balances in summary, Paid out / Paid in',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A22  Credit union statement whose account summary lists a share certificate with a
#      maturity date two years out; transaction dates have no year.
# =====================================================================================
def a22():
    opening = 1310.00
    rows = [('11/03', 'ACH DEPOSIT EXAMPLE CORP PAYROLL', 1488.20),
            ('11/06', 'POS EXAMPLE GROCERY ANYTOWN', -93.18),
            ('11/12', 'SHARE DRAFT 000522', -640.00),
            ('11/19', 'ACH DEPOSIT EXAMPLE CORP PAYROLL', 1488.20),
            ('11/24', 'TRANSFER TO CERTIFICATE 0050', -1000.00),
            ('11/30', 'DIVIDEND', 0.52)]
    bals = running(opening, [r[2] for r in rows])
    closing = bals[-1]
    txns = [T('2026-' + d.replace('/', '-'), ds, a, b) for (d, ds, a), b in zip(rows, bals)]
    body = f"""
<div class='small'>Example Valley Credit Union &nbsp; Sampleton ST 00000</div>
<h1>Member Statement</h1>
<div>Statement Period 11/01/2026 thru 11/30/2026 &nbsp; Member Number 000000</div>
<h2>Account Summary</h2>
<table>
<tr><td>Regular Share 0001</td><td class='r'>Balance</td><td class='r'>25.00</td><td></td></tr>
<tr><td>Share Certificate 0050</td><td class='r'>Balance</td><td class='r'>6,000.00</td><td style='padding-left:20px'>Maturity Date 05/15/2028 &nbsp; Dividend Rate 4.10%</td></tr>
<tr><td>Share Draft Checking 0010</td><td class='r'>Balance</td><td class='r'>{m(closing)}</td><td></td></tr></table>
<h2>Share Draft Checking 0010</h2>
<table style='width:100%'>
<tr><th style='text-align:left;width:50px'>Date</th><th style='text-align:left'>Transaction Description</th><th class='r' style='width:80px'>Amount</th><th class='r' style='width:85px'>Balance</th></tr>
<tr><td>11/01</td><td>Previous Balance</td><td></td><td class='r'>{m(opening)}</td></tr>
"""
    for (d, ds, a), b in zip(rows, bals):
        body += f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a)}</td><td class='r'>{m(b)}</td></tr>"
    body += f"<tr><td>11/30</td><td>New Balance</td><td></td><td class='r'>{m(closing)}</td></tr></table>"
    write('A22-cu-certificate-maturity-year', body, {
        'layout': 'Credit union: account summary lists a share certificate with "Maturity Date 05/15/2028"; statement period 11/01/2026 thru 11/30/2026; MM/DD transaction dates; Previous/New Balance rows',
        'opening': opening, 'closing': closing, 'has_balance': True, 'sign': 'bank', 'txns': txns})


# =====================================================================================
# A24  Sectioned statement continuing onto page 2, where page 2 repeats only the column
#      header (no section title) under a page header.
# =====================================================================================
def a24():
    opening = 3020.00
    dep = [('11/03', 'Payroll Deposit Example Corp PPD', 1900.00)]
    wd = [('11/%02d' % d, f'Card Purchase 11/{d:02d} Example Merchant {i + 1} Anytown ST Card 0000', a)
          for i, (d, a) in enumerate([(2, 12.5), (4, 33.1), (5, 8.25), (6, 61.0), (7, 14.99), (9, 22.4), (10, 5.75), (11, 47.3),
                                      (12, 18.0), (13, 9.99), (14, 71.2), (16, 26.45), (17, 13.6), (18, 39.95), (19, 7.5),
                                      (20, 55.0), (21, 16.8), (23, 29.99), (24, 11.11), (25, 64.3), (26, 8.88), (27, 42.0),
                                      (28, 19.75), (30, 23.4)])]
    txns = [T('2026-' + d.replace('/', '-'), ds, a) for d, ds, a in dep] + [T('2026-' + d.replace('/', '-'), ds, -a) for d, ds, a in wd]
    closing = round(opening + sum(t['amount'] for t in txns), 2)
    hdr = "<tr><th style='text-align:left;width:60px'>DATE</th><th style='text-align:left'>DESCRIPTION</th><th class='r' style='width:90px'>AMOUNT</th></tr>"
    body = f"""
<div class='small'>Example National Bank, N.A.</div>
<h1>Example Total Checking</h1>
<div>November 1, 2026 through November 30, 2026 &nbsp; Account Number: 000000000000</div>
<h2>CHECKING SUMMARY</h2>
<table><tr><td>Beginning Balance</td><td class='r'>${m(opening)}</td></tr><tr><td>Ending Balance</td><td class='r'>${m(closing)}</td></tr></table>
<h2>DEPOSITS AND ADDITIONS</h2>
<table style='width:100%'>{hdr}""" + ''.join(f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a)}</td></tr>" for d, ds, a in dep) + f"""
<tr><td colspan=2>Total Deposits and Additions</td><td class='r'>${m(1900)}</td></tr></table>
<h2>ATM &amp; DEBIT CARD WITHDRAWALS</h2>
<table style='width:100%'>{hdr}""" + ''.join(f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a)}</td></tr>" for d, ds, a in wd[:14]) + f"""</table>
<div style='page-break-before:always'></div>
<div class='small'>November 1, 2026 through November 30, 2026 &nbsp; Account Number: 000000000000 &nbsp; Page 2 of 2</div>
<table style='width:100%'>{hdr}""" + ''.join(f"<tr><td>{d}</td><td>{e(ds)}</td><td class='r'>{m(a)}</td></tr>" for d, ds, a in wd[14:]) + f"""
<tr><td colspan=2>Total ATM &amp; Debit Card Withdrawals</td><td class='r'>${m(sum(x[2] for x in wd))}</td></tr></table>
"""
    write('A24-section-continues-page2', body, {
        'layout': 'Sectioned checking (unsigned amounts) where ATM & DEBIT CARD WITHDRAWALS continues on page 2 under a page header line, with the column header repeated but no section title',
        'opening': opening, 'closing': closing, 'has_balance': False, 'sign': 'bank', 'txns': txns})


if __name__ == '__main__':
    for f in [a01, a02, a03, a04, a05, a06, a07, a08, a09, a10, a11, a12, a13, a14, a15, a16, a17, a18, a19, a20, a21, a22, a24]:
        f()
