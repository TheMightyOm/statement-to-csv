"""cert6 technical probe: realistic synthetic statements (fake data). Writes html/ and expected/.
Expected amounts use the bank convention: money into the account (or a card payment / refund) is positive,
money out (or a card charge) is negative. For card statements the harness checks the export after the user
picks the page's recommended option, "charges as negative amounts"."""
import json, os, html as H
D = os.path.dirname(os.path.abspath(__file__))
os.makedirs(f"{D}/html", exist_ok=True); os.makedirs(f"{D}/expected", exist_ok=True)
CSS = """<style>body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;margin:36px;color:#111}
table{border-collapse:collapse;width:100%;margin-top:8px}th{text-align:left;border-bottom:1px solid #333;padding:3px 4px;font-size:9pt}
td{padding:2px 4px;vertical-align:top}.n{text-align:right;white-space:nowrap}h1{font-size:14pt;margin:0}h3{font-size:10.5pt;margin:14px 0 2px}
.sub{color:#444}.pb{page-break-before:always}.box td{padding:1px 6px}</style>"""

def m(v, cur=""):
    s = f"{abs(v):,.2f}"
    return ("-" if v < 0 else "") + cur + s

def write(name, body, exp):
    open(f"{D}/html/{name}.html", "w").write(f"<!doctype html><html><head><meta charset='utf-8'>{CSS}</head><body>{body}</body></html>")
    json.dump(exp, open(f"{D}/expected/{name}.json", "w"), indent=1)

def run_bal(opening, rows):
    b = opening; out = []
    for r in rows:
        b = round(b + r[-1], 2); out.append((*r, b))
    return out, b

def ind(v):  # Indian lakh grouping
    neg = v < 0; v = abs(v); s = f"{v:.2f}"; i, d = s.split(".")
    if len(i) > 3:
        head, tail = i[:-3], i[-3:]
        g = []
        while len(head) > 2: g.insert(0, head[-2:]); head = head[:-2]
        if head: g.insert(0, head)
        i = ",".join(g) + "," + tail
    return ("-" if neg else "") + i + "." + d

# ---------------------------------------------------------------- C01 US card, overpaid: credit balance at close
rows = [("2026-11-18", "PAYMENT - THANK YOU", 500.00), ("2026-11-20", "COSTCO WHSE #0412 SEATTLE WA", -45.50),
        ("2026-12-02", "SHELL OIL 57444 BELLEVUE WA", -34.50)]
t = "".join(f"<tr><td>{d[5:7]}/{d[8:]}</td><td>{d[5:7]}/{int(d[8:])+1:02d}</td><td>{H.escape(s)}</td><td class='n'>{m(-a, '$')}</td></tr>" for d, s, a in rows)
write("C01-us-card-credit-balance", f"""<h1>Northline Bank Visa Signature</h1><p class='sub'>Credit Card Statement &nbsp; Account ending 4417</p>
<p>Statement Period 11/15/2026 - 12/14/2026</p>
<table class='box' style='width:55%'><tr><td>Previous Balance</td><td class='n'>$120.00</td></tr><tr><td>Payments and Credits</td><td class='n'>-$500.00</td></tr>
<tr><td>Purchases</td><td class='n'>+$80.00</td></tr><tr><td>New Balance</td><td class='n'>-$300.00</td></tr>
<tr><td>Minimum Payment Due</td><td class='n'>$0.00</td></tr><tr><td>Payment Due Date</td><td class='n'>01/09/2027</td></tr><tr><td>Credit Limit</td><td class='n'>$6,000.00</td></tr></table>
<h3>Transactions</h3><table><tr><th>Trans Date</th><th>Post Date</th><th>Description</th><th class='n'>Amount</th></tr>{t}</table>""",
      {"card": True, "rows": [{"date": d, "amount": a} for d, s, a in rows]})

# C01b same, credit balance printed with CR suffix
write("C01b-us-card-credit-balance-CR", open(f"{D}/html/C01-us-card-credit-balance.html").read().split("<body>")[1].split("</body>")[0]
      .replace("-$300.00", "$300.00 CR"), {"card": True, "rows": [{"date": d, "amount": a} for d, s, a in rows]})

# ---------------------------------------------------------------- C02 US card with foreign-currency detail lines
rows = [("2026-10-03", "UBER *TRIP HELP.UBER.COM CA", -23.18, None), ("2026-10-06", "HOTEL LE MARAIS PARIS", -162.45, "EUR 150.00 @ 1.08300"),
        ("2026-10-06", "FOREIGN TRANSACTION FEE", -4.87, None), ("2026-10-09", "PAYMENT THANK YOU", 750.00, None),
        ("2026-10-15", "TRAINLINE LONDON GBR", -58.62, "GBP 44.40 @ 1.32027"), ("2026-10-15", "FOREIGN TRANSACTION FEE", -1.76, None),
        ("2026-10-21", "WHOLE FOODS MKT #10233", -88.04, None)]
prev = 1204.11; new = round(prev - sum(a for _, _, a, _ in rows), 2)
t = ""
for d, s, a, fx in rows:
    t += f"<tr><td>{d[5:7]}/{d[8:]}</td><td>{H.escape(s)}</td><td class='n'>{m(-a)}</td></tr>"
    if fx: t += f"<tr><td></td><td>{fx}</td><td></td></tr>"
write("C02-us-card-fx-detail", f"""<h1>Harbor Card Services</h1><p>Opening/Closing Date 09/26/26 - 10/25/26</p>
<table class='box' style='width:55%'><tr><td>Previous Balance</td><td class='n'>${prev:,.2f}</td></tr><tr><td>New Balance</td><td class='n'>${new:,.2f}</td></tr>
<tr><td>Payment Due Date</td><td class='n'>11/20/26</td></tr><tr><td>Minimum Payment Due</td><td class='n'>$35.00</td></tr></table>
<h3>ACCOUNT ACTIVITY</h3><table><tr><th>Date of Transaction</th><th>Merchant Name or Transaction Description</th><th class='n'>$ Amount</th></tr>{t}</table>""",
      {"card": True, "rows": [{"date": d, "amount": a} for d, s, a, _ in rows]})

# ---------------------------------------------------------------- C03 UK current account, one date per day, brought forward
raw = [("2026-04-01", "DD BRITISH GAS 8812340021", -64.00), ("2026-04-01", "CARD PAYMENT TO TESCO STORES 3021", -23.47), ("2026-04-03", "BGC ACME LTD SALARY", 2150.00),
       ("2026-04-03", "SO J SMITH RENT", -850.00), ("2026-04-08", "CASH MACHINE LLOYDS 07APR", -40.00), ("2026-04-14", "FPI SMITH S REF 77AB", 25.00),
       ("2026-04-22", "DD COUNCIL TAX 400123", -142.00), ("2026-04-22", "CARD PAYMENT TO PRET A MANGER", -6.85), ("2026-04-29", "INTEREST PAID", 0.31)]
rows, close = run_bal(312.40, raw)
t = "<tr><td>01 Apr</td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class='n'>312.40</td></tr>"; last = None
for i, (d, s, a, b) in enumerate(rows):
    lastofday = i == len(rows) - 1 or rows[i + 1][0] != d
    ds = "" if d == last else f"{d[8:]} {['Jan','Feb','Mar','Apr'][int(d[5:7]) - 1]}"; last = d
    t += f"<tr><td>{ds}</td><td>{s}</td><td class='n'>{m(-a) if a < 0 else ''}</td><td class='n'>{m(a) if a > 0 else ''}</td><td class='n'>{m(b) if lastofday else ''}</td></tr>"
t += f"<tr><td>30 Apr</td><td>BALANCE CARRIED FORWARD</td><td></td><td></td><td class='n'>{m(close)}</td></tr>"
write("C03-uk-current-account", f"""<h1>Albion Bank plc</h1><p>Classic Account &nbsp; Sort code 30-00-00 &nbsp; Account 12345678</p><p>Your statement 1 April 2026 to 30 April 2026</p>
<table><tr><th>Date</th><th>Payment type and details</th><th class='n'>Paid out</th><th class='n'>Paid in</th><th class='n'>Balance</th></tr>{t}</table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})

# ---------------------------------------------------------------- C04 Canadian chequing, crosses New Year
raw = [("2026-12-16", "Payroll Deposit ACME CORP", 1820.55), ("2026-12-19", "Online Banking payment - 4410 HYDRO ONE", -142.18), ("2026-12-24", "Interac e-Transfer sent", -200.00),
       ("2026-12-31", "Monthly fee", -4.00), ("2027-01-03", "Point of sale purchase LOBLAWS #1123", -96.42), ("2027-01-08", "e-Transfer received", 75.00),
       ("2027-01-12", "Withdrawal ATM 0921", -60.00)]
rows, close = run_bal(2400.00, raw)
mon = lambda d: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][int(d[5:7]) - 1] + " " + str(int(d[8:]))
t = "<tr><td>Dec 15</td><td>Opening balance</td><td></td><td></td><td class='n'>2,400.00</td></tr>"
t += "".join(f"<tr><td>{mon(d)}</td><td>{s}</td><td class='n'>{m(-a) if a < 0 else ''}</td><td class='n'>{m(a) if a > 0 else ''}</td><td class='n'>{m(b)}</td></tr>" for d, s, a, b in rows)
t += f"<tr><td>Jan 14</td><td>Closing balance</td><td></td><td></td><td class='n'>{m(close)}</td></tr>"
write("C04-ca-chequing-new-year", f"""<h1>Maple Royal Bank</h1><p>Your account statement</p><p>From December 15, 2026 to January 14, 2027</p>
<p>Your opening balance on December 15, 2026 &nbsp; $2,400.00 &nbsp;&nbsp; Your closing balance on January 14, 2027 &nbsp; ${close:,.2f}</p>
<table><tr><th>Date</th><th>Description</th><th class='n'>Withdrawals ($)</th><th class='n'>Deposits ($)</th><th class='n'>Balance ($)</th></tr>{t}</table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})

# ---------------------------------------------------------------- C05 Australian, balances with CR / DR suffix, goes overdrawn
raw = [("2026-12-01", "Direct Debit 123456 TELSTRA", -89.00), ("2026-12-02", "Transfer To J CITIZEN NetBank Rent", -950.00),
       ("2026-12-05", "Card xx1234 WOOLWORTHS 3021 SYDNEY", -112.35), ("2026-12-09", "Salary ACME PTY LTD", 2304.10), ("2026-12-15", "Card xx1234 BP CONNECT", -71.20),
       ("2026-12-20", "Transfer from xx9921 CommBank app", 300.00), ("2026-12-28", "Account Fee", -4.00)]
rows, close = run_bal(820.00, raw)
crdr = lambda b: f"${abs(b):,.2f} {'CR' if b >= 0 else 'DR'}"
t = "<tr><td>01 Dec 2026</td><td>OPENING BALANCE</td><td></td><td></td><td class='n'>$820.00 CR</td></tr>"
t += "".join(f"<tr><td>{d[8:]} {mon(d)[:3]}</td><td>{s}</td><td class='n'>{m(-a) if a < 0 else ''}</td><td class='n'>{m(a) if a > 0 else ''}</td><td class='n'>{crdr(b)}</td></tr>" for d, s, a, b in rows)
t += f"<tr><td>31 Dec 2026</td><td>CLOSING BALANCE</td><td></td><td></td><td class='n'>{crdr(close)}</td></tr>"
write("C05-au-crdr-balances", f"""<h1>Southern Cross Bank</h1><p>Smart Access &nbsp; BSB 062-000 &nbsp; Account 1234 5678</p><p>Period 1 Dec 2026 - 31 Dec 2026</p>
<table><tr><th>Date</th><th>Transaction</th><th class='n'>Debit</th><th class='n'>Credit</th><th class='n'>Balance</th></tr>{t}</table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})
# goes overdrawn? 820-89-950 = -219 -> DR; good.

# ---------------------------------------------------------------- C06 Indian (HDFC-style) with ref numbers, value dates, lakh grouping, summary at end
raw = [("2026-11-02", "UPI-SWIGGY-swiggy@icici-ICIC0000103-630612345678", "0000630612345678", -428.00), ("2026-11-03", "NEFT CR-HDFC0000001-ACME TECH PVT LTD-SALARY NOV", "N307260123456789", 145000.00),
       ("2026-11-05", "ACH D- TP ACH BAJAJFIN-1234567", "0000004567812345", -12450.00), ("2026-11-09", "ATW-512967XXXXXX1234-S1AWBG21-BANGALORE", "0000000000004321", -10000.00),
       ("2026-11-17", "IMPS-631712345678-RAHUL K-SBIN-XXXXXXX1234-rent", "0000631712345678", -32000.00), ("2026-11-30", "CREDIT INTEREST CAPITALISED", "000000000000000", 312.00)]
rows, close = run_bal(123456.78, raw)
dd = lambda d: f"{d[8:]}/{d[5:7]}/{d[2:4]}"
t = "".join(f"<tr><td>{dd(d)}</td><td>{s}</td><td>{ref}</td><td>{dd(d)}</td><td class='n'>{ind(-a) if a < 0 else ''}</td><td class='n'>{ind(a) if a > 0 else ''}</td><td class='n'>{ind(b)}</td></tr>" for d, s, ref, a, b in rows)
dr = sum(-a for *_, a, b in rows if a < 0); cr = sum(a for *_, a, b in rows if a > 0)
write("C06-in-hdfc-style", f"""<h1>Indus Commercial Bank Ltd</h1><p>Statement of account &nbsp; Account No : 50100123456789</p><p>Statement From : 01/11/2026 To : 30/11/2026</p>
<table style='font-size:8pt'><tr><th>Date</th><th>Narration</th><th>Chq./Ref.No.</th><th>Value Dt</th><th class='n'>Withdrawal Amt.</th><th class='n'>Deposit Amt.</th><th class='n'>Closing Balance</th></tr>{t}</table>
<h3>STATEMENT SUMMARY :-</h3><table class='box'><tr><th>Opening Balance</th><th>Dr Count</th><th>Cr Count</th><th>Debits</th><th>Credits</th><th>Closing Bal</th></tr>
<tr><td>{ind(123456.78)}</td><td>4</td><td>2</td><td>{ind(dr)}</td><td>{ind(cr)}</td><td>{ind(close)}</td></tr></table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, ref, a, b in rows]})

# ---------------------------------------------------------------- C07 US checking (Chase-like), dates inside descriptions, beginning/ending rows
raw = [("2026-12-01", "Card Purchase 11/29 Amazon Mktp US*2K4AB1234 Amzn.Com/Bill WA Card 1234", -42.17), ("2026-12-02", "Zelle Payment To Jane Doe 18273645", -120.00),
       ("2026-12-04", "ACME Payroll PPD ID: 1234567890", 2210.44), ("2026-12-08", "Card Purchase With Pin 12/07 Safeway #1844 Portland OR Card 1234", -63.09),
       ("2026-12-15", "Online Transfer To Sav ...4421 Transaction#: 18273645123", -500.00), ("2026-12-22", "Check # 1043", -275.00),
       ("2026-12-30", "Card Purchase 12/28 Netflix.Com Netflix.Com CA Card 1234", -15.49)]
rows, close = run_bal(1450.33, raw)
t = "<tr><td></td><td>Beginning Balance</td><td></td><td class='n'>$1,450.33</td></tr>"
t += "".join(f"<tr><td>{d[5:7]}/{d[8:]}</td><td>{s}</td><td class='n'>{m(a)}</td><td class='n'>{m(b)}</td></tr>" for d, s, a, b in rows)
t += f"<tr><td></td><td>Ending Balance</td><td></td><td class='n'>${close:,.2f}</td></tr>"
write("C07-us-checking-inline-dates", f"""<h1>Liberty National Bank</h1><p>December 1, 2026 through December 31, 2026</p><p>Total Checking &nbsp; Account Number: 000000123456789</p>
<h3>TRANSACTION DETAIL</h3><table><tr><th>DATE</th><th>DESCRIPTION</th><th class='n'>AMOUNT</th><th class='n'>BALANCE</th></tr>{t}</table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})

# ---------------------------------------------------------------- C08 US card crossing New Year, undated interest line
rows = [("2026-12-12", "AMAZON.COM*RT4KL AMZN.COM/BILL", -64.20), ("2026-12-20", "TARGET 00012345 MINNEAPOLIS MN", -112.73), ("2026-12-28", "AUTOPAY PAYMENT - THANK YOU", 250.00),
        ("2027-01-02", "STARBUCKS STORE 08821", -6.45), ("2027-01-05", "RETURN TARGET 00012345", 18.99)]
interest = -9.87; prev = 812.40
allr = rows + [("2027-01-09", "INTEREST CHARGE ON PURCHASES", interest)]
new = round(prev - sum(a for _, _, a in allr), 2)
t = "".join(f"<tr><td>{d[5:7]}/{d[8:]}</td><td>{d[5:7]}/{d[8:]}</td><td>{s}</td><td class='n'>{m(-a)}</td></tr>" for d, s, a in rows)
write("C08-us-card-new-year-interest", f"""<h1>Pinnacle Card</h1><p>Statement Closing Date 01/09/2027 &nbsp; Billing Cycle 12/10/2026 - 01/09/2027</p>
<table class='box' style='width:55%'><tr><td>Previous Balance</td><td class='n'>${prev:,.2f}</td></tr><tr><td>New Balance</td><td class='n'>${new:,.2f}</td></tr>
<tr><td>Minimum Payment Due</td><td class='n'>$40.00</td></tr><tr><td>Payment Due Date</td><td class='n'>02/05/2027</td></tr></table>
<h3>Transactions</h3><table><tr><th>Trans Date</th><th>Post Date</th><th>Description</th><th class='n'>Amount</th></tr>{t}</table>
<h3>Interest Charged</h3><table><tr><td></td><td>INTEREST CHARGE ON PURCHASES</td><td class='n'>9.87</td></tr><tr><td></td><td>TOTAL INTEREST FOR THIS PERIOD</td><td class='n'>$9.87</td></tr></table>""",
      {"card": True, "rows": [{"date": d, "amount": a} for d, s, a in allr]})

# ---------------------------------------------------------------- C09 UK credit card, payments marked CR
rows = [("2026-09-02", "TFL TRAVEL CH LONDON", -12.80), ("2026-09-04", "PAYMENT RECEIVED - THANK YOU", 430.10), ("2026-09-07", "SAINSBURYS S/MKTS", -54.21),
        ("2026-09-15", "AMAZON.CO.UK*AB12CD", -29.99), ("2026-09-18", "REFUND AMAZON.CO.UK", 29.99), ("2026-09-26", "DELIVEROO", -18.45)]
prev = 430.10; new = round(prev - sum(a for _, _, a in rows), 2)
t = "".join(f"<tr><td>{d[8:]} {mon(d)[:3]}</td><td>{s}</td><td class='n'>{m(-a) if a < 0 else m(a) + ' CR'}</td></tr>" for d, s, a in rows)
write("C09-uk-card-cr-payments", f"""<h1>Albion Credit Card</h1><p>Statement date 28 September 2026 &nbsp; Statement period 29 August 2026 to 28 September 2026</p>
<table class='box' style='width:55%'><tr><td>Previous balance</td><td class='n'>£{prev:,.2f}</td></tr><tr><td>New balance</td><td class='n'>£{new:,.2f}</td></tr>
<tr><td>Minimum payment</td><td class='n'>£25.00</td></tr><tr><td>Credit limit</td><td class='n'>£3,500.00</td></tr></table>
<h3>Your transactions</h3><table><tr><th>Date</th><th>Description</th><th class='n'>Amount £</th></tr>{t}</table>""",
      {"card": True, "rows": [{"date": d, "amount": a} for d, s, a in rows]})

# ---------------------------------------------------------------- C10 US checking with sections and a Chase-style checks-paid table (check no. first)
dep = [("2026-06-05", "ACME CORP PAYROLL", 1910.22), ("2026-06-19", "ACME CORP PAYROLL", 1910.22), ("2026-06-23", "MOBILE DEPOSIT REF 8812", 140.00)]
chk = [("2026-06-08", "1201", -950.00), ("2026-06-16", "1202", -82.50), ("2026-06-27", "1204", -40.00)]
elec = [("2026-06-02", "PG&E WEB ONLINE 060126", -118.43), ("2026-06-11", "VERIZON WIRELESS PAYMENTS", -86.00), ("2026-06-29", "STATE FARM RO 27 SFPP", -142.66)]
fee = [("2026-06-30", "MONTHLY SERVICE FEE", -12.00)]
opening = 640.15; allr = dep + [(d, "CHECK " + n, a) for d, n, a in chk] + elec + fee
close = round(opening + sum(a for _, _, a in allr), 2)
sec = lambda title, rs: f"<h3>{title}</h3><table><tr><th>DATE</th><th>DESCRIPTION</th><th class='n'>AMOUNT</th></tr>" + "".join(f"<tr><td>{d[5:7]}/{d[8:]}</td><td>{s}</td><td class='n'>${abs(a):,.2f}</td></tr>" for d, s, a in rs) + f"<tr><td></td><td><b>Total {title.title()}</b></td><td class='n'><b>${sum(abs(a) for *_, a in rs):,.2f}</b></td></tr></table>"
checks = "<h3>CHECKS PAID</h3><table><tr><th>CHECK NO.</th><th>DESCRIPTION</th><th>DATE PAID</th><th class='n'>AMOUNT</th></tr>" + "".join(f"<tr><td>{n}</td><td>^</td><td>{d[5:7]}/{d[8:]}</td><td class='n'>${abs(a):,.2f}</td></tr>" for d, n, a in chk) + f"<tr><td></td><td><b>Total Checks Paid</b></td><td></td><td class='n'><b>${sum(-a for *_, a in chk):,.2f}</b></td></tr></table>"
write("C10-us-sections-checks-paid", f"""<h1>Liberty National Bank</h1><p>June 1, 2026 through June 30, 2026</p>
<table class='box' style='width:60%'><tr><td>Beginning Balance</td><td class='n'>${opening:,.2f}</td></tr><tr><td>Deposits and Additions</td><td class='n'>{sum(a for *_, a in dep):,.2f}</td></tr>
<tr><td>Checks Paid</td><td class='n'>-{sum(-a for *_, a in chk):,.2f}</td></tr><tr><td>Electronic Withdrawals</td><td class='n'>-{sum(-a for *_, a in elec):,.2f}</td></tr><tr><td>Fees</td><td class='n'>-12.00</td></tr>
<tr><td>Ending Balance</td><td class='n'>${close:,.2f}</td></tr></table>
{sec('DEPOSITS AND ADDITIONS', dep)}{checks}{sec('ELECTRONIC WITHDRAWALS', elec)}{sec('FEES', fee)}""",
      {"card": False, "unordered": True, "rows": [{"date": d, "amount": a} for d, s, a in allr]})

# ---------------------------------------------------------------- C11 NZ/AU interim statement, every day <= 12, numeric period
raw = [("2026-12-02", "EFTPOS COUNTDOWN PONSONBY", -54.20), ("2026-12-03", "AP#1234 TO RENT ACCOUNT", -600.00), ("2026-12-05", "SALARY ACME NZ LTD", 1980.00),
       ("2026-12-09", "EFTPOS Z ENERGY", -78.10), ("2026-12-11", "TRANSFER FROM SAVINGS", 150.00)]
rows, close = run_bal(410.00, raw)
dd4 = lambda d: f"{d[8:]}/{d[5:7]}/{d[:4]}"
t = "".join(f"<tr><td>{dd4(d)}</td><td>{s}</td><td class='n'>{m(-a) if a < 0 else ''}</td><td class='n'>{m(a) if a > 0 else ''}</td><td class='n'>{m(b)}</td></tr>" for d, s, a, b in rows)
write("C11-nz-interim-ambiguous", f"""<h1>Kiwi Harbour Bank</h1><p>Interim statement &nbsp; Account 12-3456-0123456-00</p><p>Statement period 01/12/2026 - 12/12/2026</p>
<p>Opening balance $410.00 &nbsp;&nbsp; Closing balance ${close:,.2f}</p>
<table><tr><th>Date</th><th>Transaction details</th><th class='n'>Withdrawals</th><th class='n'>Deposits</th><th class='n'>Balance</th></tr>{t}</table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})

# ---------------------------------------------------------------- C12 US checking that mentions Visa debit card purchases in its summary (weak card clue)
raw = [("2026-08-03", "VISA DEBIT PURCHASE KROGER #512", -66.12), ("2026-08-07", "DIRECT DEP ACME INC", 1500.00), ("2026-08-14", "VISA DEBIT PURCHASE CHEVRON", -41.00),
       ("2026-08-21", "ATM WITHDRAWAL", -100.00), ("2026-08-28", "DIVIDEND", 0.84)]
rows, close = run_bal(905.10, raw)
t = "".join(f"<tr><td>{d[5:7]}/{d[8:]}/{d[:4]}</td><td>{s}</td><td class='n'>{m(a)}</td><td class='n'>{m(b)}</td></tr>" for d, s, a, b in rows)
write("C12-us-cu-visa-debit-summary", f"""<h1>Riverbend Federal Credit Union</h1><p>Statement Period: 08/01/2026 - 08/31/2026</p>
<table class='box' style='width:60%'><tr><td>Previous Balance</td><td class='n'>905.10</td></tr><tr><td>Visa debit card purchases</td><td class='n'>107.12</td></tr><tr><td>New Balance</td><td class='n'>{m(close)}</td></tr></table>
<h3>Share Draft Checking</h3><table><tr><th>Date</th><th>Transaction Description</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>{t}</table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})

# ---------------------------------------------------------------- C13 Online-banking print, newest first, pending section at top
raw = [("2026-11-01", "DEPOSIT ACME PAYROLL", 1650.00), ("2026-11-04", "ONLINE PMT COMCAST", -89.99), ("2026-11-09", "DEBIT CARD TRADER JOES", -54.32),
       ("2026-11-15", "DEPOSIT ACME PAYROLL", 1650.00), ("2026-11-20", "ONLINE PMT CITI CARD", -1200.00)]
rows, close = run_bal(300.00, raw)
t = "".join(f"<tr><td>{d[5:7]}/{d[8:]}/{d[:4]}</td><td>{s}</td><td class='n'>{m(a)}</td><td class='n'>{m(b)}</td></tr>" for d, s, a, b in reversed(rows))
write("C13-us-newest-first-pending", f"""<h1>Account Activity</h1><p>Everyday Checking ...6612 &nbsp; Printed 11/24/2026</p>
<h3>Pending transactions</h3><table><tr><th>Date</th><th>Description</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>
<tr><td>11/23/2026</td><td>DEBIT CARD AMAZON</td><td class='n'>-33.10</td><td></td></tr></table>
<h3>Posted transactions</h3><table><tr><th>Date</th><th>Description</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>{t}</table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in reversed(rows)]})

# ---------------------------------------------------------------- C14 US card, no summary balances at all, payments negative, refund
rows = [("2026-07-02", "DELTA AIR LINES ATLANTA", -412.30), ("2026-07-05", "PAYMENT - THANK YOU", 600.00), ("2026-07-09", "LYFT *RIDE", -18.22),
        ("2026-07-12", "DELTA AIR LINES REFUND", 412.30), ("2026-07-20", "CVS/PHARMACY #0912", -23.11)]
t = "".join(f"<tr><td>{d[5:7]}/{d[8:]}/{d[2:4]}</td><td>{s}</td><td class='n'>{m(-a)}</td></tr>" for d, s, a in rows)
write("C14-us-card-activity-no-balances", f"""<h1>Card Activity</h1><p>Visa Platinum ending 9921 &nbsp; Activity from 07/01/26 to 07/31/26</p>
<table><tr><th>Date</th><th>Description</th><th class='n'>Amount</th></tr>{t}</table>""",
      {"card": True, "rows": [{"date": d, "amount": a} for d, s, a in rows]})

# ---------------------------------------------------------------- C15 UK card, credit balance (refund bigger than spend), CR on new balance
rows = [("2026-10-03", "JOHN LEWIS REFUND", 499.00), ("2026-10-08", "WAITROSE 812", -42.60), ("2026-10-19", "SHELL ESSO M4", -55.40)]
prev = 120.00; new = round(prev - sum(a for _, _, a in rows), 2)  # 120 - 401 = -281 -> credit balance
t = "".join(f"<tr><td>{d[8:]} {mon(d)[:3]}</td><td>{s}</td><td class='n'>{m(-a) if a < 0 else m(a) + ' CR'}</td></tr>" for d, s, a in rows)
write("C15-uk-card-credit-balance", f"""<h1>Albion Credit Card</h1><p>Statement period 29 September 2026 to 28 October 2026</p>
<table class='box' style='width:55%'><tr><td>Previous balance</td><td class='n'>£120.00</td></tr><tr><td>New balance</td><td class='n'>£{abs(new):,.2f} CR</td></tr>
<tr><td>Minimum payment</td><td class='n'>£0.00</td></tr><tr><td>Credit limit</td><td class='n'>£3,500.00</td></tr></table>
<h3>Your transactions</h3><table><tr><th>Date</th><th>Description</th><th class='n'>Amount £</th></tr>{t}</table>""",
      {"card": True, "rows": [{"date": d, "amount": a} for d, s, a in rows]})

# ---------------------------------------------------------------- C16 UK, two pages, carried / brought forward per page
raw = [(f"2026-05-{d:02d}", s, a) for d, s, a in [(1,"DD VODAFONE 7781",-32.00),(2,"CARD PAYMENT TO ASDA",-44.18),(4,"BGC EMPLOYER LTD",1840.00),(6,"SO RENT",-725.00),(8,"CARD PAYMENT TO BOOTS",-9.99),
 (11,"DD THAMES WATER",-38.50),(12,"FPI JONES R",60.00),(14,"CARD PAYMENT TO MORRISONS",-71.02),(15,"DD SKY DIGITAL",-46.00),(18,"CARD PAYMENT TO COSTA",-3.40),
 (19,"CASH MACHINE HSBC",-50.00),(20,"DD NATIONWIDE MORTGAGE",-610.00),(22,"FPI SMITH A",20.00),(25,"CARD PAYMENT TO TESCO",-62.33),(26,"DD EE LIMITED",-15.00),
 (27,"CARD PAYMENT TO SHELL",-58.20),(28,"INTEREST",0.12),(29,"CARD PAYMENT TO WH SMITH",-7.49)]]
rows, close = run_bal(212.55, raw)
def tbl(rs, bf, cf):
    t = f"<tr><td></td><td>BALANCE BROUGHT FORWARD</td><td></td><td></td><td class='n'>{m(bf)}</td></tr>"
    t += "".join(f"<tr><td>{d[8:]} May</td><td>{s}</td><td class='n'>{m(-a) if a < 0 else ''}</td><td class='n'>{m(a) if a > 0 else ''}</td><td class='n'>{m(b)}</td></tr>" for d, s, a, b in rs)
    t += f"<tr><td></td><td>BALANCE CARRIED FORWARD</td><td></td><td></td><td class='n'>{m(cf)}</td></tr>"
    return "<table><tr><th>Date</th><th>Description</th><th class='n'>Paid out</th><th class='n'>Paid in</th><th class='n'>Balance</th></tr>" + t + "</table>"
p1, p2 = rows[:10], rows[10:]
write("C16-uk-two-pages-cf-bf", f"""<h1>Thames Bank</h1><p>Statement period 1 May 2026 to 31 May 2026</p><table class='box' style='width:55%'><tr><td>Opening balance</td><td class='n'>£212.55</td></tr>
<tr><td>Money in</td><td class='n'>£{sum(a for *_, a, b in rows if a > 0):,.2f}</td></tr><tr><td>Money out</td><td class='n'>£{sum(-a for *_, a, b in rows if a < 0):,.2f}</td></tr><tr><td>Closing balance</td><td class='n'>£{close:,.2f}</td></tr></table>
{tbl(p1, 212.55, p1[-1][3])}<div class='pb'></div><p>Thames Bank &nbsp; Statement period 1 May 2026 to 31 May 2026 &nbsp; Page 2 of 2</p>{tbl(p2, p1[-1][3], close)}""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})

# ---------------------------------------------------------------- C17 US card (Capital One-like): "- $500.00" with a space
rows = [("2026-09-03", "CAPITAL ONE AUTOPAY PYMT", 500.00), ("2026-09-04", "SPOTIFY USA", -11.99), ("2026-09-10", "HOME DEPOT #4411", -129.48), ("2026-09-17", "CHIPOTLE 2231", -14.35)]
prev = 642.18; new = round(prev - sum(a for _, _, a in rows), 2)
t = "".join(f"<tr><td>{mon(d)[:3]} {int(d[8:])}</td><td>{mon(d)[:3]} {int(d[8:])}</td><td>{s}</td><td class='n'>{('- $' + format(a, ',.2f')) if a > 0 else '$' + format(-a, ',.2f')}</td></tr>" for d, s, a in rows)
write("C17-us-card-space-minus", f"""<h1>Quicksilver Card</h1><p>Aug 26, 2026 - Sep 25, 2026 &nbsp; | 31 days in Billing Cycle</p>
<table class='box' style='width:55%'><tr><td>Previous Balance</td><td class='n'>${prev:,.2f}</td></tr><tr><td>New Balance</td><td class='n'>${new:,.2f}</td></tr><tr><td>Minimum Payment Due</td><td class='n'>$25.00</td></tr></table>
<h3>Transactions</h3><table><tr><th>Trans Date</th><th>Post Date</th><th>Description</th><th class='n'>Amount</th></tr>{t}</table>""",
      {"card": True, "rows": [{"date": d, "amount": a} for d, s, a in rows]})

# ---------------------------------------------------------------- C18 Indian (SBI-like): narration wraps 3-4 lines, date top-aligned, amounts bottom-aligned
raw = [("2026-10-01", ["BY TRANSFER-", "NEFT*HDFC0000240*", "N274260000123*ACME", "SOFTWARE PVT"], 85000.00), ("2026-10-04", ["TO TRANSFER-", "UPI/DR/627712345678/", "BIGBASKET/YESB/"], -2310.50),
       ("2026-10-09", ["ATM WDL-", "ATM CASH 4412", "MG ROAD BANGALORE"], -5000.00), ("2026-10-15", ["TO TRANSFER-", "INB IMPS/P2A/628812345678/", "LANDLORD/HDFC/", "rent oct"], -28000.00),
       ("2026-10-28", ["CREDIT INTEREST"], 210.00)]
rows, close = run_bal(54321.00, raw)
t = "".join(f"<tr><td>{int(d[8:])} {mon(d)[:3]} {d[:4]}</td><td>{int(d[8:])} {mon(d)[:3]} {d[:4]}</td><td>{'<br>'.join(s)}</td><td></td><td class='n' style='vertical-align:bottom'>{ind(-a) if a < 0 else ''}</td><td class='n' style='vertical-align:bottom'>{ind(a) if a > 0 else ''}</td><td class='n' style='vertical-align:bottom'>{ind(b)}</td></tr>" for d, s, a, b in rows)
write("C18-in-sbi-wrapped-bottom-amounts", f"""<h1>State Commerce Bank of India</h1><p>Account Statement from 1 Oct 2026 to 31 Oct 2026</p><p>Balance as on 1 Oct 2026 : {ind(54321.00)}</p>
<table style='font-size:8.5pt'><tr><th>Txn Date</th><th>Value Date</th><th>Description</th><th>Ref No./Cheque No.</th><th class='n'>Debit</th><th class='n'>Credit</th><th class='n'>Balance</th></tr>{t}</table>
<p>Balance as on 31 Oct 2026 : {ind(close)}</p>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})

# ---------------------------------------------------------------- C19 US checking with an overdraft line of credit box (card words on a bank statement)
raw = [("2026-10-01", "DIRECT DEPOSIT ACME", 2100.00), ("2026-10-05", "RENT PAYMENT WEB", -1400.00), ("2026-10-12", "DEBIT CARD SAFEWAY", -82.15), ("2026-10-20", "ATM WITHDRAWAL", -60.00)]
rows, close = run_bal(512.00, raw)
t = "".join(f"<tr><td>{d[5:7]}/{d[8:]}</td><td>{s}</td><td class='n'>{m(-a) if a < 0 else ''}</td><td class='n'>{m(a) if a > 0 else ''}</td><td class='n'>{m(b)}</td></tr>" for d, s, a, b in rows)
write("C19-us-checking-overdraft-loc", f"""<h1>Cascade Savings Bank</h1><p>Statement Period 10/01/2026 through 10/31/2026</p>
<p>Beginning Balance $512.00 &nbsp;&nbsp; Ending Balance ${close:,.2f}</p>
<h3>Overdraft Line of Credit</h3><table class='box' style='width:60%'><tr><td>Credit limit</td><td class='n'>$1,000.00</td></tr><tr><td>Available credit</td><td class='n'>$1,000.00</td></tr><tr><td>Payment due date</td><td class='n'>None due</td></tr></table>
<h3>Checking Activity</h3><table><tr><th>Date</th><th>Description</th><th class='n'>Withdrawals</th><th class='n'>Deposits</th><th class='n'>Balance</th></tr>{t}</table>""",
      {"card": False, "rows": [{"date": d, "amount": a} for d, s, a, b in rows]})

# ---------------------------------------------------------------- C20 US card paid in full with a refund leaving a zero balance
rows = [("2026-03-02", "PAYMENT THANK YOU", 200.00), ("2026-03-09", "REI #12 SEATTLE", -89.95), ("2026-03-16", "REI #12 SEATTLE RETURN", 89.95), ("2026-03-20", "APPLE.COM/BILL", -9.99)]
prev = 209.99; new = round(prev - sum(a for _, _, a in rows), 2)
t = "".join(f"<tr><td>{d[5:7]}/{d[8:]}</td><td>{s}</td><td class='n'>{m(-a)}</td></tr>" for d, s, a in rows)
write("C20-us-card-zero-balance", f"""<h1>Evergreen Rewards Card</h1><p>Statement Closing Date: 03/24/2026 &nbsp; Billing Period: 02/25/2026 - 03/24/2026</p>
<table class='box' style='width:55%'><tr><td>Previous Balance</td><td class='n'>${prev:,.2f}</td></tr><tr><td>New Balance</td><td class='n'>${new:,.2f}</td></tr><tr><td>Payment Due Date</td><td class='n'>04/18/2026</td></tr></table>
<h3>Transactions</h3><table><tr><th>Date</th><th>Description</th><th class='n'>Amount</th></tr>{t}</table>""",
      {"card": True, "rows": [{"date": d, "amount": a} for d, s, a in rows]})
print("ok2")

