# cert19: three synthetic statements as HTML, printed to PDF by headless Chrome (fictional banks and people).
import json, os, subprocess
D = os.path.dirname(os.path.abspath(__file__))
CSS = "body{font-family:Helvetica,Arial,sans-serif;font-size:9.5pt;margin:34px;color:#111}table{border-collapse:collapse;width:100%}th{text-align:left;border-bottom:1px solid #333;font-size:8.5pt;padding:3px 5px}td{padding:3px 5px;vertical-align:top}.n{text-align:right;white-space:nowrap}h1{font-size:14pt;margin:0 0 4px}.box td{padding:1px 5px}"
def page(title, head, body):
    return f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body><h1>{title}</h1>{head}{body}</body></html>"
def tr(cells, num=()):
    return "<tr>" + "".join(f"<td class='{'n' if i in num else ''}'>{c}</td>" for i, c in enumerate(cells)) + "</tr>"
out = {}

# P1: US checking, Wells-style: Date | Check Number | Description | Deposits/Credits | Withdrawals/Debits | Ending daily balance
rows = [("10/2", "", "Purchase authorized on 10/01 Safeway #1234 Seattle WA S386274512345678 Card 4321", "", "62.18", ""),
        ("10/2", "", "Online Transfer From Savings Ref #Ib0Fxyz12 Everyday Checking", "500.00", "", "1,483.04"),
        ("10/7", "1041", "Check", "", "275.00", "1,208.04"),
        ("10/15", "", "Acme Corp Payroll 101526 Xxxxx4321 Doe, Jane", "1,912.45", "", ""),
        ("10/15", "", "Puget Sound Energy Bill Pay 3344 Online", "", "141.00", "2,979.49"),
        ("10/31", "", "Monthly Service Fee", "", "10.00", "2,969.49")]
head = "<p>Everyday Checking<br>Statement period October 1, 2026 - October 31, 2026<br>Account number: 1234567890</p><table class='box'><tr><td>Beginning balance on 10/1</td><td class='n'>$1,045.22</td></tr><tr><td>Deposits/Additions</td><td class='n'>2,412.45</td></tr><tr><td>Withdrawals/Subtractions</td><td class='n'>- 488.18</td></tr><tr><td>Ending balance on 10/31</td><td class='n'>$2,969.49</td></tr></table><h3>Transaction history</h3>"
body = "<table><tr><th>Date</th><th>Check Number</th><th style='width:46%'>Description</th><th class='n'>Deposits/ Credits</th><th class='n'>Withdrawals/ Debits</th><th class='n'>Ending daily balance</th></tr>" + "".join(tr(r, (3, 4, 5)) for r in rows) + "<tr><td></td><td></td><td>Ending balance on 10/31</td><td></td><td></td><td class='n'>2,969.49</td></tr></table><p>Totals: $2,412.45 deposits, $488.18 withdrawals.</p>"
out["P1-us-wells-style"] = (page("CASCADE NATIONAL BANK", head, body), {"kind": "bank", "amounts": [-62.18, 500, -275, 1912.45, -141, -10]})

# P2: UK credit card with a summary box, payments shown with a minus, interest line.
rows = [("29 Oct", "30 Oct", "SAINSBURYS S/MKT LONDON", "38.62"), ("03 Nov", "04 Nov", "PAYMENT RECEIVED - THANK YOU", "-300.00"),
        ("07 Nov", "08 Nov", "TFL TRAVEL CH TFL.GOV.UK/CP", "12.80"), ("15 Nov", "17 Nov", "BOOTS 1123 OXFORD ST", "21.45"),
        ("24 Nov", "24 Nov", "INTEREST ON PURCHASES", "4.12")]
head = "<p>Statement date 25 November 2025<br>Card number ending 4455</p><table class='box'><tr><td>Previous balance</td><td class='n'>£612.30</td></tr><tr><td>Payments</td><td class='n'>-£300.00</td></tr><tr><td>Purchases and other debits</td><td class='n'>£72.87</td></tr><tr><td>Interest and charges</td><td class='n'>£4.12</td></tr><tr><td>New balance</td><td class='n'>£389.29</td></tr><tr><td>Minimum payment</td><td class='n'>£25.00</td></tr><tr><td>Credit limit</td><td class='n'>£2,500.00</td></tr></table><p>Pay by 20 December 2025.</p>"
body = "<table><tr><th>Transaction date</th><th>Posting date</th><th>Description</th><th class='n'>Amount £</th></tr>" + "".join(tr(r, (3,)) for r in rows) + "</table>"
out["P2-uk-card-minus"] = (page("Wren Card", head, body), {"kind": "card", "amounts": [-38.62, 300, -12.80, -21.45, -4.12]})

# P3: AU bank, Westpac-style: summary with Total credits / Total debits, balances without CR, two-line descriptions.
rows = [("01/11/25", "Opening Balance", "", "", "2,104.55"),
        ("03/11/25", "Deposit Online 1234567 Salary<br>Acme Pty Ltd", "", "3,250.00", "5,354.55"),
        ("08/11/25", "Withdrawal Online 0098765 Bpay<br>Origin Energy", "188.40", "", "5,166.15"),
        ("14/11/25", "Debit Card Purchase Aldi Stores<br>Brisbane Au", "96.72", "", "5,069.43"),
        ("30/11/25", "Monthly Plan Fee", "5.00", "", "5,064.43"),
        ("30/11/25", "Closing Balance", "", "", "5,064.43")]
head = "<p>Westbrook Choice account &nbsp; BSB 032-000 &nbsp; Account 123456<br>Statement period 01/11/2025 to 30/11/2025</p><table class='box'><tr><td>Opening balance</td><td class='n'>$2,104.55</td><td>Total credits</td><td class='n'>$3,250.00</td><td>Total debits</td><td class='n'>$290.12</td><td>Closing balance</td><td class='n'>$5,064.43</td></tr></table>"
body = "<table><tr><th>Date</th><th>Transaction Description</th><th class='n'>Debit</th><th class='n'>Credit</th><th class='n'>Balance</th></tr>" + "".join(tr(r, (2, 3, 4)) for r in rows) + "</table>"
out["P3-au-westpac-style"] = (page("WESTBROOK BANK", head, body), {"kind": "bank", "amounts": [3250, -188.40, -96.72, -5]})

# P4: HELOC with a running balance; the advance's second description line says where the money went.
rows = [("10/20", "ONLINE ADVANCE<br>TO CHECKING XXXX1234", "3,000.00", "15,300.00"), ("10/28", "PAYMENT - THANK YOU", "-650.00", "14,650.00"), ("11/15", "INTEREST CHARGE", "62.45", "14,712.45")]
head = "<p>Home Equity Line of Credit<br>Statement Period 10/16/2026 to 11/15/2026</p><table class='box'><tr><td>Credit Limit</td><td class='n'>$50,000.00</td></tr><tr><td>Previous Balance</td><td class='n'>$12,300.00</td></tr><tr><td>New Balance</td><td class='n'>$14,712.45</td></tr><tr><td>Minimum Payment Due</td><td class='n'>$145.20</td></tr></table>"
body = "<table><tr><th>Date</th><th>Description</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>" + "".join(tr(r, (2, 3)) for r in rows) + "</table>"
out["P4-heloc-to-checking"] = (page("SUMMIT BANK", head, body), {"kind": "loan", "amounts": [-3000, 650, -62.45]})

# P5: credit union share draft (checking) with an auto-loan ad line.
rows = [("10/01", "Beginning Balance", "", "1,204.33"), ("10/02", "POS Debit KROGER #442 COLUMBUS OH", "-56.12", "1,148.21"), ("10/05", "ACH Deposit EMPLOYER PAYROLL", "1,650.00", "2,798.21"),
        ("10/09", "Share Draft #1042", "-400.00", "2,398.21"), ("10/28", "ATM Withdrawal 4410 BROAD ST", "-60.00", "2,338.21"), ("10/31", "Ending Balance", "", "2,338.21")]
head = "<p>Statement Period: 10/01/2026 - 10/31/2026<br>Member Number 0045123</p><h3>SHARE DRAFT 0009</h3>"
body = "<table><tr><th>Date</th><th>Transaction Description</th><th class='n'>Amount</th><th class='n'>Balance</th></tr>" + "".join(tr(r, (2, 3)) for r in rows) + "</table><p>Need a new ride? Talk to us about an auto loan.</p><p>Federally insured by NCUA.</p>"
out["P5-cu-share-draft-ad"] = (page("PINE RIVER FEDERAL CREDIT UNION", head, body), {"kind": "bank", "amounts": [-56.12, 1650, -400, -60]})

chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for name, (html, truth) in out.items():
    h = os.path.join(D, name + ".html"); open(h, "w").write(html)
    json.dump(truth, open(os.path.join(D, name + ".json"), "w"))
    subprocess.run([chrome, "--headless=new", "--no-pdf-header-footer", "--user-data-dir=/private/tmp/claude-501/s/401358237792/scratchpad/c19/chrome", f"--print-to-pdf={os.path.join(D, name + '.pdf')}", "file://" + h], check=True, capture_output=True)
    print("made", name)
